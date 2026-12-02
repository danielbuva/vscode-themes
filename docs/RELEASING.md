# Releasing a theme

A release updates one existing listing under the publisher `dani`. Each theme directory owns its manifest, shipped theme, changelog, notices, and package file list. The root npm package is private. A checkout of the repository and the Node version in `.nvmrc` are enough to build an installable VSIX. Install tests also need the VS Code command-line launcher.

## Choose a version

Use a patch for fixes, a minor for a deliberate expansion in coverage, and a major for a breaking change such as raising the minimum editor version. Keep the publisher, extension name, theme label and base theme stable. People may have the label in settings, profiles, and workspace customizations. Older versions of VS Code inherit their own defaults for UI surfaces that they implement.

The original import tags mirror public version numbers. Two imported manifests trail those tags. Check the live listing every time. The first releases built with this workflow used the following versions.

| Directory | Extension ID | Imported manifest | Prior Marketplace version | Released version | Minimum editor |
| --- | --- | --- | --- | --- | --- |
| nya | dani.nya | 0.3.1 | 0.4.0 | 0.4.1 | 1.76.0 |
| danica | dani.danica | 0.0.3 | 0.0.3 | 0.0.4 | 1.76.0 |
| laurent | dani.laurent | 0.0.1 | 0.0.2 | 0.0.3 | 1.76.0 |
| cute-theme | dani.cute-theme-hi | 0.0.1 | 0.0.1 | 0.0.2 | 1.69.0 |

The public history, measurement date and sources are in the [Marketplace snapshot](IMPACT.md). Each manifest retains its original caret range.

## Build and inspect

From the repository root, with the Node version in `.nvmrc` selected:

```sh
npm ci --ignore-scripts
npm run validate
npm run format:check
npm test
npm run docs:check
npm run preview:build
npm run package -- nya
npm run test:install -- nya
```

Omit the directory from the last two commands to package and install all four. Files land in `dist/<publisher>.<name>-<version>.vsix`. `test:install` installs into disposable directories and asks VS Code for the exact installed IDs and versions. Set `VSCODE_CLI` to the full path to the desired installation’s `bin/code` if it is outside the standard macOS locations or the shell search path. On Windows, use the installation’s `bin/code.cmd` or `Code.exe`.

The packager uses the locked Microsoft vsce tool, includes the files enumerated in each manifest, then reads back the ZIP. It checks the contents against source, the package metadata, VSIX asset references and relative README links. Git revision URLs keep screenshots attached to the correct release. The build fixes ZIP entry order and timestamps from the commit. To compare two builds, run the same command twice on the same commit, Node version and OS, and compare the printed SHA-256 values.

The npm override for vsce’s glob matcher pins a release containing the upstream security fixes. Recheck that override when updating vsce. The extensions themselves ship no runtime dependencies.

PR checks exercise both engine floors, the build, install, docs and preview. Download the `theme-vsix` artifact from the passing **Verify themes** run to try the actual package. Review the rendered-workbench step and visual diff for any intentional visual changes. Package from the final public commit when preparing a release so its screenshot and design-note links resolve.

## Approve and distribute one artifact

1. Review the [provenance notes](PROVENANCE.md), including upstream notices, the scope of the first-party MIT license, and the separately credited artwork.
2. Set the intended version in that theme’s manifest, date its top changelog entry, and commit the changes. From a clean checkout of the approved commit, run `npm run release:check -- nya` (substitute the chosen directory). This reads the live Gallery, checks the candidate version and changelog, builds the VSIX and prints its digest. It downloads the currently published package, installs it, checks the picker label and base theme, then upgrades the same isolated profile to the candidate. Save the digest and commit with the release notes.
3. Open that version in VS Code to inspect editor changes affecting the selected theme. Keep the previous VSIX handy.
4. After the publisher explicitly approves that version and file, sign into the existing publisher account, select the corresponding extension, and upload the **same checked VSIX** using the Marketplace management page. The verification workflows have read-only repository access and no publishing credentials. [Microsoft’s packaging and publishing guide](https://code.visualstudio.com/api/working-with-extensions/publishing-extension)
5. Verify the public Gallery reports the expected ID and new version. Download or install that public version into a clean profile and check the README image and theme picker. Tag the approved source commit with `<directory>-v<version>`, following the existing repository tags. Attach the exact approved file and its digest if creating a GitHub Release. Run `npm run metrics:refresh` to record the new public entry.

A future automated publisher can use GitHub Actions Trusted Publishing. The publisher owner binds the exact repository, workflow filename and protected environment on the Marketplace. Grant `id-token: write` only to the approved release job and publish the previously checked package. Ordinary PR jobs should keep read-only permissions. [Microsoft’s Trusted Publishing instructions](https://code.visualstudio.com/api/working-with-extensions/publishing-extension#publish-with-github-actions-and-trusted-publishing)

## Recovery

A failed preflight or upload can be retried after checking the live listing. If the candidate version already appears, verify the downloaded file and published metadata before taking further action. For a shipped regression, select **Install Another Version** from the extension’s gear menu or install the last good VSIX locally. Prepare a new patch from known-good source, keep the same ID and label, and repeat verification. A forward patch reaches auto-updating users and preserves listing history. Marketplace version numbers cannot be reused after removal. [VS Code’s extension management guide](https://code.visualstudio.com/docs/configure/extensions/extension-marketplace) · [Marketplace version removal](https://code.visualstudio.com/api/working-with-extensions/publishing-extension#removing-specific-extension-versions)

## Optional Open VSX distribution

Open VSX has its own namespace ownership, Eclipse publisher agreement and release credentials. A Marketplace identity alone does not establish ownership of the matching Open VSX namespace. Before approving a second channel, confirm namespace access and redistribution rights, including for artwork, and choose a maintainer responsible for mirroring fixes. The same independently tested VSIX can be used once these are settled. [Open VSX publishing guide](https://github.com/eclipse-openvsx/openvsx/wiki/Publishing-Extensions)
