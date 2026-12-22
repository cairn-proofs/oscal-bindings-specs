# Dependencies

## Toolchain pins

`mise.toml` and `mise.lock` are the source of truth. Do not copy a version from this file into
another configuration.

| Tool | Pin location | Use |
|---|---|---|
| Node | `mise.toml`, `package.json` `engines` | Store tooling and binding checker |
| OpenSpec CLI | `mise.toml` | Store commands and strict validation |
| Dafny | `mise.toml` | Check and translate `formal/dafny/` |
| Z3 | Bundled in the Dafny installation | Solver named by `Z3_BUILD` |
| Go | `mise.toml` | Format and check the Go evaluator |
| `goimports` | `mise.toml` | Format generated Go code |
| Python | `mise.toml` | Run the Python evaluator checks |
| npm | Locked by `package-lock.json` | Install store tooling |
| `gh` | Not pinned by the repository | Release verification and release workflows |

`openspec/config.yaml` also pins a preset of shared OpenSpec authoring rules: the `cairn-spec-driven`
collection of `cairn-proofs/openspec`, by commit hash.

The Dafny toolchain is part of the required checks. CI installs it through `mise`.
`formal/REPORT.md` keeps the historical setup of the pilot, but `mise.toml` is the current
installation source.

## npm packages

`.npmrc` requires exact versions, disables install scripts and enforces the Node engine.

| Package | Used by | Role |
|---|---|---|
| `ajv` | Corpus, naming and record checks | JSON Schema validation |
| `@xmldom/xmldom` | `metaschema.ts`, `reference-resolver.ts` | Parse vendored Metaschema XML |
| `json-p3` | `jsonpath.ts` | Strict RFC 9535 evaluation |
| `iregexp-check` | `constraints-regex.ts`, `constraints.ts` | Check RFC 9485 I-Regexp |
| `github-slugger` | `spec-markdown.ts` | GitHub-compatible heading anchors |
| `yaml` | Ledger, coverage, templates and YAML reader | YAML parsing |
| `esbuild` | `templates.ts`, `site.ts` | Bundle the binding checker and the browser code of the site |
| `fast-check` | `headers.property.ts`, `headers-arbitraries.ts` | Property tests of the license header tool |
| `tsx` | Scripts and checks | Run TypeScript |
| `typescript` | `typecheck` | Type check `scripts/**/*.ts` and `site/**/*.ts` |
| `oxlint` | `lint` | Lint `scripts/`, `site/` and `formal/harness/` with the `correctness` rules of `.oxlintrc.json` |
| `@types/node` | TypeScript tooling | Node type declarations |

The binding checker bundle includes its required packages. `templates/binding/README.md` lists them
and their licenses.

## Shipped evaluator dependencies

| Directory | Dependency outside the directory |
|---|---|
| `evaluator/javascript/` | None. The directory includes `bignumber.js` |
| `evaluator/python/` | Python standard library only |
| `evaluator/go/` | Go standard library only. The directory is a Go module with no `require`. A Go binding gets it through the Go command, the public module proxy and the Go checksum database |

`evaluator/javascript/LICENCE.md` records the `bignumber.js` license. The generated language
directories include the Dafny runtime that they need.

## Evaluator generation tools

`scripts/evaluator.ts` runs Dafny translation, Go formatting and language-specific checks. The
generation uses the Dafny, Go, `goimports`, Python and npm tools from the pinned toolchain. `npm run
evaluator:check` performs a fresh translation and compares it with the committed directories.
`scripts/bench-evaluator.ts` needs the same Node, Python and Go tools. Its `--against` mode also needs
`git` and `tar` and a clone that holds the ref.

## External data

| Data | Location and integrity |
|---|---|
| NIST OSCAL JSON Schema | `schemas/<release>/`, checked by `SHA256SUMS` and `SOURCE.md` |
| NIST OSCAL Metaschema modules | `metaschema/<release>/`, checked by `SHA256SUMS` and `SOURCE.md` |
| Metaschema datatypes XSD | `metaschema/<release>/`, from `usnistgov/metaschema` |
| NIST corpus inputs | `corpus/<release>/documents/`, with source commit and `sha256` |
| `usnistgov/oscal-content` clone | Outside the repository. Used only by `content:evaluate` |
| Go module proxy and checksum database | Network. Used only by `go-module:check` through the Go command |

Released schema and Metaschema files must not change. `check-releases.ts` enforces this rule.

## GitHub Actions

| Action | Use |
|---|---|
| `actions/checkout` | Check out the repository and, for release checks, full history |
| `jdx/mise-action` | Install the pinned toolchain |
| `actions/upload-artifact` | Keep the spec artifact and the release notes section of the push run, and the benchmark JSON |
| `actions/download-artifact` | Read the spec artifact in the `attest` job |
| `actions/attest` | Create build provenance and the release promotion attestation |
| `dfkunstler/spek` | Builds the spek app of `main`. A fork of `spekhq/spek`, pinned by commit in `pages.yml`. It adds the deep-link fix and the inputs `id-index-path`, `link-base`, `banner` and `project` |
| `actions/configure-pages`, `actions/upload-pages-artifact`, `actions/deploy-pages` | Publish `_site/` to GitHub Pages. Only `deploy-pages` runs in the job that can mint the OIDC token |

All workflows pin actions by full commit SHA with a readable version comment. The release job and
the Pages `deploy` job run no npm code in the job that can mint the OIDC token.

The Pages workflow reads the published releases and their `SHA256SUMS` assets with `gh` and the
workflow token. It reads no other external data. The browser code of the site reads only
`versions.json` and `ids/main.json` of its own deployment.
