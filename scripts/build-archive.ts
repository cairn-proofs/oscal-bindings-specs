// Copyright 2026 Always August, LLC
// SPDX-License-Identifier: Apache-2.0
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
//     http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.

/**
 * Builds the spec artifact: a .tar.gz of the contract at a git ref, plus SHA256SUMS. The archive holds the main specs of
 * the capabilities that a binding implements (STO-066), the requirement index, the traceability record JSON Schema, the
 * vendored schemas and metaschema, the manifest, the corpus, the shared rule documents, VERSION, LICENSE, and NOTICE, under one
 * directory named for the artifact version.
 *
 *   npm run archive              build from HEAD into dist/
 *   npm run archive -- <ref>     build from <ref>, for example a release tag, with the CONTENTS of that ref
 *   npm run archive:self-test    run the scenarios of the contents on HEAD
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import { LEDGER, LINK, proseLines, withoutCode } from "@cairn-proofs/spec-ids";
import { parseStoreLedger } from "./spec-ids.js";

/**
 * The paths the artifact holds. Tooling, the changes, and CI config stay out. scripts/verify-release.sh reads this
 * list as text at each release tag: keep it a literal array of double-quoted strings that ends with `];`.
 */
export const CONTENTS = [
  "LICENSE",
  "NOTICE",
  "VERSION",
  "corpus",
  "docs",
  "evaluator",
  "manifest",
  "metaschema",
  "openspec/requirements.json",
  "openspec/spec-ids.yaml",
  "openspec/specs/backmatter-builders",
  "openspec/specs/binding-surface",
  "openspec/specs/command-line-validator",
  "openspec/specs/constraint-validation",
  "openspec/specs/document-facade",
  "openspec/specs/document-parsing",
  "openspec/specs/element-validation",
  "openspec/specs/error-model",
  "openspec/specs/generated-models",
  "openspec/specs/reference-resolution",
  "openspec/specs/profile-resolution",
  "openspec/specs/schema-versioning",
  "openspec/specs/serialization",
  "openspec/specs/yaml-documents",
  "openspec/traceability.schema.json",
  "schemas",
  "templates",
];

const SPEC_FILE = /^openspec\/specs\/(?:([^/]+)\/)?[^/]+/;

/**
 * A failure for each difference between the spec files of the archive and the capabilities that the ledger text gives
 * `implemented-by` `binding` (STO-066). `paths` are the files of the archive, as `archivePaths` lists them, so each
 * spelling of a CONTENTS entry gives the same result. The archive holds the spec of each such capability, and no other
 * file under openspec/specs/.
 */
export function checkSpecContents(paths: string[], ledgerText: string | undefined): string[] {
  const failures: string[] = [];
  const ledger = parseStoreLedger(ledgerText, failures);
  if (!ledger) return failures;
  const wanted = new Set([...ledger.prefixes.values()].filter((p) => p.implementedBy === "binding").map((p) => p.capability));
  const listed = new Set<string>();
  const other = new Set<string>();
  for (const file of paths) {
    const m = SPEC_FILE.exec(file);
    if (!m) continue;
    if (m[1] !== undefined && wanted.has(m[1])) listed.add(m[1]);
    else other.add(m[1] === undefined ? file : `openspec/specs/${m[1]}/`);
  }
  for (const entry of [...other].sort()) {
    failures.push(`[contents] the archive holds ${entry}, which is not the spec of a capability that a binding implements. Fix CONTENTS.`);
  }
  for (const capability of [...wanted].sort()) {
    if (!listed.has(capability)) {
      failures.push(`[contents] the archive has no openspec/specs/${capability}/ for the capability ${capability}, which a binding implements. Fix CONTENTS.`);
    }
  }
  return failures;
}

/**
 * The quoted strings of `export const CONTENTS = [...]` in the text of a build-archive.ts, as scripts/verify-release.sh
 * reads them. The text is read, not run, so a ref of an older release gives the list of that release.
 */
export function contentsOf(text: string): string[] {
  const block = /^export const CONTENTS = \[[\s\S]*?\];/m.exec(text)?.[0] ?? "";
  return [...block.matchAll(/"([^"]*)"/g)].map((m) => m[1]);
}

/**
 * The failures of the spec paths of a ref (STO-066). A ledger without `implemented-by` is from a release before STO-066,
 * which shipped every spec, so the check does not apply to it.
 */
export function refSpecFailures(paths: string[], ledgerText: string): string[] {
  return /^\s+implemented-by:/m.test(ledgerText) ? checkSpecContents(paths, ledgerText) : [];
}

const git = (...args: string[]) => execFileSync("git", args, { encoding: "utf8" });

/** The paths of the archive that `git archive` builds from `ref` for `contents`, as the archive lists them without the prefix. */
export function archivePaths(ref: string, contents: string[]): string[] {
  const tar = execFileSync("git", ["archive", "--format=tar", "--prefix=x/", ref, "--", ...contents], { maxBuffer: 1 << 30 });
  const listing = execFileSync("tar", ["-tf", "-"], { input: tar, encoding: "utf8", maxBuffer: 1 << 28 });
  return listing.split("\n").filter((l) => l.length > 0 && !l.endsWith("/")).map((l) => l.slice("x/".length));
}

/** A link reference definition: at most three spaces of indentation, then `[label]:` and a target in optional angle brackets. */
const REFERENCE_DEFINITION = /^ {0,3}\[[^\]]+\]:\s*<?([^\s>]+)>?(?:\s|$)/;

/**
 * The relative links of the Markdown file `file` whose target the archive does not hold (STO-104). `text` is the file
 * content, and `paths` the file paths of the archive relative to its root. Inline links and link reference definitions
 * outside fenced code are read, and code spans are ignored. A target with a URI scheme, an absolute path, or only a
 * fragment is skipped, because the archive check does not resolve it. A relative target resolves against the directory
 * of `file` after its fragment is cut. Each failure names the file, the line, the target and the missing path.
 */
export function unresolvedLinks(file: string, text: string, paths: string[]): string[] {
  const held = new Set(paths);
  const failures: string[] = [];
  const directory = path.posix.dirname(file);
  const check = (line: number, target: string) => {
    const filePart = target.split("#")[0];
    if (filePart === "" || /^[a-z][a-z0-9+.-]*:/.test(filePart) || filePart.startsWith("/")) return;
    const resolved = path.posix.normalize(path.posix.join(directory, filePart));
    if (!held.has(resolved)) {
      failures.push(`[contents] ${file}:${line}: the link ${target} names ${resolved}, which the archive does not hold.`);
    }
  };
  for (const [line, lineText] of proseLines(text)) {
    const prose = withoutCode(lineText);
    for (const match of prose.matchAll(LINK)) check(line, match[1]);
    const reference = REFERENCE_DEFINITION.exec(prose);
    if (reference !== null) check(line, reference[1]);
  }
  return failures;
}

function build(ref: string): void {
  const contents = contentsOf(git("show", `${ref}:scripts/build-archive.ts`));
  if (contents.length === 0) {
    console.error(`[contents] scripts/build-archive.ts at ${ref} holds no CONTENTS.`);
    process.exit(1);
  }
  const mismatch = refSpecFailures(archivePaths(ref, contents), git("show", `${ref}:${LEDGER}`));
  if (mismatch.length) {
    for (const failure of mismatch) console.error(failure);
    process.exit(1);
  }
  const version = git("show", `${ref}:VERSION`).trim();
  const name = `oscal-bindings-specs-${version}`;
  fs.mkdirSync("dist", { recursive: true });
  const archive = `dist/${name}.tar.gz`;
  // git archive sets each file time to the commit time, so the same ref and git version give the same bytes.
  git("archive", "--format=tar.gz", `--prefix=${name}/`, "-o", archive, ref, "--", ...contents);
  const digest = createHash("sha256").update(fs.readFileSync(archive)).digest("hex");
  fs.writeFileSync("dist/SHA256SUMS", `${digest}  ${name}.tar.gz\n`);
  console.log(`${digest}  ${archive}`);
}

function selfTest(): number {
  const cases: Array<[string, () => boolean | string]> = [];
  const test = (name: string, fn: () => boolean | string) => cases.push([name, fn]);
  const releases = fs.readdirSync("metaschema", { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
  const inArchive = archivePaths("HEAD", CONTENTS);
  test("STO-006.02: the archive holds each file of metaschema/<release>/, with each module, the datatypes file and SHA256SUMS", () => {
    if (releases.length === 0) return "the contract store holds no metaschema release";
    for (const release of releases) {
      const dir = `metaschema/${release}`;
      const listed = fs
        .readFileSync(`${dir}/SHA256SUMS`, "utf8")
        .split("\n")
        .filter((l) => l.length > 0)
        .map((l) => l.replace(/^[0-9a-f]+ [ *]/, ""));
      const modules = listed.filter((f) => /^oscal_.*_metaschema_RESOLVED\.xml$/.test(f));
      if (modules.length === 0 || !listed.includes("metaschema-datatypes.xsd")) return `${dir}/SHA256SUMS lists no module or no datatypes file`;
      for (const file of [...listed, "SHA256SUMS"]) if (!inArchive.includes(`${dir}/${file}`)) return `the archive lacks ${dir}/${file}`;
    }
    return true;
  });
  test("STO-006.02: the archive of a list without metaschema holds no metaschema file", () =>
    archivePaths("HEAD", CONTENTS.filter((c) => c !== "metaschema")).every((p) => !p.startsWith("metaschema/")) && inArchive.some((p) => p.startsWith("metaschema/")));
  test("STO-072.01 the spec artifact holds one evaluator directory for each language", () => {
    const languages = ["javascript", "python", "go"];
    const lacking = languages.filter((language) => !inArchive.some((p) => p.startsWith(`evaluator/${language}/`)));
    return lacking.length === 0 || `the archive lacks evaluator/${lacking.join(", evaluator/")}. Commit the evaluator before the self-test, because it reads HEAD.`;
  });
  test("STO-053.04 the spec artifact holds the requirement index", () => inArchive.includes("openspec/requirements.json"));
  test("STO-054.03 the spec artifact holds the traceability JSON Schema", () => inArchive.includes("openspec/traceability.schema.json"));
  const tracked = (file: string) => git("ls-files", file).trim() === file;
  test("extra: STO-104: relative links that the archive holds pass, and non-file targets are skipped", () => {
    const paths = ["docs/oscal-departures.json", "docs/oscal-departures.md", "docs/guide.md"];
    const text = [
      "[json](oscal-departures.json)",
      "[md](./oscal-departures.md#intro)",
      "[guide](../docs/guide.md)",
      "[absolute](/docs/guide.md)",
      "[fragment](#d-001)",
      "[web](https://example.com/a)",
      "   [guide]: <guide.md> \"Guide\"",
    ].join("\n");
    const failures = unresolvedLinks("docs/oscal-departures.md", text, paths);
    return failures.length === 0 || JSON.stringify(failures);
  });
  test("extra: STO-104: a link failure names the line, target and resolved path", () => {
    const text = ["# Heading", "", "[ledger](../openspec/oscal-departures.yaml)", "[missing](missing.md#x)"].join("\n");
    const failures = unresolvedLinks("docs/oscal-departures.md", text, ["docs/oscal-departures.md"]);
    const expected = [
      "[contents] docs/oscal-departures.md:3: the link ../openspec/oscal-departures.yaml names openspec/oscal-departures.yaml, which the archive does not hold.",
      "[contents] docs/oscal-departures.md:4: the link missing.md#x names docs/missing.md, which the archive does not hold.",
    ];
    return JSON.stringify(failures) === JSON.stringify(expected) || JSON.stringify(failures);
  });
  test("extra: STO-104: links in fenced code and code spans are ignored", () => {
    const text = [
      "```md",
      "[missing](../openspec/no.md)",
      "```",
      "Use `[missing](../openspec/no.md)` here.",
      "~~~",
      "[also missing](../missing.md)",
      "~~~",
    ].join("\n");
    const failures = unresolvedLinks("docs/oscal-departures.md", text, []);
    return failures.length === 0 || JSON.stringify(failures);
  });

  test("STO-104.03 the spec artifact holds each file of docs/ and the target of each relative link of the Markdown report", () => {
    const report = ["docs/oscal-departures.json", "docs/oscal-departures.md"];
    const untracked = report.filter((f) => !tracked(f));
    if (untracked.length) return `${untracked.join(", ")} is not committed. Commit the report before the self-test, because it reads HEAD.`;
    const docs = git("ls-files", "docs").split("\n").filter((f) => f.length > 0);
    const lacking = docs.filter((f) => !inArchive.includes(f));
    const links = unresolvedLinks("docs/oscal-departures.md", git("show", "HEAD:docs/oscal-departures.md"), inArchive);
    return (lacking.length === 0 && links.length === 0) || `the archive lacks ${lacking.join(", ")}; ${links.join(" ")}`;
  });
  test("STO-104.05 a link of the Markdown report to a file that the archive does not hold fails and names the link", () => {
    const text = [
      "[ledger](../openspec/oscal-departures.yaml)",
      "[error](../openspec/specs/error-model/spec.md#x)",
      "[entry](#d-001)",
      "[example](https://example.com/a)",
    ].join("\n");
    const failures = unresolvedLinks("docs/oscal-departures.md", text, inArchive);
    return (failures.length === 1 && failures[0].includes("../openspec/oscal-departures.yaml")) || JSON.stringify(failures);
  });
  test("STO-104.06 a reference definition of the Markdown report to a file that the archive does not hold fails and names the link", () => {
    const failures = unresolvedLinks("docs/oscal-departures.md", "[ledger]: ../openspec/oscal-departures.yaml", inArchive);
    return (failures.length === 1 && failures[0].includes("../openspec/oscal-departures.yaml")) || JSON.stringify(failures);
  });
  test("STO-128.03 the spec artifact holds the JSON Schema of the departure report", () => {
    if (!tracked("docs/oscal-departures.schema.json")) {
      return "docs/oscal-departures.schema.json is not committed. Commit the report before the self-test, because it reads HEAD.";
    }
    return inArchive.includes("docs/oscal-departures.schema.json");
  });
  test("STO-100.03 the spec artifact holds no classification, and the requirement index holds none", () => {
    if (!tracked("openspec/oscal-classification.yaml")) return "openspec/oscal-classification.yaml is not committed. Commit it before the self-test, because it reads HEAD.";
    // The member names, not the text: a requirement title can hold the word.
    const index = JSON.parse(fs.readFileSync("openspec/requirements.json", "utf8")) as { requirements: object[] };
    const members = [index, ...index.requirements].flatMap((o) => Object.keys(o));
    return (!inArchive.includes("openspec/oscal-classification.yaml") && !members.some((m) => /classif/i.test(m))) || "the archive or the index holds the classification";
  });
  test("STO-062.01 the spec artifact holds the sticker file", () => inArchive.includes("docs/sticker.md"));
  test("STO-062.02 the sticker file holds one badge that reads the record", () => {
    const sticker = fs.readFileSync("docs/sticker.md", "utf8");
    const badges = sticker.match(/https:\/\/img\.shields\.io\//g) ?? [];
    return (
      (badges.length === 1 && sticker.includes("https://img.shields.io/badge/dynamic/json?") && sticker.includes("query=%24.badge") && !sticker.includes("spec-pin.json")) ||
      `${badges.length} badges`
    );
  });
  test("STO-062.03 the badge links to the conformance report", () => {
    const line = fs.readFileSync("docs/sticker.md", "utf8").split("\n").find((l) => l.includes("https://img.shields.io/")) ?? "";
    return (
      (line.endsWith("](https://github.com/<owner>/<repo>/blob/<branch>/docs/conformance.md)") && !line.includes("](https://github.com/cairn-proofs/oscal-bindings-specs)")) ||
      line
    );
  });
  const ledgerText = fs.readFileSync(LEDGER, "utf8");
  const bindingSpecs = [...ledgerText.matchAll(/capability: (\S+)\n\s+next: \d+\n\s+implemented-by: binding/g)].map((m) => m[1]);
  test("STO-066.01 the spec artifact holds the spec of each binding capability", () =>
    (bindingSpecs.length > 0 && bindingSpecs.every((c) => inArchive.includes(`openspec/specs/${c}/spec.md`)) && inArchive.includes("openspec/specs/document-parsing/spec.md")) ||
    `the archive lacks a spec of ${bindingSpecs.join(", ")}`);
  test("STO-066.02 the spec artifact holds no spec of a contract store capability", () =>
    !inArchive.some((p) => p.startsWith("openspec/specs/contract-store/")) && checkSpecContents(inArchive, ledgerText).length === 0);
  test("STO-066.03 the build fails when the list lacks the spec of a new binding capability", () => {
    const withNew = `${ledgerText.replace("\nretired:", "\n  NEW:\n    capability: new-capability\n    next: 1\n    implemented-by: binding\n\nretired:")}`;
    const out = checkSpecContents(inArchive, withNew);
    return (out.length === 1 && out[0].includes("new-capability")) || out.join("; ");
  });
  test("STO-066: the build fails for each spelling of a CONTENTS entry that ships the contract store spec", () => {
    const spellings = ["openspec/specs/contract-store", "openspec/specs", "openspec/specs/", "openspec", "./openspec/specs/contract-store", "openspec/specs/contract-store/spec.md"];
    const passed = spellings.filter((extra) => !checkSpecContents(archivePaths("HEAD", [...CONTENTS, extra]), ledgerText).some((f) => f.includes("openspec/specs/contract-store/")));
    return passed.length === 0 || `no failure for ${passed.join(", ")}`;
  });
  test("the build reads CONTENTS as text, as verify-release.sh does", () => {
    const read = contentsOf(fs.readFileSync("scripts/build-archive.ts", "utf8"));
    return JSON.stringify(read) === JSON.stringify(CONTENTS) || JSON.stringify(read);
  });
  test("the build of a ref before STO-066 skips the spec path check, and the build of a later ref runs it", () => {
    const older = "prefixes:\n  PRS:\n    capability: document-parsing\n    next: 2\nretired: []\n";
    const all = archivePaths("HEAD", ["openspec/specs"]);
    return (refSpecFailures(all, older).length === 0 && refSpecFailures(all, ledgerText).length > 0) || "the gate is wrong";
  });
  test("STO-055.01 the archive holds each file of templates/binding/", () => {
    const files = git("ls-files", "templates/binding").split("\n").filter((f) => f.length > 0);
    const lacking = files.filter((f) => !inArchive.includes(f));
    return (files.length > 0 && lacking.length === 0) || `the archive lacks ${lacking.join(", ") || "templates/binding/"}. Commit the templates before the self-test, because it reads HEAD.`;
  });
  test("the archive holds VERSION, LICENSE, NOTICE, the specs, the schemas, the manifest and the corpus", () => {
    const rootFiles = ["VERSION", "LICENSE", "NOTICE"];
    const untracked = rootFiles.filter((f) => !tracked(f));
    if (untracked.length) return `${untracked.join(", ")} is not committed. Commit it before the self-test, because it reads HEAD.`;
    const lacking = rootFiles.filter((f) => !inArchive.includes(f));
    if (lacking.length) return `the archive lacks ${lacking.join(", ")} at its root`;
    return ["openspec/specs/", "schemas/", "manifest/", "corpus/"].every((d) => inArchive.some((p) => p.startsWith(d))) || "the archive lacks a specs, schemas, manifest or corpus directory";
  });
  let failed = 0;
  for (const [name, fn] of cases) {
    let out: boolean | string;
    try {
      out = fn();
    } catch (error) {
      out = `threw ${(error as Error).message}`;
    }
    const ok = out === true;
    if (!ok) failed++;
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || out === false ? "" : `\n      ${out}`}`);
  }
  console.log(`\n${cases.length - failed}/${cases.length} passed`);
  return failed ? 1 : 0;
}

if (process.argv[1] !== undefined && path.basename(process.argv[1]) === "build-archive.ts") {
  if (process.argv[2] === "--self-test") process.exit(selfTest());
  build(process.argv[2] ?? "HEAD");
}
