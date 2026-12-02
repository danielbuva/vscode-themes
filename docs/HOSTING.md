# Hosting the gallery

The gallery lives at [danielbuva.github.io/vscode-themes](https://danielbuva.github.io/vscode-themes/). It is an ordinary static directory. Opening the site needs no account, server process, database or third-party API key.

## Try a change locally

With the root dependencies installed, run `npm run preview:build`, then `python3 -m http.server 4173 --directory dist/preview`. Open `http://localhost:4173`. This directory is portable to another static host, including one that serves the site under a subpath.

## Update the public preview

1. Review the captures, run the PR checks and commit the source changes. Push that commit to a branch on `origin` so the source and its evidence remain accessible.
2. Run `npm run preview:deploy` from that checkout. The command rebuilds the site and pushes a normal commit containing only the static output to `gh-pages`. Concurrent changes cause a rejected push and a fresh run picks up the new parent.
3. Watch the **pages build and deployment** run on GitHub. On the live site open one theme, compare a second, and check an install link. [Deployed source revision](https://danielbuva.github.io/vscode-themes/site-revision.txt) · [Deployment history](https://github.com/danielbuva/vscode-themes/deployments/github-pages)

The repository's Pages source is the root of `gh-pages`. GitHub selected this source when the branch was first pushed. When setting up a fork, check Settings → Pages and select that source if necessary. Repeat deployments use ordinary Git credentials with repository write access. The preview branch has its own history and deploying it has no effect on the extension listings. [GitHub Pages configuration](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

For a rollback, revert the unwanted gallery commit on `gh-pages` and push the revert. The previous site's source revision and assets return together. Fix the source on a feature branch before deploying again.
