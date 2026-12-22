# Design

## Context

See proposal.md, "Why". These facts of the repository shape the design:

1. The specs hold 302 requirements and 919 scenarios in 15 capability specs.
   `openspec/spec-ids.yaml` holds 17 prefixes and 129 retired identifiers. 9 retired identifiers
   have no `replaced_by`. `openspec/changes/archive/` holds 80 archived changes.
2. The specs cite identifiers 381 times in the form `[ID]`. Only 6 citations, all in
   `profile-resolution`, have a link reference definition. Four relative links leave
   `openspec/`: three to `docs/canonical-json.md` and one to `docs/back-matter-keys.md`.
3. `npm run spec-ids` already fails when a citation names no live or retired identifier, or when a
   link to a spec names no heading. The site needs no second check of the Markdown links.
4. `scripts/spec-ids.ts` exports `parseSpec`, `parseLedger`, `canonical` and `render`.
   `scripts/spec-markdown.ts` exports `readRepository`. `render` pads a requirement number to 3
   digits and a scenario number to 2 digits.
5. The 14 published releases each hold the archive and `SHA256SUMS`. `SHA256SUMS` has one line.
   The tags carry build metadata, for example `v0.13.0+oscal.1.2.3`. The manifest files differ by
   tag: `v0.1.0+oscal.1.2.3` has no `manifest/1.2.3/names.json`, and releases before
   `v0.9.0+oscal.1.2.3` have no `manifest/1.2.3/constraints.json`.
6. The workflows pin each action by commit, with the version in a comment. A job that can mint an
   OIDC token runs no npm code (`.github/workflows/build.yml`, job `attest`).
7. GitHub Pages is off for the repository.
8. The spek GitHub Action builds one HTML file. Its input `spek-version` takes a tag, a branch or a
   commit. The `master` branch of `dfkunstler/spek` has no deep-link fix and no identifier index.
9. `esbuild` is a dev dependency, and `scripts/templates.ts` uses it.

## Goals / Non-Goals

**Goals:**

1. A stable identifier URL that does not change when a title changes.
2. A site build that runs in CI only. A local `npm run check` needs no spek and no network.
3. Pure functions for each rule of the website and the build, so that self-tests cover them.
4. The rules of [specs/spec-site/spec.md](specs/spec-site/spec.md).

**Non-Goals:**

1. Site views of the docs, the manifests or the corpus case index.
2. Search beyond the search of the spek SPA.
3. Monitoring of the deployed site.

## Decisions

### D1. The site layout

The build writes the site to `_site/`, the default path of `actions/upload-pages-artifact`.
`.gitignore` gets `_site/`. The repository commits no site output.

```
_site/
  index.html          website: release list, links, identifier lookup
  site.js             website code, bundled from site/*.ts by esbuild
  versions.json       release list (D5)
  ids/main.json       identifier index of main (D3)
  main/index.html     spek SPA of main
```

The website sources are `site/index.html`, `site/lookup.ts` and `site/site.ts`. `lookup.ts` holds
the pure rules of D4. `site.ts` holds the DOM code. A TypeScript source, not a plain JavaScript
file, lets `npm run typecheck` cover the code, and the self-test of `scripts/site.ts` imports
`lookup.ts` directly. `tsconfig.json` gets `site/**/*.ts` in `include`. The `lint` script gets
`site` as a path. `index.html` loads `site.js` only, with no outside script, font or style.

The alternative was one HTML file with an inline script. It cannot be typechecked or imported by a
self-test.

### D2. The spek fork

The SPA of `main` comes from the spek GitHub Action of `dfkunstler/spek`. The workflow pins it by
commit in `uses:` and passes the same commit as `spek-version`. The fork gets these changes in its
own repository. Each change is necessary for the site to work:

1. A deep link opens its view and heading on a first visit. Now a first visit opens the overview.
2. The input `id-index-path` writes a JSON identifier index next to the HTML file. The index is an
   array of `{ "id", "kind", "href" }`. `id` is the identifier as the heading writes it, for
   example `BMB-001.02`. `kind` is `requirement` or `scenario`. `href` is the fragment that opens
   the heading, relative to the HTML file. The static build uses the same index to make each
   `[ID]` citation a link.
3. The input `link-base` is the base URL of a relative link that leaves `openspec/`. The site sets
   it to `https://github.com/cairn-proofs/oscal-bindings-specs/blob/main/`. Then
   `../../../docs/canonical-json.md` opens the file on GitHub.
4. The input `banner` is a text that each view shows at its top. The site sets it to "Unreleased:
   this page shows the main branch, not a release." The static HTML file also holds the text.

The action also gets the input `spek-repository`, with the default `spekhq/spek`. The action checks out
the repository that it builds from, and it named `spekhq/spek` only, so it could not build a commit of
the fork. The workflow sets `spek-repository` to `dfkunstler/spek`. The scenario `h4` headings get
anchors from the fork, because a scenario has no anchor of its own in spek, and the index needs a
different `href` for each identifier.

spek owns the anchors and the routes. The site reads `href` from the spek index and computes no
anchor. A change of the spek anchor rules then cannot break an identifier URL.

### D3. The identifier index and the identifier check

`scripts/site.ts --build` writes `_site/ids/main.json`:

```json
{
  "version": "main",
  "ids": { "BMB-001": { "href": "#..." } },
  "retired": { "FAC-001.02": { "reason": "...", "replacedBy": "FAC-005.01" } }
}
```

1. `ids` holds each live requirement and scenario identifier, in the form of `render`, with the
   `href` of the spek index.
2. `retired` holds each entry of `retired` in `openspec/spec-ids.yaml`, with its `reason`, and
   `replacedBy` when the entry has `replaced_by`. The script reads the reason with the `yaml`
   package. It does not change `parseLedger`, because the generated binding checker bundles
   `scripts/spec-ids.ts`, and a change there needs `npm run templates:write`.

The build is also the identifier check. It reads the live identifiers from the headings of
`openspec/specs/*/spec.md` with `readRepository` and `parseSpec`, and compares them with the spek
index. The build fails and writes no file when:

1. A live identifier has no entry in the spek index. The message names each such identifier.
2. The spek index has an identifier that is not live. The message names each one.
3. The spek index is not valid: not a JSON array, an entry without a string `id` that matches the
   `ID` rule, a `kind` that is not `requirement` or `scenario`, an `href` that is not a string that
   starts with `#`, or an identifier on two entries.
4. `parseSpec` reports a malformed heading.
5. The same `href` is on two entries.
6. `_site/main/index.html` does not hold the banner text of `--banner` (D7 item 2.5). The message
   names the file. This is the check of SITE-001.01.

Each failure is fatal and goes to stderr with the prefix `[site]`. The exit code is 1. This check
is the link check of the issue: each live identifier has a target in the SPA.

### D4. The website and the identifier lookup

The website reads the query string with `URLSearchParams` and uses the first value of each
parameter. `lookup.ts` holds these rules:

1. `normalizeId(raw)`. Required for a lookup. The value is at most 32 characters. The function
   removes the white space at each end and makes the letters uppercase. The value must match
   `^[A-Z]{2,5}-\d+(?:\.\d+)?$`. The function returns `render(canonical(value))`, so `bmb-1.2` and
   `BMB-0001` become `BMB-001.02` and `BMB-001`. `canonical` strips the leading zeros, and `render`
   pads again. Any other value returns no identifier. This rule also makes the leading zeros of an
   autolink number irrelevant.
2. `normalizeVersion(raw)`. Optional. The value is at most 64 characters. `main` stays `main`. The
   function removes one leading `v`, then the text from the first `+` or space to the end. The
   rest must be a Semantic Versioning core with an optional pre-release part. Any other value
   returns no version.
3. `resolve(id, version, versions, index)` returns one result. The first rule that matches wins,
   in this order: `bad-id` or `bad-version` (the id first); then `unknown-version`; then the
   identifier rules. With the version absent or `main`, a live identifier gives `forward`, a
   retired one gives `retired`, and any other gives `unknown-id`. With a release version, a retired
   identifier gives `retired`, a live one gives `release-without-pages`, and any other gives
   `unknown-id`. The results:
   1. `forward`: the identifier is live in `main`, and the version is absent or `main`. The page
      replaces its location with `main/index.html` and the `href`. The SPA banner says that the
      content is unreleased.
   2. `retired`: the identifier, or the requirement of a scenario identifier, is retired. The page
      shows the reason. When `replacedBy` exists, the page shows a link `?id=<replacedBy>`.
   3. `release-without-pages`: the version names a release of `versions.json`. No release has spec
      pages in this change. The page names the release, links its GitHub release page, and links
      the identifier in `main` with the word "unreleased".
   4. `unknown-version`: the version is valid and names no release. The page says so and shows the
      release list.
   5. `unknown-id`: the identifier is valid and is neither live nor retired. The page says so and
      links `main/index.html`.
   6. `bad-id` or `bad-version`: the value fails its rule. The page says so.
4. With no `id`, the page shows the release list and the links of D6. A `v` without an `id` has no
   effect.

`site.ts` writes each value from the query string or a JSON file with `textContent`, never with
`innerHTML`. When `fetch` of `versions.json` or `ids/main.json` fails or returns JSON that is not
valid, the page says which file it could not read. The lookup then stops. The release list still
shows when `versions.json` loaded. The page writes nothing to the console.

The latest release is the release with the highest version precedence, as in
`scripts/version-lib.ts` (`precedence`). In this change no release has spec pages, so the lookup
always goes to `main`. The later change adds the release pages and the rule "the latest release
that holds the identifier".

### D5. The release list

The workflow writes the published releases to `tmp/releases.json` before the build (D7). Each item
is `{ "tag", "url", "published", "assets": [{ "name", "url" }], "sha256sums" }`. `sha256sums` is
the text of the `SHA256SUMS` asset. The file excludes drafts. The script reads the file, so the
build makes no network call, and the self-test uses an in-memory list.

`scripts/site.ts` writes `_site/versions.json`. It holds the releases in descending version
precedence, and for `main` its commit and the links of D6. Each release has `version` (the tag
without `v` and without build metadata, the lookup key), `tag`, `url`, `published`, the archive name, URL and
`sha256`, and the links of D6. The build fails, with a message that names the tag, when:

1. A tag does not parse with `parseVersion`.
2. Two releases have the same version without build metadata. The version rule of the store does
   not allow it, so this is a defect.
3. A release has no asset `oscal-bindings-specs-<tag without the leading v>.tar.gz` or no asset
   `SHA256SUMS`. The archive name keeps the build metadata: the tag `v0.13.0+oscal.1.2.3` gives
   `version` `0.13.0` and the asset `oscal-bindings-specs-0.13.0+oscal.1.2.3.tar.gz`, as
   `scripts/build-archive.ts` names it.
4. `SHA256SUMS` is not one line `<64 lowercase hex digits>  <archive name>` with that exact
   archive name.

The site copies no data of a binding. The root page links the section "Known implementations" of
`README.md` on GitHub, and does not copy it.

### D6. The links to the docs, the manifests and the corpus case index

The root page links the files on GitHub at `blob/main/` for `main`, and at `blob/<tag>/` for each
release. The tag goes into the URL with `encodeURIComponent`, so `+` becomes `%2B`.

1. `main`: each `docs/*.md` file, and the files `manifest/<oscal>/names.json`,
   `manifest/<oscal>/constraints.json` and `corpus/<oscal>/cases.json`. `<oscal>` is the OSCAL
   release from the build metadata of `VERSION`, for example `1.2.3`.
2. Each release: the same three files at the tag, with `<oscal>` from the build metadata of the
   tag. The script links only the files that exist at the tag, by `git cat-file -e <tag>:<path>`.
   A release without a file shows no link for it.

### D7. The Pages workflow

The new workflow `.github/workflows/pages.yml` has these triggers:

1. `pull_request` to `main` and `push` to `main`, with `paths`: `openspec/**`, `docs/**`,
   `site/**`, `scripts/site.ts`, `scripts/spec-ids.ts`, `scripts/spec-markdown.ts`,
   `scripts/version-lib.ts`, `VERSION`, `package.json`, `package-lock.json`, `tsconfig.json` and
   `.github/workflows/pages.yml`.
2. `release` of type `published`.
3. `workflow_dispatch`.

It has these jobs. The workflow permissions are `contents: read`.

1. `dispatch` runs only on `release`. With `actions: write`, it sets
   `env: GH_TOKEN: ${{ github.token }}` and runs
   `gh workflow run pages.yml --ref main --repo "$GITHUB_REPOSITORY"`, because the job has no
   checkout. The release run has the tag as its ref. The environment
   `github-pages` lets only `main` deploy, and this job keeps that rule. The alternative was to let
   `v*` tags deploy to the environment. That widens who can deploy and needs a change of the
   environment by an administrator.
2. `build` runs on every other event, with `contents: read` and `pages: read`. The job `env` sets
   `SITE_BANNER` to the banner text of D2 item 4, the only place of the text:
   1. `actions/checkout` with `fetch-depth: 0`, for the tags of D6, and `persist-credentials:
      false`.
   2. The mise action and `npm ci`, as in `build.yml`.
   3. A step with `GH_TOKEN` that writes `tmp/releases.json` with `gh api --paginate` and
      `gh release download <tag> --pattern SHA256SUMS --output -`.
   4. The spek action of D2, with `spek-repository: dfkunstler/spek`, `output-path:
      _site/main/index.html`, `id-index-path: tmp/spek-ids.json`, `link-base` and
      `banner: ${{ env.SITE_BANNER }}`.
   5. `npm run site:build -- --spek-index tmp/spek-ids.json --releases tmp/releases.json --out
      _site --banner "$SITE_BANNER"`.
   6. Except on `pull_request`: `actions/configure-pages` and `actions/upload-pages-artifact` with
      `path: _site`.
3. `deploy` needs `build`, runs except on `pull_request`, and has the environment `github-pages`
   with `pages: write` and `id-token: write`. It runs only `actions/deploy-pages`, so no npm code
   and no spek code runs in a job that can mint an OIDC token.

The workflow `concurrency` group is `pages-${{ github.ref }}`, and it cancels a superseded run on a
pull request only. The `deploy` job has the group `pages-deploy` with `cancel-in-progress: false`.
Each new action is pinned by the commit of its latest release tag, with the version in a comment.

Each step that fails stops the run. No deploy then happens, and Pages keeps the last site. The
causes are a `gh` error, a spek build error and a failure of D3 or D5. GitHub shows the step log.

### D8. The autolink script

`scripts/autolinks.ts` creates the autolinks of the repository with `gh api`:

1. Options: `--repo <owner/name>`, default `cairn-proofs/oscal-bindings-specs`. The value must
   match `^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$`. Without `--apply`, the script prints the autolinks
   of item 2 and makes no network call, because the GitHub API lists autolinks only for an
   administrator. `--apply` runs items 3 and 4. Another option is an error with exit code 2.
2. The plan has one autolink for each prefix of `openspec/spec-ids.yaml`, 18 with `SITE` (D10):
   `key_prefix` `<P>-`, `url_template`
   `https://cairn-proofs.github.io/oscal-bindings-specs/?id=<P>-<num>` and `is_alphanumeric`
   `false`. A numeric autolink matches digits only, so `CLI-only` gets no link, and `BMB-001.02`
   links `BMB-001`.
3. With `--apply`, the script reads the existing autolinks with `gh api --paginate
   repos/<repo>/autolinks`. An existing autolink with the same key prefix, the same template and
   `is_alphanumeric` `false` is in place. An existing one with the same key prefix and another
   template or kind is a conflict. The script reports each conflict and exits with code 1 before it
   creates any autolink. The script does not change or delete an autolink.
4. A `gh` failure, for example HTTP 403 without administrator permission, stops the script with
   exit code 1 and the `gh` message. The script prints each autolink that it created before the
   failure. A second run creates only the missing ones.

The `plan` function takes the prefixes and the existing autolinks and returns the creations and
the conflicts, so the self-test needs no network.

### D9. The checks

`package.json` gets the scripts `site:build`, `site:self-test`, `autolinks` and
`autolinks:self-test`. `check:serial` gets `site:self-test` and `autolinks:self-test`. Neither
self-test needs spek or the network. The self-tests cover:

1. `lookup.ts`: each rule and each result of D4, including `bmb-1.2`, `BMB-0001`, `BMB-001.002`, the order of D4 item 3 (a retired
   `YML-011` with `v=0.13.0`, `BMB-999` with `v=9.9.9`, `BMB` with `v=9.9.9`, a live identifier
   with `v=main`), a `v` with `+` and with a
   space, a retired scenario of a retired requirement, and values above the length limits.
2. `scripts/site.ts`: each failure of D3 and D5 (including an asset name with build metadata
   whose short and full versions differ), the order of the releases, and the links of D6
   on a temporary git repository with two tags.
3. `scripts/autolinks.ts`: a plan with no autolinks, with all in place, and with a conflict.

`coverage.ts` reads the self-test names in `scripts/*.ts` only, so the self-test of `lookup.ts`
is in `scripts/site.ts`. A self-test name starts with the scenario identifier and `:`. These
scenarios get self-tests:

1. `SITE-002.01` to `SITE-002.05`, `SITE-004.01` to `SITE-004.05` and `SITE-005.01` to
   `SITE-005.03`: `resolve` and the normalize rules of D4, on an in-memory index and release list.
   `SITE-005.01` to `SITE-005.03` use the real entries of `YML-011`, `FAC-001.02` and `MDL-004`
   from `openspec/spec-ids.yaml`.
2. `SITE-003.01` and `SITE-003.02`: the identifier check of D3, on in-memory specs and an
   in-memory spek index.
3. `SITE-001.01`: the banner check of D3 failure 6, on an in-memory `main/index.html` with and
   without the banner text.

No scenario of `spec-site` needs a `by-design` entry.

The Pages workflow run on a pull request is the integration test. It builds the site with the
real spek fork and runs the identifier check of D3.

### D10. The capability `spec-site` and the prefix `SITE`

The rules of the site are a new capability `spec-site`, with the new prefix `SITE` and
`implemented-by` `contract-store`. Reason: the `contract-store` spec is already large, and a
capability that only the contract store implements can have its own spec. The alternatives were
new `STO` requirements, which make `contract-store` larger, and no requirement, which lets the
store change the identifier URL form with no version rule.

The sync commit adds this entry to `prefixes` in `openspec/spec-ids.yaml`, after `CLI`:

```yaml
  SITE:
    capability: spec-site
    next: 6
    implemented-by: contract-store
```

The prefix has four letters. The identifier rules allow two to five, and no check in `scripts/`,
`templates/` or `.github/` assumes three. No known binding ledger uses `SITE`.

These places change with the prefix:

1. Note 11 of "Find your way" in `AGENTS.md`. The new text: "The ledger keeps `MDL` and `NAM`,
   but neither capability has a current spec directory. Prefix entries are permanent. A capability
   that only the contract store implements can have its own spec and prefix, with
   `implemented-by` `contract-store`. `STO` holds the general rules of the contract store, and
   `SITE` (`spec-site`) holds the rules of the published site."
2. The table "Find your way" in `AGENTS.md` gets rows for `site/` (website sources, edit by hand)
   and `_site/` (generated site output, not committed).
3. The autolink script creates 18 autolinks. It reads the prefixes from the ledger, so it needs
   no list of its own.
4. [SRF-010] reads the ledger of the pinned spec artifact. It covers `SITE` with no change of its
   text. The generated binding checker reads the ledger at run time, so `templates:check` does not
   change.
5. `.agents/summary/codebase_info.md` has a table of the prefixes. It is generated, so the workflow
   follow-up regenerates it.

These places do not change:

1. `CONTENTS` of `scripts/build-archive.ts`. `checkSpecContents` (STO-066) requires that the
   archive hold the spec of each capability with `implemented-by` `binding`, and no other spec. The
   archive therefore does not hold `openspec/specs/spec-site/`.
2. `openspec/requirements.json`. The index holds only the capabilities with `implemented-by`
   `binding`, so `npm run requirements:write` gives the same file.
3. `openspec/oscal-classification.yaml`. It classifies the requirements of the index only.
4. `openspec/oscal-departures.yaml`. The site does not depart from OSCAL.

[SRF-010]: ../../specs/binding-surface/spec.md#requirement-srf-010-a-binding-local-requirement-does-not-use-a-contract-store-prefix

## Risks / Trade-offs

1. [The spek fork changes are not on `master` yet] → The workflow pins a commit that holds all
   four changes of D2. The tasks of the fork come first.
2. [A spek action input name differs from D2] → The fork defines the inputs. The workflow follows
   the inputs of the pinned commit, and the run on the pull request fails on a mismatch.
3. [The SPA is about 4.8 MB, 1.2 MB compressed] → Pages serves it compressed. The size is far
   below the Pages limit.
4. [An administrator must turn Pages on before the first deploy] → The workflow follow-up names
   the step. Until then the `deploy` job fails and nothing else breaks.
5. [The site URL changes if the repository gets a new name] → The autolinks then need a new run of
   the script. This is the cost of the default path.

## Migration Plan

1. An administrator sets the Pages source of the repository to GitHub Actions before the merge.
2. The merge to `main` runs the workflow, which deploys the site.
3. After the site is live, an administrator runs `npm run autolinks -- --apply`.
4. Rollback: disable the workflow. Pages keeps the last site. To remove the site, an administrator
   turns Pages off.
