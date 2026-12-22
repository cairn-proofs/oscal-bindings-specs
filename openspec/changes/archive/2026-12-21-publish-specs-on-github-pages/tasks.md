# Tasks

## 1. The spek fork

- [x] 1.1 In `dfkunstler/spek`, implement the four changes of [D2]: the deep-link fix, the input
      `id-index-path` with the index format of [D2] and the `[ID]` citation links, the input
      `link-base`, and the input `banner`. Verify with a static build of this repository in a new
      browser profile: a link to a heading opens that heading on a first visit, the index holds
      one entry for each requirement heading and each scenario heading of `openspec/specs/` (302
      and 919 when this task list was written), `[BMB-001]` in a spec is a link,
      `../../../docs/canonical-json.md` opens the file under the `link-base` URL, and each view
      shows the banner.
- [x] 1.2 Push the changes of 1.1 to a branch of `dfkunstler/spek` and record the commit. Verify
      that `gh api repos/dfkunstler/spek/commits/<commit>` returns the commit.

## 2. The website and the site build

- [x] 2.1 Add `site/lookup.ts` with `normalizeId`, `normalizeVersion` and `resolve` of [D4], and
      `site/site.ts` and `site/index.html` with the page of [D4], [D5] and [D6]. Add `site/**/*.ts`
      to `include` of `tsconfig.json`, and `site` to the paths of the `lint` script. Run
      `npm run headers:fix`. Verify `npm run typecheck`, `npm run lint` and `npm run headers:check`
      pass, and verify that `git grep -n innerHTML -- site` finds no match.
- [x] 2.2 Add `scripts/site.ts` with `--build` ([D3], [D5], [D6]) and `--self-test` ([D9]). The
      build bundles `site/site.ts` to `_site/site.js` with esbuild, copies `site/index.html`, and
      writes `_site/versions.json` and `_site/ids/main.json`. Add the scripts `site:build` and
      `site:self-test` to `package.json`, add `site:self-test` to `check:serial`, and add `_site/`
      to `.gitignore`. Verify `npm run site:self-test`, `npm run check:parallel:self-test`,
      `npm run typecheck` and `npm run lint` pass, and verify that the self-test names include
      `SITE-001.01`, `SITE-002.01` to `SITE-002.05`, `SITE-003.01`, `SITE-003.02`, `SITE-004.01` to `SITE-004.05`
      and `SITE-005.01` to `SITE-005.03`, each followed by `:`.
- [x] 2.3 Run `npm run site:build` with the spek index of a local build from 1.1 and a
      `tmp/releases.json` written as [D7] item 2.3 states. Verify that the build exits with code 0,
      that `_site/ids/main.json` holds one live identifier for each requirement heading and each
      scenario heading of `openspec/specs/`, and one retired identifier for each `retired` entry of
      `openspec/spec-ids.yaml` (1221 and 129 when this task list was written), that
      `_site/versions.json` lists each published release, the highest version first, and that
      `git status --short` shows no file under `_site/`.

## 3. The Pages workflow and the autolinks

- [ ] 3.1 Add `.github/workflows/pages.yml` as [D7] states, with the spek commit of 1.2 in `uses:`
      and in `spek-version`, and each new action pinned by commit with its version in a comment.
      Verify that the run of the workflow on the pull request passes, and that its log shows the
      identifier check of [D3] and no `configure-pages`, upload or deploy step.
- [x] 3.2 Add `scripts/autolinks.ts` as [D8] states, the scripts `autolinks` and
      `autolinks:self-test` to `package.json`, and `autolinks:self-test` to `check:serial`. Run
      `npm run headers:fix`. Verify `npm run autolinks:self-test`, `npm run typecheck`,
      `npm run lint` and `npm run headers:check` pass, and verify that
      `npm run autolinks` without `--apply` prints one autolink for each prefix of the ledger and
      makes no network call.

## 4. Sync the spec and record the prefix

- [x] 4.1 Sync the delta spec into `openspec/specs/spec-site/spec.md`, with the title
      `# spec-site Specification`, the `## Purpose` of the delta and `## Requirements`. Add the
      prefix entry `SITE` of [D10] to `openspec/spec-ids.yaml`. Verify `npm run spec-ids`,
      `npm run spec-ids:self-test`, `npm run requirements:check`, `npm run shipped:check`,
      `npm run archive:self-test` and `npm run validate` pass, and verify that
      `git diff --quiet origin/main -- openspec/requirements.json scripts/build-archive.ts` exits
      with code 0.
- [x] 4.2 Run `npm run coverage:write`. Verify `npm run coverage:check` passes, and verify that
      `openspec/coverage.json` lists a self-test for each scenario of `spec-site`, and that
      `openspec/scenario-checks.yaml` has no entry for `SITE-*`.
- [x] 4.3 After 4.1, run `npm run autolinks` without `--apply`. Verify that it prints 18
      autolinks, and that one has the key prefix `SITE-`.

## 5. Documentation

- [x] 5.1 Change note 11 of "Find your way" in `AGENTS.md` to the text of [D10] item 1, and add
      the rows of [D10] item 2 to its table. Add `site/` to the repository layout of
      `DEVELOPING.md`. Add a link to `https://cairn-proofs.github.io/oscal-bindings-specs/` to
      `README.md`, and a row for `site/` to its table "What is in this repo". Verify
      `npm run binding-links:check` and `npm run tenets:check` pass, and verify that
      `git grep -n "Requirements that the store runs or publishes use"` finds no match.

## Workflow follow-up

- Before the merge, an administrator sets the Pages source of the repository to GitHub Actions.
- After the merge, publish a release or run the check on a test release event, and verify that a
  `release` event starts a `workflow_dispatch` run of `pages.yml` and refreshes `versions.json`.
- After the merge, verify that the Pages workflow deployed the site, and that
  `https://cairn-proofs.github.io/oscal-bindings-specs/?id=BMB-001` opens the heading of
  `BMB-001` with the unreleased banner.
- After the site is live, an administrator runs `npm run autolinks -- --apply`. Verify in an issue
  comment that `BMB-001` links the identifier URL with its leading zeros.
- Regenerate `.agents/summary/` with the codebase-summary workflow, so that
  `codebase_info.md` lists the prefix `SITE`.
- Open the issue for the later change that adds the SPA of each release to the release pipeline.
- Close #148 with the pull request.

[D2]: design.md#d2-the-spek-fork
[D3]: design.md#d3-the-identifier-index-and-the-identifier-check
[D4]: design.md#d4-the-website-and-the-identifier-lookup
[D5]: design.md#d5-the-release-list
[D6]: design.md#d6-the-links-to-the-docs-the-manifests-and-the-corpus-case-index
[D7]: design.md#d7-the-pages-workflow
[D8]: design.md#d8-the-autolink-script
[D9]: design.md#d9-the-checks
[D10]: design.md#d10-the-capability-spec-site-and-the-prefix-site
