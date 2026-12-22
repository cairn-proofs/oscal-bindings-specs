# Proposal

## Why

A binding author or a reviewer must clone this repository to read or search the specs. No URL
opens a requirement by its identifier, so an issue, a pull request or a binding document cannot
link `BMB-001` in a form that stays stable when the title of the requirement changes (#148).

## What Changes

1. A GitHub Pages site at `https://cairn-proofs.github.io/oscal-bindings-specs/`. The site uses the
   default path and no custom domain, because the default path needs no setup outside GitHub.
2. The site has two parts:
   1. A small website in plain HTML and JavaScript at the root. It shows the release list, the
      links to the docs, the manifests and the corpus case index, and an identifier lookup.
   2. One spek single-page app (SPA) of `main` under `/main/`. Each view of it says that it shows
      unreleased content. spek already builds and indexes this repository, and `main` gives an
      identifier a target before its first release.
3. The identifier URL `?id=<ID>` opens the heading of a requirement or a scenario. The form
   `?id=<ID>&v=<version>` names one version. The version is `main`, or a release version without
   build metadata, for example `0.13.0`. The short form needs no URL encoding: a `+` in a query
   string reads as a space. The website also accepts the full version and removes the build
   metadata.
4. A retired identifier shows its reason from `openspec/spec-ids.yaml`, and a link to its
   replacement when it has one. 9 of the 129 retired identifiers have no replacement.
5. The release list shows each published release, a link to its archive, and the `sha256` from
   its `SHA256SUMS`. A release has no spec pages in this change. A later change adds the SPA of
   each release, so that a reviewer can check the change to the release pipeline alone.
6. The docs, the naming manifest, the constraint manifest and the corpus case index are links to
   the files on GitHub, at `main` or at the release tag. The spec links to
   `docs/canonical-json.md` and `docs/back-matter-keys.md` open the same files on GitHub. Links
   need no view code.
7. The spek fork `dfkunstler/spek` gets the changes that the site needs: deep links that open on a
   first visit, an identifier index in the static build that makes each `[ID]` citation a link, a
   base URL for the links that leave `openspec/`, and a banner on each view. The site pins the fork
   by commit.
8. A new workflow `.github/workflows/pages.yml` builds the site with the official Pages actions.
   It deploys on a push to `main` that changes `openspec/`, `docs/` or the site tooling, when a
   release is published, and by hand. On a pull request it builds and checks the site, and does not
   deploy. The check fails when a live identifier of the specs has no heading in the SPA.
9. A script creates one numeric GitHub autolink for each prefix of `openspec/spec-ids.yaml`, for
   example `BMB-<num>` to the identifier URL. The ledger holds 18 prefixes after this change, so
   the script creates 18 autolinks. An administrator runs it. A binding repository can run it for
   its own repository.
10. The README links the site.
11. The rules of the site are a new capability `spec-site` with the new prefix `SITE` and
    `implemented-by` `contract-store`. It does not go into `contract-store`, because that spec is
    already large, and a capability that only the contract store implements can have its own
    spec. Note 11 of "Find your way" in `AGENTS.md` says that all requirements that the store runs
    or publishes use `STO`. The note changes: it names `SITE` and states that such a capability
    can have its own spec. The requirements fix the identifier URL form, so a change to it follows
    the version rule of the store.

The release archive and its `CONTENTS` do not change. The release pipeline in
`.github/workflows/build.yml` and `scripts/verify-release.sh` do not change.

## Capabilities

### New Capabilities

1. `spec-site`: the published site of the specs, the identifier URL, the version parameter, the
   retired identifiers and the check that each live identifier has a target.

### Modified Capabilities

None. [SRF-010] forbids each prefix of the contract store ledger as a binding-local prefix. It
reads the ledger, so it covers `SITE` with no change of its text.

## Impact

1. New store tooling: `scripts/site.ts`, `scripts/autolinks.ts` and the website sources in
   `site/`. The tooling is not in the release archive.
2. New workflow: `.github/workflows/pages.yml`. It needs GitHub Pages turned on with GitHub Actions
   as its source. Pages is off now.
3. Changed files: `package.json` (new scripts and `check:serial` steps), `.gitignore` (the site
   output), `tsconfig.json` and the `lint` script (the `site/` sources), `README.md` (the site
   link), `DEVELOPING.md` (the `site/` directory), `AGENTS.md` (note 11 and the new paths),
   `openspec/spec-ids.yaml` (the prefix `SITE`), `openspec/scenario-checks.yaml` and
   `openspec/coverage.json`.
4. Outside dependency: the spek fork at a pinned commit, in CI only. A local `npm run check` does
   not need spek or the network.
5. Bindings: a binding-local requirement cannot use the prefix `SITE` ([SRF-010]). No known
   binding uses it. A binding can link the identifier URL and can add the same autolinks.

[SRF-010]: ../../specs/binding-surface/spec.md#requirement-srf-010-a-binding-local-requirement-does-not-use-a-contract-store-prefix
