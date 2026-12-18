# Build the Atelier skin

Install Node.js 20 or newer with npm, and Python 3.9 or newer. Run these commands from the repository root:

```sh
npm ci
npm run build
```

On Windows, if Python is installed as the `py` launcher, run `npm ci` followed by `py -3 skin/build.py`.

The build bundles the Three.js renderer, combines the skin code and styles, and packages the optimized machine, cup and tablet models already included in the repository. It produces `dist/atelier-<version>.zip` and an unpacked preview under `dist/atelier/`. The public skin ZIP includes `manifest.json`, `LICENSE` and `NOTICE` at its root alongside the third-party notices. To rebuild a published version, use the source archive from the matching [release](https://github.com/eycprojects/Atelier/releases).

The phone cup transfer feature connects to `https://cups.coffeeianism.com`. Set the environment variable `ATELIER_CUP_TRANSFER_ORIGIN` to your own HTTPS origin before building to use a different deployment. An empty value disables the transfer service.

For installation on a tablet, download the ready-made ZIP and follow the [installation instructions](../README.md).
