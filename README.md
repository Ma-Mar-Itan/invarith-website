# Invarith

[Visit the website](https://ma-mar-itan.github.io/invarith-website/)

A static site about decentralized swarm learning. The homepage uses a WebGL 2 particle simulation with local steering and temporary links, a Canvas 2D fallback and responsive still images. Navigation and the learning example remain readable without JavaScript.

## Develop

Use Node.js 22 or later. No package installation is necessary.

```sh
node build.mjs
node --test tools/site.test.mjs
node tools/serve.mjs
```

Open [the local preview](http://127.0.0.1:4173/invarith-website/). Run the build after editing. The build replaces the generated `docs/` directory. Never hand-edit those files.

- `src/layout.mjs` defines the site URL, navigation, metadata and common layout.
- `src/home.mjs` and `src/pages.mjs` contain the main pages and research questions.
- `public/assets/` holds the motion renderer, scripts, styles, icon and images.
- `src/archive.mjs` validates and renders approved items in `src/content.json`.

## Publish

This repository is public. Keep unpublished drafts, raw data, private contact information and credentials outside the repository. Everything in `public/` ships to the site.

Each archive entry needs `approved` set to true, a unique lowercase hyphenated `slug`, `title`, `summary`, an ISO calendar `date` and a nonempty `sections` array with `heading` and `body` strings. Use plain text. Include enough detail to assess the work, conditions, uncertainty and limitations.

- Use collection `white-papers` with ordered `authors` and `version`. Optional fields include `pdf` relative to `public/` under `assets/`, a DOI URL, `references` and `history` as lists of strings.
- Use collection `projects` with `type`, `scope`, `limits` and a `status` of Prototype, Released or Archived. The date is the last substantive update. Include test conditions and reproducibility details in the sections. Mark simulations explicitly.
- Optional `related` entries are public slugs. The `questions` array holds research question IDs. Check any `repository` and `demo` links manually before release.

Build, run tests and review the generated site. Commit source and `docs/` together. GitHub Pages serves `/docs` from `main`. The default base URL is the project site. Set `SITE_URL` with a trailing slash before building for a different host.
