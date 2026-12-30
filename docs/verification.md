# Verification procedure

[Overview](../README.md)<br>
[Data dictionary](../evidence/README.md)<br>
[Implementation guide](../technical/README.md)

The audit reads existing files. It does not call Gemini, launch ComfyUI, download checkpoints or render new art.

## Run the checks

I tested with Python 3.13.12, NumPy 2.5.4, SciPy 1.18.1, Pillow 13.0.0 and Node.js 24.22.3. In a clean checkout, use an isolated Python environment. From the repository root on macOS or Linux, run the following commands.

```sh
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-audit.txt
.venv/bin/python -B verify.py
node --test technical/workbench/tests/*.test.mjs
```

The inventory check also compares the training scripts and ComfyUI graphs with their archived [source manifest](../technical/source-manifest.json).

### Compare the published Gemini instructions

Save the [portfolio’s instruction file](https://jimengyang.com/assets/authorship/gemini-instructions.json) outside the checkout. Pass its local path to run the same checks and compare each original instruction with the [files used in the studio](../technical/skills/).

```sh
.venv/bin/python -B verify.py --gemini-instructions ../gemini-instructions.json
```

The comparison uses the filename and original text. It ignores translations and display labels. A missing, extra, repeated or edited instruction causes the check to fail.

The [Python script](../verify.py) uses assertions. Leave optimization disabled. The Node tests use built-in modules, including Node’s TypeScript support. They require no package installation. Network access is unnecessary once the Python dependencies are present.

## Expected checks

1. Compare each file listed in [SHA256SUMS](../SHA256SUMS) with the stored digest, including the gallery, code and research material. The manifest excludes itself.
   Check the public portfolio mapping and the SHA-256 values of the locally archived previews. Follow the 14 branch records by their ordered input digests. Check the requests and readings in the reviewed sequence. Match the five illustrated training windows to the training history. These tests establish consistency among the records. The audit does not retrieve externally hosted images or reproduce web generations.
2. Resolve all image input names for 117 graphs. Check output digests, sampler records and the image and graph paths of 22 decision summaries. Reconstruct 70 graphs from [recipes](../evidence/recipes.json), prompt nodes and the original graph-building functions. The other 47 are archival comparisons.
3. Check trainer hashes, example counts and update counts in the five-stage history. Check paired settings, initialization and recorded frozen-base hashes. The trained weights remain private. The audit cannot regenerate their checksums independently.
4. Recompute the values for *Swan Lake*, *Koi* and *Withered Lotus* using the published samples, histograms, saved references and outputs. Histograms use integer bins of floor(L*) computed from the native-resolution source in double precision with sRGB and a D65 white point. The raw full-resolution sources are private. Histogram totals can be checked, but regenerating the input histograms requires those files.
5. Recompute the [four Withered Lotus images](../evidence/lotus-comparison.json), including the center, all nine displayed contrast cells and the full-file teal counts. Recompute edge F1 at 2, 4 and 8 pixels, multiscale contrast, the spatial distribution of changes in *Withered Lotus*, the neighboring-pixel comparison in *Cliff Face*, color dispersion in *Koi*, four swatch-guided renders, the two matched text controls for *Koi* and nine structural tests. [Judgment and revision](06-feedback.md) explains why the color and structure masks have different denominators.
6. Run the Node tests. The [one-use judgment tests](../technical/workbench/tests/judgment.test.mjs) check source revisions, explicit approval, mismatched targets, expiry and reuse with synthetic notes. Additional tests cover review state, scopes, contradictory feedback, coordinate validation, measurement functions, path serialization and input matching. Thirty layout entries share twelve distinct path vectors.

## Boundaries of reproducibility

[The guide test](../technical/workbench/tests/guides.test.mjs) recomputes each vector digest and checks the stored prepared raster digest. It does not independently rerasterize the vector. The archive records the original Sharp and librsvg versions. The graph audit uses stored prompts as inputs. It cannot recover a missing web conversation or independently certify a provider’s identity.

Exact output regeneration would additionally require the original model weights, trained adapters, custom nodes, image preprocessing and computing environment. Even at a fixed seed, identical numerical results across devices are not guaranteed. The measurements are descriptive for the observed images. The code does not evaluate artistic success.

The [earlier checker](../technical/workbench/preflight.py) and [calibration script](../technical/workbench/calibrate.cjs) are research sources, separate from the verification command. The latter expects Sharp and the original file layout, including private source data for the Swan Lake adjustment. The public audit checks the resulting color study directly.
