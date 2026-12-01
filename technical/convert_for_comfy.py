#!/usr/bin/env python3
"""Losslessly rename Diffusers UNet attention LoRA tensors for ComfyUI.

Uses NumPy/safetensors only, never torch or a GPU. Source weights are not scaled,
cast, transposed, or rewritten. Each module gains a scalar alpha tensor so ComfyUI
can apply the original alpha/rank scaling. Existing different files are refused.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import re
import tempfile


KEY = re.compile(r"^unet\.(?P<module>[A-Za-z0-9_]+(?:\.[A-Za-z0-9_]+)*)\.lora\.(?P<direction>down|up)\.weight$")
TARGET_SUFFIXES = (".to_q", ".to_k", ".to_v", ".to_out.0")


def sha256_file(path):
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def tensor_sha256(array):
    return hashlib.sha256(array.tobytes(order="C")).hexdigest()


def read_weights(path):
    from safetensors import safe_open
    with safe_open(path, framework="numpy") as handle:
        return {key: handle.get_tensor(key) for key in handle.keys()}, handle.metadata() or {}


def positive_number(value, name, integer=False):
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ValueError(f"{name} must be a positive number")
    if not math.isfinite(value) or value <= 0 or (integer and int(value) != value):
        raise ValueError(f"Invalid {name}: {value}")
    return int(value) if integer else float(value)


def configuration(args, source, source_hash, metadata):
    embedded = json.loads(metadata.get("lora_adapter_metadata", "{}"))
    if not isinstance(embedded, dict):
        raise ValueError("lora_adapter_metadata must contain a JSON object")
    for name in ("use_rslora", "use_dora", "use_qalora", "use_bdlora", "lora_bias", "fan_in_fan_out"):
        if embedded.get("unet." + name):
            raise ValueError(f"Unsupported adapter variant: {name}; plain alpha/rank mapping is not equivalent")
    for name in ("rank_pattern", "alpha_pattern", "modules_to_save", "target_parameters", "alora_invocation_tokens"):
        if embedded.get("unet." + name):
            raise ValueError(f"Unsupported per-module or additional adapter settings: {name}")
    if embedded.get("unet.bias") not in (None, "none"):
        raise ValueError("Only bias=none is supported")
    if embedded.get("unet.peft_type") not in (None, "LORA"):
        raise ValueError("Only plain LoRA metadata is supported")

    record_path = args.training_record.expanduser().resolve(strict=True) if args.training_record else source.parent / "training_record.json"
    record, record_info = {}, None
    if record_path.exists():
        record = json.loads(record_path.read_text())
        if not isinstance(record, dict):
            raise ValueError("training_record.json must contain an object")
        if record.get("adapter_sha256") and record["adapter_sha256"] != source_hash:
            raise ValueError("The training record's adapter hash does not match the source file")
        record_info = {"path": str(record_path), "sha256": sha256_file(record_path),
                       "optimizer_updates": record.get("optimizer_updates")}

    selected, evidence = {}, {}
    for name, metadata_name, integer in (("rank", "r", True), ("alpha", "lora_alpha", False)):
        values = {}
        if getattr(args, name) is not None:
            values["cli"] = positive_number(getattr(args, name), name, integer)
        if record.get("lora_" + name) is not None:
            values["training_record"] = positive_number(record["lora_" + name], name, integer)
        if embedded.get("unet." + metadata_name) is not None:
            values["embedded_metadata"] = positive_number(embedded["unet." + metadata_name], name, integer)
        if not values:
            values["default"] = 4 if integer else 4.0
        if len(set(values.values())) != 1:
            raise ValueError(f"Conflicting {name} declarations: {values}; conversion must not change adapter scaling")
        selected[name] = next(iter(values.values()))
        evidence[name] = values
    return selected["rank"], selected["alpha"], evidence, record_info


def convert_tensors(source, rank, alpha):
    import numpy as np
    if not source:
        raise ValueError("The source contains no tensors")
    modules, converted, mapping, target_owners = {}, {}, [], {}
    for source_key, tensor in sorted(source.items()):
        match = KEY.fullmatch(source_key)
        if not match:
            raise ValueError(f"Unrecognized source tensor key: {source_key}")
        module, direction = match.group("module", "direction")
        if not module.endswith(TARGET_SUFFIXES):
            raise ValueError(f"Unsupported non-attention target: {module}")
        if tensor.ndim != 2 or any(size < 1 for size in tensor.shape):
            raise ValueError(f"Expected a nonempty 2D attention matrix: {source_key} {tensor.shape}")
        if tensor.dtype.kind != "f" or not np.isfinite(tensor).all():
            raise ValueError(f"Expected finite floating-point weights: {source_key} {tensor.dtype}")
        rank_axis = 0 if direction == "down" else 1
        if tensor.shape[rank_axis] != rank:
            raise ValueError(f"Rank mismatch for {source_key}: shape {tensor.shape}, expected rank {rank}")
        target_module = "lora_unet_" + module.replace(".", "_")
        if target_module in target_owners and target_owners[target_module] != module:
            raise ValueError(f"Module names collide after dot-to-underscore conversion: {module}")
        target_owners[target_module] = module
        target_key = target_module + ".lora_" + direction + ".weight"
        if target_key in converted:
            raise ValueError(f"Duplicate target tensor: {target_key}")
        converted[target_key] = np.ascontiguousarray(tensor)
        modules.setdefault(module, {})[direction] = tensor
        mapping.append({"source": source_key, "target": target_key, "shape": list(tensor.shape),
                        "dtype": str(tensor.dtype), "source_tensor_sha256": tensor_sha256(tensor)})
    alpha_records = []
    for module, pair in sorted(modules.items()):
        if set(pair) != {"down", "up"}:
            raise ValueError(f"Missing down/up pair for {module}")
        if pair["down"].dtype != pair["up"].dtype:
            raise ValueError(f"Paired matrix dtype mismatch for {module}")
        alpha_key = "lora_unet_" + module.replace(".", "_") + ".alpha"
        scalar = np.asarray(alpha, dtype=np.float32)
        if not np.isfinite(scalar) or float(scalar) != alpha:
            raise ValueError("Alpha must be exactly representable as finite float32; refusing implicit rounding")
        converted[alpha_key] = scalar
        alpha_records.append({"target": alpha_key, "value": alpha, "rank": rank, "dtype": "float32"})
    return converted, mapping, alpha_records


def verify_reload(reloaded, expected, mapping):
    if set(reloaded) != set(expected):
        raise ValueError("Output tensor keys differ from the complete expected conversion")
    for key, value in expected.items():
        actual = reloaded[key]
        if actual.shape != value.shape or actual.dtype != value.dtype or actual.tobytes(order="C") != value.tobytes(order="C"):
            raise ValueError(f"Output differs in shape, dtype, or exact weight bytes: {key}")
    for item in mapping:
        if tensor_sha256(reloaded[item["target"]]) != item["source_tensor_sha256"]:
            raise ValueError(f"Reloaded output does not match original source bytes: {item['source']}")


def write_exclusive(path, payload):
    """Install a complete file atomically without replacing an existing path."""
    descriptor, temporary_name = tempfile.mkstemp(prefix="." + path.name + ".", suffix=".tmp", dir=path.parent)
    temporary = Path(temporary_name)
    try:
        with os.fdopen(descriptor, "wb") as handle:
            handle.write(payload)
            handle.flush()
            os.fsync(handle.fileno())
        os.link(temporary, path)
    finally:
        temporary.unlink(missing_ok=True)


def convert(args):
    from safetensors.numpy import load, save
    source = args.source.expanduser().resolve(strict=True)
    output = args.output.expanduser().absolute()
    if output.resolve() == source:
        raise ValueError("Source and output must be different files")
    source_hash = sha256_file(source)
    weights, metadata = read_weights(source)
    rank, alpha, evidence, training_record = configuration(args, source, source_hash, metadata)
    converted, mapping, alpha_records = convert_tensors(weights, rank, alpha)
    payload = save(converted, metadata={
        "format": "pt", "ss_network_module": "networks.lora", "ss_network_dim": str(rank),
        "ss_network_alpha": str(alpha), "project3_source_sha256": source_hash,
        "project3_conversion": "diffusers_unet_to_kohya_lossless_v1",
        "project3_original_metadata": json.dumps(metadata, sort_keys=True),
    })
    verify_reload(load(payload), converted, mapping)
    existing = output.exists()
    if existing:
        existing_weights, _ = read_weights(output)
        verify_reload(existing_weights, converted, mapping)
        output_hash = sha256_file(output)
    else:
        output_hash = hashlib.sha256(payload).hexdigest()
    record_path = output.with_suffix(output.suffix + ".conversion.json")
    record = {
        "conversion_version": 1, "operation": "tensor_key_renaming_and_explicit_alpha_only",
        "source": {"path": str(source), "sha256": source_hash, "metadata": metadata},
        "output": {"path": str(output), "sha256": output_hash},
        "rank": rank, "alpha": alpha, "configuration_evidence": evidence,
        "training_record": training_record, "source_weight_tensor_count": len(weights),
        "module_count": len(alpha_records), "output_tensor_count": len(converted),
        "weights_bitwise_unchanged_after_reload": True, "source_file_unchanged": True,
        "weights_scaled": False, "weights_transposed": False, "weights_cast": False,
        "mapping": mapping, "added_alpha_tensors": alpha_records,
        "comfy_runtime_load_status": "not_tested_by_this_format_converter",
    }
    if record_path.exists() and json.loads(record_path.read_text()) != record:
        raise FileExistsError(f"Preserving a different existing conversion record: {record_path}")
    if sha256_file(source) != source_hash:
        raise RuntimeError("The source file changed during conversion")
    output.parent.mkdir(parents=True, exist_ok=True)
    if not existing:
        write_exclusive(output, payload)
    # Reload the actual destination, including on repeat invocations. Do not
    # claim ComfyUI compatibility was executed merely because bytes are intact.
    saved_weights, _ = read_weights(output)
    verify_reload(saved_weights, converted, mapping)
    if sha256_file(output) != output_hash or sha256_file(source) != source_hash:
        raise RuntimeError("A source or destination file changed during final verification")
    if not record_path.exists():
        write_exclusive(record_path, (json.dumps(record, ensure_ascii=False, indent=2) + "\n").encode())
    print(json.dumps({"status": "verified_existing" if existing else "converted_and_verified",
                      "source_weight_tensors": len(weights), "modules": len(alpha_records),
                      "alpha_tensors_added": len(alpha_records), "rank": rank, "alpha": alpha,
                      "source_sha256": source_hash, "output_sha256": output_hash,
                      "output": str(output), "record": str(record_path)}, indent=2))
    return record


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source", type=Path, required=True)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--rank", type=int, help="Expected rank; uses training/embedded metadata, otherwise 4")
    parser.add_argument("--alpha", type=float, help="Expected alpha; uses training/embedded metadata, otherwise 4")
    parser.add_argument("--training-record", type=Path, help="Optional record; automatically checks adjacent training_record.json")
    args = parser.parse_args()
    convert(args)


if __name__ == "__main__":
    main()
