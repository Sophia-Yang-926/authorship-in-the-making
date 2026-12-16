#!/usr/bin/env python3
"""Local SD1.5 UNet LoRA training with whole-artwork and local window preprocessing.

Adapted from the training mechanics in Hugging Face Diffusers v0.43.0:
https://github.com/huggingface/diffusers/blob/v0.43.0/examples/text_to_image/train_text_to_image_lora.py
The CPU VAE decoder is also used on partial predicted-clean latents, with gradients to the input only.
Only LoRA parameters receive gradients; no network access or cloud publishing.
"""

from __future__ import annotations

import argparse
import gc
import hashlib
import json
import math
import os
from pathlib import Path
import random
import signal
import sys
import time
import traceback


def arguments():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base-model", type=Path, required=True)
    parser.add_argument("--manifest", type=Path, required=True)
    parser.add_argument("--output-dir", type=Path, required=True)
    parser.add_argument("--steps", type=int, default=120)
    parser.add_argument("--save-every", type=int, default=40)
    parser.add_argument("--rank", type=int, default=4)
    parser.add_argument("--alpha", type=int, default=4)
    parser.add_argument("--lr", type=float, default=5e-5)
    parser.add_argument("--seed", type=int, default=806412)
    parser.add_argument("--max-edge", type=int, default=384)
    parser.add_argument("--gradient-accumulation-steps", type=int, choices=(1, 2), default=1)
    parser.add_argument("--max-grad-norm", type=float, default=1.0)
    parser.add_argument("--device", choices=("mps", "cpu"), default="mps")
    parser.add_argument("--mps-cache-every", type=int, default=5,
                        help="Release unused MPS caches after this many optimizer updates; 0 disables periodic clearing")
    parser.add_argument("--cpu-threads", type=int, default=4,
                        help="PyTorch CPU thread limit; 0 leaves the PyTorch default unchanged")
    parser.add_argument("--mps-memory-fraction", type=float, default=0.6,
                        help="MPS allocation cap as a fraction of Metal's recommended working-set size; (0, 1]")
    parser.add_argument('--arm',choices=['perceptual','balanced'],required=True)
    parser.add_argument('--gamma',type=float,default=5.0)
    args = parser.parse_args()
    for name in ("steps", "save_every", "rank", "alpha", "max_edge"):
        if getattr(args, name) < 1:
            parser.error(f"--{name.replace('_', '-')} must be positive")
    if args.max_edge % 8 or args.max_edge < 64:
        parser.error("--max-edge must be a multiple of 8 and at least 64")
    if not math.isfinite(args.lr) or args.lr <= 0:
        parser.error("--lr must be positive and finite")
    if not math.isfinite(args.max_grad_norm) or args.max_grad_norm <= 0:
        parser.error("--max-grad-norm must be positive and finite")
    for name in ("mps_cache_every", "cpu_threads"):
        if getattr(args, name) < 0:
            parser.error(f"--{name.replace('_', '-')} must be nonnegative")
    if not math.isfinite(args.mps_memory_fraction) or not 0 < args.mps_memory_fraction <= 1:
        parser.error("--mps-memory-fraction must be finite and in (0, 1]; disabling the guard is not allowed")
    return args


def write_json(path, value):
    temporary = path.with_suffix(path.suffix + ".tmp")
    temporary.write_text(json.dumps(value, indent=2, ensure_ascii=False) + "\n")
    temporary.replace(path)


def file_hash(path):
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def read_manifest(path):
    rows = json.loads(path.read_text())
    if not isinstance(rows, list) or not rows:
        raise ValueError("Manifest must be a nonempty JSON array")
    groups, hashes, training, excluded = {}, {}, [], []
    for index, row in enumerate(rows):
        if not isinstance(row, dict):
            raise ValueError(f"Manifest row {index} must be an object")
        for field in ("artwork_id", "image_path", "caption", "split"):
            if not isinstance(row.get(field), str) or not row[field].strip():
                raise ValueError(f"Manifest row {index}: missing nonempty {field}")
        is_train = row["split"] == "train"
        groups.setdefault(row["artwork_id"], set()).add(is_train)
        if len(groups[row["artwork_id"]]) > 1:
            raise ValueError(f"Train/evaluation leakage for artwork_id {row['artwork_id']}")
        image_path = Path(row["image_path"]).expanduser()
        if not image_path.is_absolute():
            image_path = path.parent / image_path
        image_path = image_path.resolve(strict=True)
        checksum = file_hash(image_path)
        hashes.setdefault(checksum, set()).add(is_train)
        if len(hashes[checksum]) > 1:
            raise ValueError("An identical image file appears in train and evaluation splits")
        item = {**row, "image_path": str(image_path), "sha256": checksum}
        (training if is_train else excluded).append(item)
    if not training:
        raise ValueError("Manifest contains no split=train images")
    return training, excluded


def tensor_hash(tensor):
    return hashlib.sha256(tensor.detach().cpu().contiguous().numpy().tobytes()).hexdigest()


def frozen_parameter_hash(unet):
    digest, count = hashlib.sha256(), 0
    for name, parameter in unet.named_parameters():
        if "lora_" in name:
            continue
        if parameter.requires_grad or parameter.grad is not None:
            raise RuntimeError(f"Base parameter unexpectedly trainable or has gradient: {name}")
        digest.update(name.encode())
        digest.update(str(tuple(parameter.shape)).encode())
        digest.update(str(parameter.dtype).encode())
        digest.update(parameter.detach().cpu().contiguous().numpy().tobytes())
        count += parameter.numel()
    return digest.hexdigest(), count


def parameter_changes(parameters, initial):
    total_squared, largest, changed = 0.0, 0.0, 0
    for name, parameter in parameters:
        delta = parameter.detach().cpu() - initial[name]
        largest = max(largest, float(delta.abs().max()))
        total_squared += float(delta.double().square().sum())
        changed += int(bool(delta.ne(0).any()))
    return {
        "delta_l2_from_initial": math.sqrt(total_squared),
        "delta_max_abs_from_initial": largest,
        "changed_parameter_tensors": changed,
    }


def mps_memory(torch):
    return {
        "current_allocated_bytes": torch.mps.current_allocated_memory(),
        "driver_allocated_bytes": torch.mps.driver_allocated_memory(),
    }


def clear_mps_cache(torch, output, updates, reason, optimizer=None):
    """Call only between complete optimizer updates or after releasing the model."""
    started = time.monotonic()
    before = mps_memory(torch)
    if optimizer is not None:
        optimizer.zero_grad(set_to_none=True)
    torch.mps.synchronize()
    torch.mps.empty_cache()
    after = mps_memory(torch)
    event = {
        "reason": reason, "optimizer_updates": updates,
        "before": before, "after": after,
        "elapsed_seconds": time.monotonic() - started,
    }
    with (output / "resource_events.jsonl").open("a", buffering=1) as handle:
        handle.write(json.dumps(event) + "\n")
    print(f"MPS cache {reason} after update {updates}: "
          f"driver {before['driver_allocated_bytes']} -> {after['driver_allocated_bytes']} bytes; "
          f"live {before['current_allocated_bytes']} -> {after['current_allocated_bytes']} bytes", flush=True)
    return event


def cache_examples(training, base_model, max_edge):
    import numpy as np
    from PIL import Image, ImageOps
    import torch
    from diffusers import AutoencoderKL
    from transformers import CLIPTextModel, CLIPTokenizer

    tokenizer = CLIPTokenizer.from_pretrained(base_model, subfolder="tokenizer", local_files_only=True)
    text_encoder = CLIPTextModel.from_pretrained(
        base_model, subfolder="text_encoder", local_files_only=True, torch_dtype=torch.float32
    ).to("cpu").eval().requires_grad_(False)
    vae = AutoencoderKL.from_pretrained(
        base_model, subfolder="vae", local_files_only=True, torch_dtype=torch.float32
    ).to("cpu").eval().requires_grad_(False)
    scaling_factor = float(vae.config.scaling_factor)
    cached, report = [], []
    with torch.no_grad():
        for index, item in enumerate(training):
            with Image.open(item["image_path"]) as opened:
                original = ImageOps.exif_transpose(opened).convert("RGB")
                if 'window' in item:
                    original=original.crop(tuple(round(v*n) for v,n in zip(item['window'],original.size*2)))
                width, height = original.size
                scale = min(1.0, max_edge / max(width, height))
                target_width = max(8, int(math.floor(width * scale / 8 + 0.5)) * 8)
                target_height = max(8, int(math.floor(height * scale / 8 + 0.5)) * 8)
                image = original.resize((target_width, target_height), Image.Resampling.LANCZOS)
                pixels = torch.from_numpy(np.asarray(image, dtype=np.float32).copy())
                pixels = pixels.permute(2, 0, 1).unsqueeze(0).div(127.5).sub(1.0)
            distribution = vae.encode(pixels).latent_dist
            mean = distribution.mean.detach().cpu().contiguous()
            std = distribution.std.detach().cpu().contiguous()
            if not torch.isfinite(mean).all() or not torch.isfinite(std).all():
                raise RuntimeError(f"Nonfinite cached VAE distribution: {item['artwork_id']}")
            encoded = tokenizer(
                item["caption"], max_length=tokenizer.model_max_length,
                padding="max_length", truncation=True, return_tensors="pt"
            )
            text_kwargs = {}
            if getattr(text_encoder.config, "use_attention_mask", False):
                text_kwargs["attention_mask"] = encoded.attention_mask
            embedding = text_encoder(encoded.input_ids, **text_kwargs)[0].detach().cpu().contiguous()
            if not torch.isfinite(embedding).all():
                raise RuntimeError(f"Nonfinite text embedding: {item['artwork_id']}")
            token_count = len(tokenizer(item["caption"], truncation=False).input_ids)
            assert token_count<=tokenizer.model_max_length and item["sha256"]==item["source_sha256"]
            cached.append({"anchor":item["anchor"],"pixels":pixels.detach().contiguous(),"index":index,"artwork_id": item["artwork_id"], "mean": mean, "std": std, "embedding": embedding})
            report.append({
                **item,
                "original_exif_oriented_size": [width, height],
                "training_size": [target_width, target_height],
                "nominal_uniform_scale": scale,
                "width_rounding_percent": 100 * (target_width / (width * scale) - 1),
                "height_rounding_percent": 100 * (target_height / (height * scale) - 1),
                "aspect_ratio_change_percent": 100 * ((target_width / target_height) / (width / height) - 1),
                "crop": item.get("window", False), "flip": False, "padding": False,
                "latent_shape": list(mean.shape),
                "latent_mean_sha256": tensor_hash(mean),
                "latent_std_sha256": tensor_hash(std),
                "text_embedding_sha256": tensor_hash(embedding),
                "caption_token_count": token_count,
                "caption_truncated": token_count > tokenizer.model_max_length,
            })
            print(f"Cached {index + 1}/{len(training)}: {item['artwork_id']} {width}x{height} -> {target_width}x{target_height}", flush=True)
    del vae, text_encoder, tokenizer
    gc.collect()
    return cached, report, scaling_factor


def train(args, output, stop_state):
    import importlib.metadata
    import torch
    import torch.nn.functional as functional
    from diffusers import DDPMScheduler, StableDiffusionPipeline, UNet2DConditionModel
    from diffusers.utils import convert_state_dict_to_diffusers
    from peft import LoraConfig
    from peft.utils import get_peft_model_state_dict

    started = time.monotonic()
    if args.cpu_threads:
        torch.set_num_threads(args.cpu_threads)
    manifest = args.manifest.expanduser().resolve(strict=True)
    base_model = args.base_model.expanduser().resolve(strict=True)
    if not base_model.is_dir():
        raise ValueError("--base-model must be a local Diffusers directory")
    training, excluded = read_manifest(manifest)
    if args.device == "mps" and not torch.backends.mps.is_available():
        raise RuntimeError("MPS is not available; no silent CPU fallback is used")
    device = torch.device(args.device)
    if device.type == "mps":
        # This bounds this process's allocator before any model reaches MPS.
        # It does not reserve memory or cap the entire Mac's shared GPU usage.
        torch.mps.set_per_process_memory_fraction(args.mps_memory_fraction)
    random.seed(args.seed)
    torch.manual_seed(args.seed)
    config = {
        **{key: str(value) if isinstance(value, Path) else value for key, value in vars(args).items()},
        "base_model": str(base_model), "manifest": str(manifest),
        "manifest_sha256": file_hash(manifest), "batch_size": 1,
        "train_artwork_ids": sorted({item["artwork_id"] for item in training}),
        "excluded_artwork_ids": sorted({item["artwork_id"] for item in excluded}),
        "excluded_splits": sorted({item["split"] for item in excluded}),
        "training_images": len(training), "excluded_images": len(excluded),
        "dtype": "float32", "precision_mode": "no_autocast_no_grad_scaler",
        "optimizer": "AdamW", "weight_decay": 0.01,
        "gradient_checkpointing": args.device=="mps", "network_access": False,
        "vae_clip_cache_device": "cpu", "lora_target_modules": ["to_q", "to_k", "to_v", "to_out.0"],
        "upstream_reference": "huggingface/diffusers v0.43.0 examples/text_to_image/train_text_to_image_lora.py",
        "versions": {name: importlib.metadata.version(name) for name in ("torch", "diffusers", "peft", "transformers", "safetensors")},
        "python": sys.version,
        "cpu_threads_effective": torch.get_num_threads(),
        "trainer_sha256": file_hash(Path(__file__)),
        "stop_policy": "SIGTERM/SIGINT request a stop at a completed optimizer-update boundary",
    }
    write_json(output / "run_config.json", config)
    cached, preprocessing, scaling_factor = cache_examples(training, base_model, args.max_edge)
    write_json(output / "preprocessing.json", {"vae_scaling_factor": scaling_factor, "images": preprocessing})
    scheduler = DDPMScheduler.from_pretrained(base_model, subfolder="scheduler", local_files_only=True)
    prediction_type = scheduler.config.prediction_type
    if prediction_type not in ("epsilon", "v_prediction"):
        raise ValueError(f"Unsupported prediction_type: {prediction_type}")
    unet = UNet2DConditionModel.from_pretrained(
        base_model, subfolder="unet", local_files_only=True, torch_dtype=torch.float32
    )
    unet.requires_grad_(False)
    if any(parameter.requires_grad for parameter in unet.parameters()):
        raise RuntimeError("Base UNet freeze assertion failed before adapter insertion")
    unet.add_adapter(LoraConfig(
        r=args.rank, lora_alpha=args.alpha, init_lora_weights="gaussian",
        target_modules=["to_q", "to_k", "to_v", "to_out.0"],
    ))
    named_trainable = [(name, parameter) for name, parameter in unet.named_parameters() if parameter.requires_grad]
    if not named_trainable or any("lora_" not in name for name, _ in named_trainable):
        raise RuntimeError("Trainable parameters must contain only nonempty LoRA tensors")
    if any(parameter.dtype != torch.float32 for _, parameter in named_trainable):
        raise RuntimeError("All trainable LoRA parameters must be float32")
    assert len(named_trainable)==256
    blank=[t for k,t in named_trainable if '.lora_B.' in k]
    assert len(blank)==128 and all(not bool(t.detach().count_nonzero()) for t in blank)
    write_json(output/"init.json",dict(parent=None,completed_before=0,zero_B_tensors=len(blank),adapter_type="fresh SD1.5 LoRA",optimizer="fresh AdamW"))
    assert prediction_type=='epsilon' and device.type=='cpu'
    if args.arm=='perceptual':
        from diffusers import AutoencoderKL
        state=torch.random.get_rng_state()
        decoder=AutoencoderKL.from_pretrained(base_model,subfolder="vae",local_files_only=True,torch_dtype=torch.float32).eval().requires_grad_(False)
        del decoder.encoder
        torch.random.set_rng_state(state)
    def errors(pred,real):
        weights=real.new_tensor([.2126,.7152,.0722]).reshape(1,3,1,1)
        Yp=(weights*pred).sum(1,keepdim=True)
        Yr=(weights*real).sum(1,keepdim=True)
        def dif(x,stride,dim):
            return torch.diff(x,dim=dim) if stride==1 else x.narrow(dim,stride,x.size(dim)-stride)-x.narrow(dim,0,x.size(dim)-stride)
        def weighted(dy,gt):
            weights=1.+4.*(gt.abs()/.28).clamp(max=1.)
            return ((dy-gt).abs()*weights).sum()/weights.sum()
        line=sum(weighted(dif(Yp,k,i),dif(Yr,k,i)) for k in [1,3] for i in [2,3])/4.
        p,r=(functional.avg_pool2d(im,8,8) for im in [pred,real])
        tone=(p-r).abs().mean()
        field=sum((dif(p,k,i)-dif(r,k,i)).abs().mean() for k in [1,4] for i in [2,3])/4.
        return line,field,tone
    initial = {name: parameter.detach().cpu().clone() for name, parameter in named_trainable}
    base_hash_before, frozen_count = frozen_parameter_hash(unet)
    trainable_count = sum(parameter.numel() for _, parameter in named_trainable)
    write_json(output / "initial_assertions.json", {
        "base_frozen_before_adapter": True, "only_lora_trainable": True,
        "frozen_parameter_count": frozen_count, "trainable_parameter_count": trainable_count,
        "trainable_tensor_count": len(named_trainable), "base_parameters_sha256": base_hash_before,
        "initial_lora_tensors": [{"name": name, "shape": list(parameter.shape), "sha256": tensor_hash(parameter)} for name, parameter in named_trainable],
    })
    if device.type=="mps": unet.enable_gradient_checkpointing()
    unet.to(device=device, dtype=torch.float32).train()
    # Build the list after moving the module, preserving actual optimizer references.
    named_trainable = [(name, parameter) for name, parameter in unet.named_parameters() if parameter.requires_grad]
    parameters = [parameter for _, parameter in named_trainable]
    optimizer = torch.optim.AdamW(parameters, lr=args.lr, betas=(0.9, 0.999), eps=1e-8, weight_decay=0.01, foreach=False)
    generator = torch.Generator(device="cpu").manual_seed(args.seed)
    order_generator = random.Random(args.seed)
    order, cursor, epochs_started = [], 0, 0
    checkpoints, updates, microsteps = [], 0, 0
    metrics_path = output / "metrics.jsonl"

    def next_example():
        nonlocal cursor, order, epochs_started
        if cursor >= len(order):
            order = list(range(len(cached)))
            order_generator.shuffle(order)
            cursor = 0
            epochs_started += 1
        example = cached[order[cursor]]
        cursor += 1
        return example

    def save_checkpoint(step):
        checkpoint = output / f"checkpoint-{step:06d}"
        checkpoint.mkdir()
        state = convert_state_dict_to_diffusers(get_peft_model_state_dict(unet))
        state = {name: tensor.detach().cpu().contiguous() for name, tensor in state.items()}
        StableDiffusionPipeline.save_lora_weights(
            save_directory=str(checkpoint), unet_lora_layers=state, safe_serialization=True,
            unet_lora_adapter_metadata=unet.peft_config["default"].to_dict(),
        )
        weights = checkpoint / "pytorch_lora_weights.safetensors"
        changes = parameter_changes(named_trainable, initial)
        record = {
            "optimizer_updates": step, "microsteps": microsteps,
            "lora_rank": args.rank, "lora_alpha": args.alpha,
            "adapter_file": str(weights), "adapter_sha256": file_hash(weights),
            "trainable_parameter_count": trainable_count, **changes,
            "artistic_quality": "not_assessed_by_training_loss",
        }
        write_json(checkpoint / "training_record.json", record)
        checkpoints.append(record)
        write_json(output / "latest_adapter.json", record)
        print(f"Saved {checkpoint.name}; LoRA delta L2={changes['delta_l2_from_initial']:.6g}", flush=True)

    print(f"Training {trainable_count:,} LoRA parameters on {device}; {frozen_count:,} base parameters frozen", flush=True)
    with metrics_path.open("a", buffering=1) as log:
        for step in range(1, args.steps + 1):
            # A signal received during checkpoint/cache work also stops at this
            # safe boundary. Never abandon a forward/backward or partial update.
            if updates and stop_state["requested"]:
                break
            step_started = time.monotonic()
            optimizer.zero_grad(set_to_none=True)
            losses, artwork_ids = [], []
            for _ in range(args.gradient_accumulation_steps):
                example = next_example()
                posterior_noise = torch.randn(example["mean"].shape, generator=generator, dtype=torch.float32)
                latents = ((example["mean"] + example["std"] * posterior_noise) * scaling_factor).to(device)
                noise = torch.randn(latents.shape, generator=generator, dtype=torch.float32).to(device)
                timesteps = torch.randint(0, scheduler.config.num_train_timesteps, (1,), generator=generator).to(device)
                noisy_latents = scheduler.add_noise(latents, noise, timesteps)
                target = noise if prediction_type == "epsilon" else scheduler.get_velocity(latents, noise, timesteps)
                predicted = unet(noisy_latents, timesteps, encoder_hidden_states=example["embedding"].to(device)).sample
                err = predicted.float() - target.float()
                timestep=int(timesteps.item())
                aa=scheduler.alphas_cumprod[timestep].to(device)
                snr=float(aa/(1-aa))
                wt=min(snr,args.gamma)/snr
                mse=err.square().mean()
                metrics={'raw_mse':float(mse.detach()),'sample':example['index'],'step_t':timestep,'noise_hash':tensor_hash(noise),'snr':snr,'weight':wt}
                loss=wt*mse
                if args.arm=='perceptual' and 60<=timestep<=560:
                    H,W=err.shape[-2:]
                    sw,sh=min(18,W),min(18,H)
                    cx,cy=example['anchor']
                    xx=max(0,min(W-sw,round(cx*W-sw/2))); yy=max(0,min(H-sh,round(cy*H-sh/2)))
                    window=(slice(None),slice(None),slice(yy,yy+sh),slice(xx,xx+sw))
                    clean=(noisy_latents[window]-(1.-aa).sqrt()*predicted[window])/(aa.sqrt()*scaling_factor)
                    decoded=decoder.decode(clean).sample
                    assert decoded.requires_grad and decoded.shape[-2:]==(8*sh,8*sw)
                    goal=example['pixels'][...,8*yy:8*(yy+sh),8*xx:8*(xx+sw)].to(device)
                    line,field,tone=errors(decoded[...,12:-12,12:-12],goal[...,12:-12,12:-12])
                    aux=(.11*line+.065*field+.025*tone)
                    # Bound the gradient multiplier on the noisier x0 inversions.
                    loss=loss+(wt*min(1.,snr**.5))*aux
                    metrics.update(patch_xywh=[xx,yy,sw,sh],line=float(line.detach()),color_shift=float(field.detach()),mean_rgb=float(tone.detach()),aux=float(aux.detach()))
                    del aux,clean,decoded,goal,line,field,tone
                del mse,err
                if not bool(torch.isfinite(loss)):
                    raise RuntimeError(f"Nonfinite loss at update {step}; artwork {example['artwork_id']}")
                losses.append(float(loss.detach().cpu()))
                artwork_ids.append(example["artwork_id"])
                (loss / args.gradient_accumulation_steps).backward()
                microsteps += 1
                del latents, noise, timesteps, noisy_latents, target, predicted, loss, posterior_noise
            if not any(parameter.grad is not None for parameter in parameters):
                raise RuntimeError(f"No LoRA gradients at update {step}")
            grad_norm = torch.nn.utils.clip_grad_norm_(parameters, args.max_grad_norm, error_if_nonfinite=True)
            norm_value = float(grad_norm.detach().cpu())
            del grad_norm
            if not math.isfinite(norm_value) or norm_value <= 0:
                raise RuntimeError(f"Nonfinite or zero gradient norm at update {step}: {norm_value}")
            optimizer.step()
            updates += 1
            stopping = stop_state["requested"]
            record = {
                **metrics, "optimizer_update": updates, "microsteps": microsteps, "epochs_started": epochs_started,
                "artwork_ids": artwork_ids, "loss_mean": sum(losses) / len(losses),
                "gradient_norm_before_clipping": norm_value, "gradient_norm_limit": args.max_grad_norm,
                "learning_rate": args.lr, "step_seconds": time.monotonic() - step_started,
                "elapsed_seconds": time.monotonic() - started,
            }
            if device.type == "mps":
                record["mps_current_allocated_bytes"] = torch.mps.current_allocated_memory()
                record["mps_driver_allocated_bytes"] = torch.mps.driver_allocated_memory()
            if step == 1 or step % args.save_every == 0 or step == args.steps or stopping:
                changes = parameter_changes(named_trainable, initial)
                if not math.isfinite(changes["delta_l2_from_initial"]) or changes["delta_max_abs_from_initial"] <= 0:
                    raise RuntimeError("Optimizer did not produce finite nonzero LoRA parameter changes")
                record.update(changes)
            if stopping:
                record["stop_requested"] = dict(stop_state)
            if device.type == "mps" and args.mps_cache_every and step % args.mps_cache_every == 0:
                record["mps_cache_cleanup"] = clear_mps_cache(
                    torch, output, updates, "periodic", optimizer=optimizer
                )
            log.write(json.dumps(record, ensure_ascii=False) + "\n")
            print(f"Update {step}/{args.steps}: loss={record['loss_mean']:.6f}, grad={norm_value:.5f}, seconds={record['step_seconds']:.1f}", flush=True)
            if step % args.save_every == 0 or step == args.steps or stopping:
                save_checkpoint(step)
            if stop_state["requested"]:
                break
    # The stop request may arrive while an update's metrics or cache event are
    # being written. Save that actual update once, even if it was not scheduled.
    if not checkpoints or checkpoints[-1]["optimizer_updates"] != updates:
        save_checkpoint(updates)
    optimizer.zero_grad(set_to_none=True)
    base_hash_after, final_frozen_count = frozen_parameter_hash(unet)
    base_unchanged = base_hash_after == base_hash_before and final_frozen_count == frozen_count
    if not base_unchanged:
        raise RuntimeError("Frozen base parameters changed during training")
    summary = {
        "status": ("training_completed_artistic_evaluation_pending" if updates == args.steps
                   else "training_stopped_after_completed_update_artistic_evaluation_pending"),
        "actual_weight_training": updates > 0,
        "requested_optimizer_updates": args.steps,
        "completed_requested_updates": updates == args.steps,
        "stop_request": dict(stop_state) if stop_state["requested"] else None,
        "optimizer_updates": updates, "microsteps": microsteps,
        "trainable_parameter_count": trainable_count, "frozen_parameter_count": frozen_count,
        "base_parameters_unchanged": base_unchanged,
        "base_parameters_sha256_before": base_hash_before, "base_parameters_sha256_after": base_hash_after,
        "train_artwork_ids": config["train_artwork_ids"], "excluded_artwork_ids": config["excluded_artwork_ids"],
        "checkpoints": checkpoints, "elapsed_seconds": time.monotonic() - started,
        **parameter_changes(named_trainable, initial),
    }
    write_json(output / "training_summary.json", summary)
    print(json.dumps({"status": summary["status"], "updates": updates, "base_unchanged": base_unchanged, "output": str(output)}), flush=True)
    # Do not copy the full UNet to CPU here: that would briefly require another
    # whole model allocation on this unified-memory machine. Drop every strong
    # reference before synchronizing and returning unused MPS allocations.
    cleanup = {"status": "releasing_resources", "optimizer_updates": updates,
               "summary_saved": True, "model_copied_to_cpu": False}
    if device.type == "mps":
        cleanup["before_release"] = mps_memory(torch)
    write_json(output / "resource_cleanup.json", cleanup)
    if args.arm=='perceptual':
        assert all(t.grad is None for t in decoder.parameters())
        del decoder
    del optimizer, parameters, named_trainable, unet, initial, cached, scheduler
    gc.collect()
    if device.type == "mps":
        cleanup["cache_cleanup"] = clear_mps_cache(torch, output, updates, "final_release")
    cleanup["status"] = "resources_released"
    write_json(output / "resource_cleanup.json", cleanup)
    print("Training resources released", flush=True)


def main():
    args = arguments()
    for name in ("HF_HUB_OFFLINE", "TRANSFORMERS_OFFLINE", "HF_DATASETS_OFFLINE", "HF_HUB_DISABLE_TELEMETRY"):
        os.environ[name] = "1"
    output = args.output_dir.expanduser().resolve()
    output.mkdir(parents=True, exist_ok=True)
    if any((output / name).exists() for name in ("run_config.json", "metrics.jsonl", "training_summary.json")):
        raise FileExistsError("Output directory contains a prior run; use a new output directory to preserve it")
    stop_state = {"requested": False, "signal": None}

    def request_stop(signum, _frame):
        # Python signal handlers must not call torch, save files, or raise while
        # the optimizer is busy. A repeated signal preserves the first request.
        if not stop_state["requested"]:
            stop_state["signal"] = signal.Signals(signum).name
            stop_state["requested"] = True

    previous_handlers = {sig: signal.signal(sig, request_stop) for sig in (signal.SIGTERM, signal.SIGINT)}
    try:
        train(args, output, stop_state)
    except BaseException as error:
        write_json(output / "failure.json", {
            "status": "failed_or_interrupted", "error_type": type(error).__name__,
            "error": str(error), "traceback": traceback.format_exc(),
        })
        raise
    finally:
        for sig, handler in previous_handlers.items():
            signal.signal(sig, handler)


if __name__ == "__main__":
    main()
