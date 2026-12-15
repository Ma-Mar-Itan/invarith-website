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
- `src/archive.mjs` and `src/research-log.mjs` validate and render approved items in `src/content.json`.

## Publish

This repository is public. Keep unpublished drafts, raw data, private contact information and credentials outside the repository. Everything in `public/` ships to the site.

Each archive entry needs `approved` set to true, a unique lowercase hyphenated `slug`, `title`, `summary` and an ISO calendar `date`. Use plain text. Include enough detail to assess the work, conditions, uncertainty and limitations.

### Research Log

Prepare each article privately from the checked experiment report. Verify all numbers, comparisons, units and figure captions against the original outputs. Keep raw logs, drafts, private links, identifiers and review notes outside this repository. The build checks structure and the release flag. It cannot verify scientific accuracy or consent.

Once cleared for public release, append one object to the array in `src/content.json`. Use `collection` set to `"research-log"` and the common fields above. Use a stable slug and the publication date in `YYYY-MM-DD` format, no later than today in UTC. Use a short summary that states the finding in context. Supply all six additional fields below. Separate paragraphs with blank lines.

| Field | Content |
| --- | --- |
| `outcome` | Exactly `Positive`, `Negative` or `Inconclusive` relative to the question tested |
| `question` | What the experiment asked and why the answer matters |
| `method` | Setup, data, baseline, controls, evaluation and number of runs |
| `evidence` | Observations with units, denominators, comparison values and uncertainty where available |
| `result` | Interpretation supported by those observations |
| `limits` | Scope, uncertainty and unresolved questions |

Optional arrays are `sources` with objects containing `label` and a public HTTPS `url`, `figures` with `src`, `alt` and `caption`, `questions` with existing research question IDs, and `related` with other public entry slugs. Store only approved, sanitized figures under `public/assets/`. Reference each as `assets/<filename>.webp`, `.png` or `.jpg` using lowercase letters, digits, underscores and hyphens. Check links manually.

Run the build and tests above. Preview `research-log.html` and `research-log/<slug>.html`. The build generates both pages, recent work, links and sitemap entries. The empty log stays out of the sitemap. Update an existing record in place to preserve its permalink. Review the Git diff, commit the content, any approved figures and regenerated `docs/` together, then push to `main`. Verify the deployed article and its link from the log before sharing the URL.

### Multi-experiment reports

For a long report, use the common Research Log fields, `outcome` and an ordered `report` array in place of the five short article fields. A report covering several comparisons can use `Mixed`. Give each section a `heading` and `blocks`. Each block is a paragraph string, a `subheading` object, a figure object with `src`, `width`, `height`, `alt` and `caption`, or a table object with `caption` and `table`. The first row of the table contains column headings. Use a rectangular array of strings.

The article displays the date and approved title. The summary appears on listings. Keep the text and illustrations free of links, internal paths and private metadata. Verify the published numbers and images against the approved source.

### Papers and projects

These two collections also need a nonempty `sections` array with `heading` and `body` strings.

- Use collection `white-papers` with ordered `authors` and `version`. Optional fields include `pdf` relative to `public/` under `assets/`, a DOI URL, `references` and `history` as lists of strings.
- Use collection `projects` with `type`, `scope`, `limits` and a `status` of Prototype, Released or Archived. The date is the last substantive update. Include test conditions and reproducibility details in the sections. Mark simulations explicitly.
- Optional `related` entries are public slugs. The `questions` array holds research question IDs. Check any `repository` and `demo` links manually before release.

Build, run tests and review the generated site. Commit source and `docs/` together. GitHub Pages serves `/docs` from `main`. The default base URL is the project site. Set `SITE_URL` with a trailing slash before building for a different host.
