# Releasing SPS DEVKIT

The source tree is the public repository. Installers can use the ZIP from GitHub Releases or clone
the repository into a folder named `sps_devkit`.

## Build the release ZIP

From the repository root with Node.js 24:

```sh
npm ci --prefix tests
npm test --prefix tests
node tools/package.mjs
```

The packager writes `dist/sps_devkit-<version>.zip`. The archive contains a single `sps_devkit`
folder with the manifest, runtime, license, and user documentation. Local dependencies, GitHub
configuration and the browser mock stay in the source tree.

## Publish on GitHub

1. Match the version in `fxmanifest.lua` and `shared/constants.lua`, then update the changelog.
2. Review the [FiveM smoke checks](testing.md#manual-fivem-runtime-checklist) on a test server.
3. Push the source and wait for **Validate** to pass. GitHub Actions builds an install ZIP on
   `main` and version tags.
4. Create a draft release, select the commit and a matching tag such as `v1.2.0`, and attach the
   install ZIP. Use the matching [changelog entry](../CHANGELOG.md) for the notes. Review the draft
   before publishing. [GitHub Releases documentation](https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository)
