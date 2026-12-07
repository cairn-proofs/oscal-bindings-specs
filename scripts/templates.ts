/**
 * Generates and checks the generated files of the binding templates in templates/binding/ (openspec/specs/
 * binding-surface, STO-055 and STO-058):
 *
 * 1. `bin/check-binding.mjs`: the bundle of scripts/binding-check.ts, with its packages inside it.
 * 2. `openspec/config.yaml`: the contract store openspec/config.yaml, with the edits of EDITS and the entries of ADDED_RULES
 *    and REFERENCE.
 * 3. `README.md`: the install steps, and the packages of the bundle with their licenses, from the esbuild metafile.
 *
 * The other files of templates/binding/ are hand-written. The check also fails when the agent guide `AGENTS.md` cites
 * a contract store identifier that is neither live nor retired (STO-055.05).
 *
 *   npm run templates:write       regenerate the generated files
 *   npm run templates:check       generate in memory and compare with the committed files
 *   npm run templates:self-test   run the scenarios of the generator, the bundle and the hook
 */
import { execFileSync, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { build } from "esbuild";
import YAML, { isScalar, visit } from "yaml";

import { type StoreSpecs, storeSpecs } from "./check-spec-ids.js";
import { canonical, CITATION, isRetired, LEDGER, render } from "./spec-ids.js";
import { proseLines, readRepository, withoutCode } from "./spec-markdown.js";

export const DIR = "templates/binding";
export const BUNDLE = `${DIR}/bin/check-binding.mjs`;
export const CONFIG = `${DIR}/openspec/config.yaml`;
export const README = `${DIR}/README.md`;
export const HOOK = `${DIR}/hooks/pre-commit`;
export const GUIDE = `${DIR}/AGENTS.md`;
const STORE_CONFIG = "openspec/config.yaml";
const ENTRY = "scripts/binding-check.ts";

/** The contract-store-specific texts of the contract store config, and their replacements for a binding. */
export const EDITS: Array<{ find: string; replace: string }> = [
  {
    find: "`npm run spec-ids` checks the identifier rules on the main specs.",
    replace: "The binding checker checks the identifier rules on the main specs.",
  },
  {
    find: "`npm run spec-ids` checks the citations on the main specs.",
    replace: "The binding checker checks the citations on the main specs.",
  },
  { find: "Then run `npm run spec-ids`.", replace: "Then run the binding checker." },
  { find: ", as CONTRIBUTING.md describes", replace: "" },
];

/**
 * The entries of the contract store config that the contract store marks as its own (STO-058). Each text identifies one
 * entry of rules.specs or of the archive guidance. The template config does not hold a marked entry.
 */
export const OWN_ENTRIES = ["A new capability sets `implemented-by`"];

/** The rules.specs entries that only a binding has: the prefix rule (SRF-010), the citation rule (STO-056), and the contract rule. */
export const ADDED_RULES = [
  "A prefix in `openspec/spec-ids.yaml` is never a prefix in the ledger `openspec/spec-ids.yaml` of the pinned spec " +
    "artifact of the contract store (SRF-010). The binding checker fails for such a prefix.",
  "A spec can cite a requirement or a scenario that a binding implements, such as `[PRS-001]` or `[PRS-001.01]`. The " +
    "citation resolves in the pinned spec artifact of the contract store. The binding checker fails for a citation with a " +
    "contract store prefix that names no live or retired identifier of a capability that a binding implements.",
  "Specs MUST NOT change behavior defined by the contract in the upstream store `oscal-bindings-specs`.",
];

/** The OpenSpec reference to the contract store, as README.md of the contract store shows it. */
export const REFERENCE = { id: "oscal-bindings-specs", remote: "https://github.com/cairn-proofs/oscal-bindings-specs.git" };

const CONFIG_HEADER = `# Generated from openspec/config.yaml of the OSCAL bindings contract store (oscal-bindings-specs).
# Copy it into openspec/config.yaml of a binding from the spec artifact that the binding pins. On each pin move,
# copy it again and add the entries of the binding again. The binding checker of the same spec artifact enforces the
# identifier rules.
`;

/** The template config for the contract store config text `storeConfig`, or failures. */
export function generateConfig(storeConfig: string): { output?: string; failures: string[] } {
  const failures: string[] = [];
  const doc = YAML.parseDocument(storeConfig);
  const used = new Set<string>();
  visit(doc, {
    Scalar(_key, node) {
      if (typeof node.value !== "string") return;
      let value = node.value;
      for (const edit of EDITS) {
        if (value.includes(edit.find)) {
          value = value.split(edit.find).join(edit.replace);
          used.add(edit.find);
        }
      }
      node.value = value;
    },
  });
  for (const edit of EDITS) {
    if (!used.has(edit.find)) failures.push(`[template-edit] ${STORE_CONFIG} has no text "${edit.find}". Review EDITS in scripts/templates.ts.`);
  }
  // An entry that the contract store marks as its own stays out of the template (STO-058).
  const marked = new Set<string>();
  for (const path of [["rules", "specs"], ["operations", "archive", "guidance"]]) {
    const seq = doc.getIn(path, true);
    if (!YAML.isSeq(seq)) continue;
    seq.items = seq.items.filter((item) => {
      const mark = isScalar(item) && typeof item.value === "string" ? OWN_ENTRIES.find((m) => (item.value as string).includes(m)) : undefined;
      if (mark !== undefined) marked.add(mark);
      return mark === undefined;
    });
  }
  for (const mark of OWN_ENTRIES) {
    if (!marked.has(mark)) failures.push(`[template-edit] ${STORE_CONFIG} has no entry with the text "${mark}". Review OWN_ENTRIES in scripts/templates.ts.`);
  }
  const specs = doc.getIn(["rules", "specs"], true);
  if (!YAML.isSeq(specs)) {
    failures.push(`[template-edit] ${STORE_CONFIG} has no rules.specs list.`);
    return { failures };
  }
  for (const rule of ADDED_RULES) {
    const node = doc.createNode(rule);
    if (isScalar(node)) node.type = "BLOCK_FOLDED";
    specs.items.push(node);
  }
  const references = doc.createNode([REFERENCE], { flow: false });
  doc.contents && YAML.isMap(doc.contents) && doc.contents.items.splice(1, 0, doc.createPair("references", references));
  if (failures.length) return { failures };
  return { output: CONFIG_HEADER + doc.toString({ lineWidth: 116 }), failures };
}

interface Package {
  name: string;
  version: string;
  license: string;
}

/** The bundle text of the binding checker, and the packages in it. */
export async function generateBundle(root: string): Promise<{ output: string; packages: Package[] }> {
  const result = await build({
    absWorkingDir: root,
    entryPoints: [ENTRY],
    bundle: true,
    platform: "node",
    format: "esm",
    target: "node22",
    legalComments: "inline",
    // The node build of yaml is CommonJS and calls require(), which an ES module does not have.
    banner: { js: 'import { createRequire } from "node:module";\nconst require = createRequire(import.meta.url);' },
    metafile: true,
    write: false,
    logLevel: "silent",
  });
  const names = new Set<string>();
  for (const input of Object.keys(result.metafile!.inputs)) {
    const m = /(?:^|\/)node_modules\/((?:@[^/]+\/)?[^/]+)\//.exec(input);
    if (m) names.add(m[1]);
  }
  const packages = [...names].sort().map((name) => {
    const pkg = JSON.parse(fs.readFileSync(path.join(root, "node_modules", name, "package.json"), "utf8"));
    return { name, version: pkg.version as string, license: pkg.license as string };
  });
  return { output: result.outputFiles![0].text, packages };
}

/** The template README, with the packages of the bundle. */
export function generateReadme(packages: Package[]): string {
  const list = packages.map((p, i) => `${i + 1}. \`${p.name}\` ${p.version}: ${p.license}`).join("\n");
  return `# Binding templates

<!-- Generated by scripts/templates.ts of the contract store. Do not edit. -->

These files let a binding check its OpenSpec specs and its traceability record before each commit. They come from the
spec artifact of the OSCAL bindings contract store that the binding pins.

## Files

1. \`openspec/config.yaml\`: the OpenSpec config of a binding. The contract store generates it from its own config.
2. \`openspec/spec-ids.yaml\`: an empty identifier ledger.
3. \`openspec/traceability.json\`: a traceability record of format 2 with no operation and no status.
4. \`bin/check-binding.mjs\`: the binding checker. It runs with Node.js 22 or later and git, and needs no installed
   package.
5. \`hooks/pre-commit\`: a POSIX shell git hook. It reads the pin from the staged record, verifies the pinned archive
   by its sha256, extracts it, and runs the checker of the archive and \`openspec validate --all --strict\` on the staged
   files.
6. \`AGENTS.md\`: the agent guide of a binding. It states how the binding relates to the contract store, and where each kind
   of change goes.
7. \`bin/install.sh\`: installs these files in a binding repository.

## Install

Keep the pinned spec artifact, the \`.tar.gz\` file, at a path in the binding repository. Extract
\`templates/binding/bin/install.sh\` from it. At the first install, run the script in the root directory of the binding:

\`\`\`sh
sh install.sh --archive <spec artifact .tar.gz> --sha256 <hex> [--record <path>] [--hooks-dir <dir>]
\`\`\`

1. It verifies the archive by its sha256. On another hash, it fails and changes no file.
2. It writes the record with \`pin\`: the archive path and the sha256. The record is committed, so the archive is in
   the repository, for example in \`vendor/\`, and the record holds its path relative to the root. The default record
   is \`openspec/traceability.json\`. When the record exists, the script keeps it, and takes no \`--archive\` and no
   \`--sha256\`. A record of format 1 has no pin: the script takes \`--archive\` and \`--sha256\` for it, and moves
   it to format 2 with the same operations.
3. It writes \`openspec/config.yaml\`, and \`<hooks-dir>/pre-commit\` with the record path. The default hooks
   directory is \`.githooks\`.
4. It writes \`openspec/spec-ids.yaml\` only when it does not exist.
5. It writes \`AGENTS.md\` from the template, and keeps its section "Binding notes". The text of an \`AGENTS.md\`
   without that section goes into the section.
6. It sets \`core.hooksPath\` to the hooks directory when \`core.hooksPath\` is not set.
7. It runs the binding checker of the archive with \`--write\`, so that \`badge\` holds \`VERSION\` of the archive.

After the first install, add the prefixes of the binding to the ledger. A prefix of the contract store is not allowed
(SRF-010). Give each requirement in the requirement index of the archive a status in the record. Add the facts of the
binding to the section "Binding notes" of \`AGENTS.md\`. A status changes the implemented share of \`badge\`, so run
the install script again, with no \`--archive\` and no \`--sha256\`, before you commit. On each pin move, add the
entries of the binding to \`openspec/config.yaml\` again.

## Move the pin

The pin is in \`pin\` of the record, and in no other file. The workflow \`pin-move-check.yml\` compares
\`pin.sha256\` with the hashes that each release publishes. To move the pin:

1. Replace \`archive\` and \`sha256\` in \`pin\` with the values of the new spec artifact. The badge takes the
   version from \`VERSION\` of that archive, so the record holds no version.
2. Extract \`templates/binding/bin/install.sh\` from the new archive, and run it in the root directory of the binding
   with no \`--archive\` and no \`--sha256\`. Give it the same \`--record\` and \`--hooks-dir\` as the first install.
   The script does not store them. The checker names each new requirement that has no status.
3. Give a status to each new requirement in the record, and run the install script again, so that \`badge\` counts
   the new statuses.

A binding with a record of format 1 has no \`pin\`. Run the install script of the new archive once with \`--archive\`
and \`--sha256\`. It moves the record to format 2 and keeps its operations. Then follow step 3. If the binding
passes \`pinned-version\` to \`pin-move-check.yml\`, remove it: the workflow then reads \`pin.sha256\`.

## Plan against a release

The \`references\` entry in \`openspec/config.yaml\` cannot name a version. OpenSpec reads the specs of the contract
store from the working tree of the clone that is registered on the machine. So clone the contract store, check out the
tag that you plan against, and register the clone:

\`\`\`sh
git clone https://github.com/cairn-proofs/oscal-bindings-specs.git <clone>
git -C <clone> checkout v<version>
openspec store register <clone>
\`\`\`

Usually the tag is the pinned release: \`v\` followed by \`VERSION\` of the pinned archive. The install script prints
it. To plan a pin move, check out the tag of the next release. After a pin move, check out the new tag.

## Run the checker

\`\`\`sh
node <extracted archive>/templates/binding/bin/check-binding.mjs --contract-store <extracted archive> [--record <path>] [--write [--results <file>]]
\`\`\`

Run it in the root directory of the binding. \`<extracted archive>\` is the top directory of the extracted spec
artifact. The default record is \`openspec/traceability.json\`. \`SPEC_IDS_BASE\` sets the git ref whose scenario
identifiers must not vanish. The default is \`HEAD\`. Each failure starts with the name of its rule. The exit code is 1
on a failure, 2 on a usage error, and 0 otherwise.

1. The checker fails when \`badge\` differs from the text that the other members of the record give.
2. The option \`--write\` rewrites \`badge\`. It changes no other member.
3. The options \`--write --results <file>\` also rewrite \`corpus\`. The file is a JSON object with the arrays \`failed\` and
   \`expected\` of case identifiers of the corpus of the archive. Any runner can write it. \`cases\` is the number of
   cases of that corpus.
4. When the record has the member \`evaluator\`, the checker compares the directory that \`path\` names with
   \`evaluator/<language>/\` of the archive. It fails in these cases: the directory is outside the repository, the
   directory does not exist, a file differs, a file is missing, or a file is not in the archive.

## Use the evaluator

The archive holds a verified evaluator for the \`allowed-values\`, \`has-cardinality\`, \`is-unique\`, \`index\`, \`index-has-key\`, \`expect\` and \`matches\` constraints in
\`evaluator/javascript/\`, \`evaluator/python/\` and \`evaluator/go/\`. A binding can use one of them. For the \`matches\` constraints, the evaluator
checks the entries with a supported pattern only. \`docs/evaluator.md\` of the archive names the other \`matches\` entries, and a binding checks
them with its own code. \`docs/evaluator.md\` also gives the API, with its six entry points, and the path for each language. To use it:

1. Copy the directory of one language from the archive, with no change, to a path in the binding repository.
2. Add the member \`evaluator\` to the record. \`language\` is \`javascript\`, \`python\` or \`go\`. \`path\` is the
   path of the copy, relative to the root of the repository.
3. On each pin move, copy the directory again. The checker fails when a file of the copy differs from the archive.

## Packages in the bundle

The bundle holds these packages. It keeps their license comments.

${list}
`;
}

/**
 * A failure for each citation of the agent guide with a contract store prefix that names no live or retired identifier of
 * a capability that a binding implements (STO-056).
 */
export function checkGuideCitations(text: string, store: StoreSpecs): string[] {
  const failures: string[] = [];
  for (const [lineNo, line] of proseLines(text)) {
    for (const [, cited] of withoutCode(line).matchAll(CITATION)) {
      const key = canonical(cited)!;
      const entry = store.ledger.prefixes.get(key.split("-")[0]);
      if (!entry) continue;
      if (entry.implementedBy !== "binding") {
        failures.push(`[guide-citation] ${GUIDE}:${lineNo}: citation [${render(key)}] names a requirement that the contract store implements.`);
      } else if (!store.live.has(key) && !isRetired(store.ledger, key)) {
        failures.push(`[guide-citation] ${GUIDE}:${lineNo}: citation [${render(key)}] is neither live nor retired.`);
      }
    }
  }
  return failures;
}

/** Each generated file and its text, or failures. */
async function generate(root: string, storeConfig: string): Promise<{ files: Map<string, string>; failures: string[] }> {
  const config = generateConfig(storeConfig);
  const bundle = await generateBundle(root);
  const files = new Map<string, string>([
    [BUNDLE, bundle.output],
    [README, generateReadme(bundle.packages)],
  ]);
  if (config.output !== undefined) files.set(CONFIG, config.output);
  return { files, failures: config.failures };
}

/** A failure for each generated file that differs from `committed`. */
export function compare(generated: Map<string, string>, committed: (file: string) => string | undefined): string[] {
  const failures: string[] = [];
  for (const [file, text] of generated) {
    if (committed(file) !== text) failures.push(`[templates] ${file} differs from the generator output. Run npm run templates:write.`);
  }
  return failures;
}

const readCommitted = (root: string) => (file: string) => {
  const full = path.join(root, file);
  return fs.existsSync(full) ? fs.readFileSync(full, "utf8") : undefined;
};

async function main(mode: "write" | "check"): Promise<number> {
  const root = process.cwd();
  const { files, failures } = await generate(root, fs.readFileSync(path.join(root, STORE_CONFIG), "utf8"));
  if (mode === "write" && failures.length === 0) {
    for (const [file, text] of files) {
      fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
      fs.writeFileSync(path.join(root, file), text);
      console.log(`wrote ${file}`);
    }
    return 0;
  }
  failures.push(...compare(files, readCommitted(root)));
  const store = storeSpecs(readRepository(root, [LEDGER]), failures);
  if (store) failures.push(...checkGuideCitations(readCommitted(root)(GUIDE) ?? "", store));
  for (const failure of failures) console.error(failure);
  console.log(failures.length ? `\n${failures.length} template failure(s)` : "templates: ok");
  return failures.length ? 1 : 0;
}

async function selfTest(): Promise<number> {
  const root = process.cwd();
  const storeConfig = fs.readFileSync(path.join(root, STORE_CONFIG), "utf8");
  const committed = readCommitted(root);
  let failed = 0;
  const test = async (name: string, fn: () => boolean | string | Promise<boolean | string>) => {
    let out: boolean | string;
    try {
      out = await fn();
    } catch (error) {
      out = `threw ${(error as Error).message}`;
    }
    const ok = out === true;
    if (!ok) failed++;
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || out === false ? "" : `\n      ${out}`}`);
  };
  const { files } = await generate(root, storeConfig);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "templates-"));
  try {
    console.log("## generated files");
    await test("the committed generated files match the generator output", () => {
      const out = compare(files, committed);
      return out.length === 0 || out.join("; ");
    });
    await test("STO-055.02 a changed bundle fails the check", () => {
      const out = compare(files, (file) => (file === BUNDLE ? `${committed(file)}\n// changed\n` : committed(file)));
      return out.length === 1 && out[0].includes(BUNDLE);
    });
    await test("the package list of the template README matches the esbuild metafile", async () => {
      const { packages } = await generateBundle(root);
      const readme = files.get(README)!;
      const listed = [...readme.matchAll(/^\d+\. `([^`]+)` /gm)].map((m) => m[1]);
      return (
        JSON.stringify(listed) === JSON.stringify(packages.map((p) => p.name)) &&
        packages.every((p) => p.license && readme.includes(`\`${p.name}\` ${p.version}: ${p.license}`)) ||
        `listed ${listed.join(", ")}`
      );
    });

    console.log("\n## agent guide");
    const store = storeSpecs(readRepository(root, [LEDGER]), [])!;
    await test("STO-055.05 a guide that cites an unknown contract store identifier fails and names it", () => {
      const out = checkGuideCitations("Follow [PRS-999] and `[PRS-998]`.\n", store);
      return (out.length === 1 && out[0].startsWith("[guide-citation]") && out[0].includes("[PRS-999]")) || out.join("; ");
    });
    await test("the committed agent guide cites only live or retired contract store identifiers", () => {
      const out = checkGuideCitations(committed(GUIDE) ?? "", store);
      return (committed(GUIDE) !== undefined && out.length === 0) || out.join("; ") || "the guide is missing";
    });

    console.log("\n## template config");
    await test("STO-058.01 a changed store rule fails the check until the template follows", () => {
      const changed = storeConfig.replace("Never reuse an identifier.", "Never reuse an identifier, ever.");
      if (changed === storeConfig) return "the contract store config has no text to change";
      const config = generateConfig(changed);
      const out = compare(new Map([[CONFIG, config.output!]]), committed);
      return out.length === 1 && out[0].includes(CONFIG);
    });
    await test("STO-058.02 a contract store config without the find text of an edit fails and names the text", () => {
      const reworded = storeConfig.replace("Then run `npm run spec-ids`.", "Then run the spec-ids check.");
      if (reworded === storeConfig) return "the contract store config has no text to reword";
      const config = generateConfig(reworded);
      return (
        config.output === undefined &&
        config.failures.some((f) => f.startsWith("[template-edit]") && f.includes("Then run `npm run spec-ids`."))
      );
    });
    await test("STO-058.03 the template names the binding checker for each contract store command", () => {
      const config = files.get(CONFIG)!;
      const parsed = YAML.parse(config);
      const entries = [...parsed.rules.specs, ...parsed.operations.archive.guidance] as string[];
      const checker = entries.filter((e) => e.includes("The binding checker checks") || e.includes("run the binding checker"));
      return (
        (!config.includes("npm run") && !config.includes("CONTRIBUTING.md") && checker.length === 3) ||
        `entries that name the binding checker: ${checker.length}`
      );
    });
    await test("the template keeps each other entry of the contract store config", () => {
      const store = YAML.parse(storeConfig);
      const template = YAML.parse(files.get(CONFIG)!);
      const edit = (s: string) => EDITS.reduce((v, e) => v.split(e.find).join(e.replace), s);
      const own = (s: string) => OWN_ENTRIES.some((m) => s.includes(m));
      return (
        template.context === store.context &&
        template.schema === store.schema &&
        JSON.stringify(template.rules.specs) === JSON.stringify([...store.rules.specs.filter((e: string) => !own(e)).map(edit), ...ADDED_RULES]) &&
        JSON.stringify(template.operations) === JSON.stringify(JSON.parse(JSON.stringify(store.operations, (_k, v) => (typeof v === "string" ? edit(v) : v)))) &&
        JSON.stringify(template.references) === JSON.stringify([REFERENCE])
      );
    });

    await test("STO-058.04 an entry that the contract store marks as its own stays out of the template", () => {
      const own = YAML.parse(storeConfig).rules.specs.filter((e: string) => OWN_ENTRIES.some((m) => e.includes(m)));
      const template = files.get(CONFIG)!;
      return (
        (own.length === OWN_ENTRIES.length && own.every((e: string) => !template.includes(e.slice(0, 40))) && !template.includes("implemented-by")) ||
        `the template holds an entry that the contract store marks as its own: ${own.length} marked`
      );
    });
    await test("STO-058.05 a mark that matches no entry fails and names the entry", () => {
      const reworded = storeConfig.replace("A new capability sets `implemented-by`", "A new capability sets the flag");
      if (reworded === storeConfig) return "the contract store config has no marked entry";
      const config = generateConfig(reworded);
      return (
        config.output === undefined &&
        config.failures.some((f) => f.startsWith("[template-edit]") && f.includes("A new capability sets `implemented-by`"))
      );
    });
    await test("the template holds the shared rule about contract store requirements", () => {
      const template = YAML.parse(files.get(CONFIG)!);
      return template.rules.specs.some((e: string) => e.includes("does not depend on a requirement of a capability that the contract store implements")) || "no such rule";
    });

    console.log("\n## binding checker bundle");
    // The bundle runs from a directory with no node_modules, against binding fixtures and this repository as the contract store.
    const bin = path.join(tmp, "bin");
    fs.mkdirSync(bin);
    fs.writeFileSync(path.join(bin, "check-binding.mjs"), files.get(BUNDLE)!);
    const version = fs.readFileSync(path.join(root, "VERSION"), "utf8").trim();
    const index = JSON.parse(fs.readFileSync(path.join(root, "openspec/requirements.json"), "utf8"));
    const release = /\+oscal\.(.+)$/.exec(version)![1];
    const corpusIds: string[] = JSON.parse(fs.readFileSync(path.join(root, "corpus", release, "cases.json"), "utf8")).cases.map((c: { id: string }) => c.id);
    const fixture = (name: string, mutate: (dir: string) => void = () => {}) => {
      const dir = path.join(tmp, name);
      fs.mkdirSync(path.join(dir, "openspec/specs/python-api"), { recursive: true });
      fs.copyFileSync(path.join(root, DIR, "openspec/spec-ids.yaml"), path.join(dir, "openspec/spec-ids.yaml"));
      fs.writeFileSync(path.join(dir, "openspec/config.yaml"), files.get(CONFIG)!);
      fs.writeFileSync(
        path.join(dir, "openspec/spec-ids.yaml"),
        fs.readFileSync(path.join(dir, "openspec/spec-ids.yaml"), "utf8").replace(
          "prefixes: {}",
          "prefixes:\n  PYB:\n    capability: python-api\n    next: 2",
        ),
      );
      fs.writeFileSync(
        path.join(dir, "openspec/specs/python-api/spec.md"),
        "# python-api Specification\n\n## Purpose\n\nThe Python API of the binding, as a test fixture.\n\n## Requirements\n\n" +
          "### Requirement: PYB-001 Parse with a callback\n\nThe binding SHALL call the callback with the result of [PRS-001].\n\n" +
          "#### Scenario: PYB-001.01 Callback gets the result\n\n- **WHEN** a caller parses a document with a callback\n" +
          "- **THEN** the callback gets the result\n",
      );
      const record = JSON.parse(fs.readFileSync(path.join(root, DIR, "openspec/traceability.json"), "utf8"));
      record.pin = { archive: "vendor/specs.tar.gz", sha256: "a".repeat(64) };
      record.operations.push({ name: "parse_oscal", requirements: ["PRS-001"] }, { name: "parse_with_callback", "binding-local": "PYB-001" });
      record.requirements = Object.fromEntries(index.requirements.map((r: { id: string }) => [r.id, "implemented"]));
      record.badge = `${version} | 100% implemented`;
      fs.writeFileSync(path.join(dir, "openspec/traceability.json"), JSON.stringify(record, null, 2) + "\n");
      mutate(dir);
      execFileSync("git", ["init", "-q", dir]);
      return dir;
    };
    // The fixtures are new repositories, so a base ref of the contract store, such as the one CI sets, does not apply to them.
    const fixtureEnv = { ...process.env, SPEC_IDS_BASE: "" };
    const run = (dir: string) =>
      spawnSync("node", [path.join(bin, "check-binding.mjs"), "--contract-store", root], { cwd: dir, encoding: "utf8", env: fixtureEnv });
    await test("STO-055.03 the bundle runs with no node_modules and passes a valid binding", () => {
      const r = run(fixture("valid"));
      return r.status === 0 || `exit ${r.status}: ${r.stderr}`;
    });
    await test("the bundle still accepts the former option --store", () => {
      const r = spawnSync("node", [path.join(bin, "check-binding.mjs"), "--store", root], { cwd: fixture("alias"), encoding: "utf8", env: fixtureEnv });
      return r.status === 0 || `exit ${r.status}: ${r.stderr}`;
    });
    await test("the bundle fails a binding with a contract store prefix", () => {
      const r = run(
        fixture("contract-store-prefix", (dir) => {
          const ledger = path.join(dir, "openspec/spec-ids.yaml");
          fs.writeFileSync(ledger, fs.readFileSync(ledger, "utf8").replace("prefixes:", "prefixes:\n  PRS:\n    capability: other\n    next: 1"));
        }),
      );
      return (r.status === 1 && r.stderr.includes("[contract-store-prefix]")) || `exit ${r.status}: ${r.stderr}`;
    });
    await test("the bundle fails a binding with a duplicate operation name", () => {
      const r = run(
        fixture("duplicate", (dir) => {
          const file = path.join(dir, "openspec/traceability.json");
          const record = JSON.parse(fs.readFileSync(file, "utf8"));
          record.operations.push({ name: "parse_oscal", requirements: ["PRS-003"] });
          fs.writeFileSync(file, JSON.stringify(record));
        }),
      );
      return (r.status === 1 && r.stderr.includes("[record-duplicate]")) || `exit ${r.status}: ${r.stderr}`;
    });

    const withEvaluator = (name: string, evaluatorPath: string, mutate: (copy: string) => void = () => {}) =>
      fixture(name, (dir) => {
        const copy = path.resolve(dir, evaluatorPath);
        if (path.relative(dir, copy).split(path.sep)[0] !== "..") {
          fs.cpSync(path.join(root, "evaluator/go"), copy, { recursive: true });
          mutate(copy);
        }
        const file = path.join(dir, "openspec/traceability.json");
        const record = JSON.parse(fs.readFileSync(file, "utf8"));
        record.evaluator = { language: "go", path: evaluatorPath };
        fs.writeFileSync(file, JSON.stringify(record, null, 2) + "\n");
      });
    const subfile = "dafny/dafny.go";
    await test("STO-076.01 an identical copy of the evaluator passes", () => {
      const r = run(withEvaluator("evaluator-same", "internal/evaluator"));
      return (r.status === 0 && !r.stderr.includes("[evaluator]")) || `exit ${r.status}: ${r.stderr}`;
    });
    await test("STO-076.02 an edited file in a subdirectory fails and names the file", () => {
      const r = run(withEvaluator("evaluator-edited", "internal/evaluator", (copy) => fs.appendFileSync(path.join(copy, subfile), "// edit\n")));
      return (r.status === 1 && r.stderr.includes("[evaluator]") && r.stderr.includes(`internal/evaluator/${subfile}`)) || `exit ${r.status}: ${r.stderr}`;
    });
    await test("STO-076.03 an extra file fails and names the file", () => {
      const r = run(withEvaluator("evaluator-extra", "internal/evaluator", (copy) => fs.writeFileSync(path.join(copy, "extra.go"), "package x\n")));
      return (r.status === 1 && r.stderr.includes("[evaluator]") && r.stderr.includes("internal/evaluator/extra.go")) || `exit ${r.status}: ${r.stderr}`;
    });
    await test("STO-076.04 a record without the member checks no copy", () => {
      const r = run(fixture("evaluator-none"));
      return (r.status === 0 && !r.stderr.includes("[evaluator]")) || `exit ${r.status}: ${r.stderr}`;
    });
    await test("STO-076.05 a path outside the repository fails and names the path", () => {
      const r = run(withEvaluator("evaluator-outside", "../evaluator"));
      return (r.status === 1 && r.stderr.includes("[evaluator] ../evaluator")) || `exit ${r.status}: ${r.stderr}`;
    });
    await test("STO-076: a symbolic link that leads out of the repository fails and names the path", () => {
      const dir = withEvaluator("evaluator-link", "internal/evaluator");
      const away = `${dir}-away`;
      fs.renameSync(path.join(dir, "internal/evaluator"), away);
      fs.symlinkSync(away, path.join(dir, "internal/evaluator"));
      const r = run(dir);
      return (r.status === 1 && r.stderr.includes("[evaluator] internal/evaluator is not a directory inside")) || `exit ${r.status}: ${r.stderr}`;
    });
    await test("STO-076: a directory of the repository with a name that starts with two dots passes", () => {
      const r = run(withEvaluator("evaluator-dots", "..vendor/evaluator"));
      return (r.status === 0 && !r.stderr.includes("[evaluator]")) || `exit ${r.status}: ${r.stderr}`;
    });
    await test("STO-076: a missing file and a missing directory fail and name the path", () => {
      const missing = run(withEvaluator("evaluator-missing-file", "internal/evaluator", (copy) => fs.rmSync(path.join(copy, subfile))));
      const none = run(withEvaluator("evaluator-missing-dir", "internal/other", (copy) => fs.rmSync(copy, { recursive: true })));
      return (
        (missing.status === 1 && missing.stderr.includes(`internal/evaluator/${subfile} is missing`) && none.status === 1 && none.stderr.includes("[evaluator] internal/other")) ||
        `missing ${missing.status}: ${missing.stderr}; none ${none.status}: ${none.stderr}`
      );
    });
    await test("SRF-020.03 a copy that differs from the pinned directory makes the record invalid", () => {
      const r = run(withEvaluator("evaluator-differs", "internal/evaluator", (copy) => fs.appendFileSync(path.join(copy, "Api/Api.go"), "// edit\n")));
      return (r.status === 1 && r.stderr.includes("[evaluator] internal/evaluator/Api/Api.go differs")) || `exit ${r.status}: ${r.stderr}`;
    });

    const readRecord = (dir: string) => JSON.parse(fs.readFileSync(path.join(dir, "openspec/traceability.json"), "utf8"));
    const write = (dir: string, ...args: string[]) =>
      spawnSync("node", [path.join(bin, "check-binding.mjs"), "--contract-store", root, "--write", ...args], { cwd: dir, encoding: "utf8", env: fixtureEnv });
    const flip = (dir: string) => {
      const file = path.join(dir, "openspec/traceability.json");
      const record = JSON.parse(fs.readFileSync(file, "utf8"));
      record.requirements["PRS-003"] = "not-implemented";
      fs.writeFileSync(file, JSON.stringify(record, null, 2) + "\n");
    };
    await test("STO-063.01 write regenerates the badge, and the checker then reports no failure", () => {
      const dir = fixture("write-badge", flip);
      const before = run(dir);
      const w = write(dir);
      const share = Math.floor((100 * (index.requirements.length - 1)) / index.requirements.length);
      const badge = readRecord(dir).badge;
      const after = run(dir);
      return (
        (before.status === 1 && before.stderr.includes("[record-badge]") && w.status === 0 && badge === `${version} | ${share}% implemented` && after.status === 0) ||
        `before ${before.status}, write ${w.status} ${w.stderr}, badge ${badge}, after ${after.status} ${after.stderr}`
      );
    });
    await test("STO-063.02 results set the corpus member", () => {
      const dir = fixture("write-results");
      const results = path.join(tmp, "results.json");
      fs.writeFileSync(results, JSON.stringify({ failed: corpusIds.slice(0, 2), expected: corpusIds.slice(2, 3) }));
      const w = write(dir, "--results", results);
      const corpus = readRecord(dir).corpus;
      const after = run(dir);
      return (
        (w.status === 0 && corpus.failed.length === 2 && corpus.expected.length === 1 && corpus.cases === corpusIds.length && readRecord(dir).badge.includes("% pass (1 expected failures)") && after.status === 0) ||
        `write ${w.status} ${w.stderr}, corpus ${JSON.stringify(corpus)}, after ${after.status} ${after.stderr}`
      );
    });
    await test("STO-063.03 write leaves pin, operations and requirements unchanged", () => {
      const dir = fixture("write-members", flip);
      const before = readRecord(dir);
      write(dir);
      const after = readRecord(dir);
      return (
        ["pin", "operations", "requirements"].every((m) => JSON.stringify(before[m]) === JSON.stringify(after[m])) ||
        `before ${JSON.stringify(before)}, after ${JSON.stringify(after)}`
      );
    });
    await test("STO-064.01 the bundle fails a stale badge and names badge", () => {
      const r = run(fixture("stale-badge", flip));
      return (r.status === 1 && r.stderr.includes("[record-badge]")) || `exit ${r.status}: ${r.stderr}`;
    });
    await test("the bundle fails a result file that is not a corpus result", () => {
      const results = path.join(tmp, "bad-results.json");
      fs.writeFileSync(results, "[]");
      const r = write(fixture("bad-results"), "--results", results);
      return r.status === 2 || `exit ${r.status}: ${r.stderr}`;
    });
    await test("the bundle refuses a result with a repeated or empty identifier, and changes no file", () => {
      const dir = fixture("dup-results");
      const before = fs.readFileSync(path.join(dir, "openspec/traceability.json"), "utf8");
      const outs = [{ failed: [corpusIds[0], corpusIds[0]], expected: [] }, { failed: [""], expected: [] }].map((data, i) => {
        const results = path.join(tmp, `dup-results-${i}.json`);
        fs.writeFileSync(results, JSON.stringify(data));
        return write(dir, "--results", results);
      });
      const same = fs.readFileSync(path.join(dir, "openspec/traceability.json"), "utf8") === before;
      return (outs.every((r) => r.status === 2) && same) || `${outs.map((r) => `exit ${r.status}: ${r.stderr}`).join("; ")}, unchanged ${same}`;
    });
    await test("write on a record of format 1, or without requirements, names the failure and changes no file", () => {
      const outs = [{ format: 1, operations: [] }, { format: 2, pin: { archive: "a", sha256: "a".repeat(64) }, operations: [], badge: "" }].map((data, i) => {
        const dir = fixture(`write-malformed-${i}`, (d) => fs.writeFileSync(path.join(d, "openspec/traceability.json"), JSON.stringify(data)));
        const w = write(dir);
        return { w, same: fs.readFileSync(path.join(dir, "openspec/traceability.json"), "utf8") === JSON.stringify(data) };
      });
      const ok = outs[0].w.status === 1 && outs[0].w.stderr.includes("[record-format]") && outs[1].w.status === 1 && outs[1].w.stderr.includes("[record-schema]");
      return (ok && outs.every((o) => o.same && !o.w.stderr.includes("TypeError"))) || outs.map((o) => `exit ${o.w.status}: ${o.w.stderr}`).join("; ");
    });
    await test("the bundle refuses a result with a case of another corpus, or a case in both arrays, and changes no file", () => {
      const dir = fixture("unknown-results");
      const before = fs.readFileSync(path.join(dir, "openspec/traceability.json"), "utf8");
      const outs = [{ failed: ["no-such-case"], expected: [] }, { failed: [corpusIds[0]], expected: [corpusIds[0]] }].map((data, i) => {
        const results = path.join(tmp, `unknown-results-${i}.json`);
        fs.writeFileSync(results, JSON.stringify(data));
        return write(dir, "--results", results);
      });
      const same = fs.readFileSync(path.join(dir, "openspec/traceability.json"), "utf8") === before;
      return (outs.every((r) => r.status === 2) && same) || `${outs.map((r) => `exit ${r.status}: ${r.stderr}`).join("; ")}, unchanged ${same}`;
    });
    await test("a good result repairs a record whose corpus breaks the schema", () => {
      const dir = fixture("repair-results", (d) => {
        const file = path.join(d, "openspec/traceability.json");
        const record = JSON.parse(fs.readFileSync(file, "utf8"));
        record.corpus = { cases: corpusIds.length, failed: [corpusIds[0], corpusIds[0]], expected: [] };
        fs.writeFileSync(file, JSON.stringify(record, null, 2) + "\n");
      });
      const results = path.join(tmp, "repair-results.json");
      fs.writeFileSync(results, JSON.stringify({ failed: [corpusIds[0]], expected: [] }));
      const w = write(dir, "--results", results);
      const after = run(dir);
      return (w.status === 0 && readRecord(dir).corpus.failed.length === 1 && after.status === 0) || `write ${w.status} ${w.stderr}, after ${after.status} ${after.stderr}`;
    });

    console.log("\n## install script");
    // An archive with the contract store files that the installer and the checker read, from the working tree.
    const stage = path.join(tmp, "stage");
    const storeTop = path.join(stage, "store");
    const staged = [LEDGER, "VERSION", "openspec/specs", "openspec/requirements.json", "openspec/traceability.schema.json", `corpus/${release}`, DIR];
    for (const p of staged) {
      fs.cpSync(path.join(root, p), path.join(storeTop, p), { recursive: true });
    }
    for (const [file, text] of files) fs.writeFileSync(path.join(storeTop, file), text);
    const pack = (name: string) => {
      const file = path.join(tmp, name);
      execFileSync("tar", ["-czf", file, "-C", stage, "store"]);
      return { file, sha: execFileSync("sha256sum", [file], { encoding: "utf8" }).split(" ")[0] };
    };
    const first = pack("first.tar.gz");
    /** Copies `archive` into vendor/ of the repository `dir`, where a committed pin can name it. Gives its relative path. */
    const vendor = (dir: string, archive: { file: string; sha: string }) => {
      fs.mkdirSync(path.join(dir, "vendor"), { recursive: true });
      fs.copyFileSync(archive.file, path.join(dir, "vendor", path.basename(archive.file)));
      return { file: `vendor/${path.basename(archive.file)}`, sha: archive.sha };
    };
    /** Runs the install script in `dir`. A given archive is copied into vendor/ first, unless `asGiven` is set. */
    const install = (dir: string, archive?: { file: string; sha: string }, asGiven = false) => {
      const pin = archive && !asGiven ? vendor(dir, archive) : archive;
      return spawnSync("sh", [path.join(root, DIR, "bin/install.sh"), ...(pin ? ["--archive", pin.file, "--sha256", pin.sha] : [])], {
        cwd: dir,
        encoding: "utf8",
        env: fixtureEnv,
      });
    };
    const repo = (name: string) => {
      const dir = path.join(tmp, name);
      fs.mkdirSync(dir);
      execFileSync("git", ["init", "-q", dir]);
      return dir;
    };
    const installed = ["openspec/config.yaml", "openspec/spec-ids.yaml", "openspec/traceability.json", "AGENTS.md", ".githooks/pre-commit"];
    await test("install: a first install writes each template file and activates the hook", () => {
      const dir = repo("install-first");
      const r = install(dir, first);
      const missing = installed.filter((f) => !fs.existsSync(path.join(dir, f)));
      const hooksPath = execFileSync("git", ["config", "--get", "core.hooksPath"], { cwd: dir, encoding: "utf8" }).trim();
      // The record has no status yet, so the checker names each requirement of the index and nothing else.
      const checker = spawnSync("node", [path.join(bin, "check-binding.mjs"), "--contract-store", root], { cwd: dir, encoding: "utf8", env: fixtureEnv });
      const other = checker.stderr.split("\n").filter((l) => l.length > 0 && !l.startsWith("[record-requirements]"));
      return (
        (r.status === 0 && missing.length === 0 && hooksPath === ".githooks" && checker.status === 1 && other.length === 0) ||
        `exit ${r.status}, missing ${missing.join(", ")}, hooksPath ${hooksPath}, checker ${checker.status}: ${r.stderr}${other.join("; ")}`
      );
    });
    await test("STO-065.02 a first install writes a record that holds the pin", () => {
      const dir = repo("install-record");
      const r = install(dir, first);
      const record = readRecord(dir);
      return (
        (r.status === 0 && record.format === 2 && !("version" in record.pin) && record.pin.archive === "vendor/first.tar.gz" && record.pin.sha256 === first.sha &&
          record.operations.length === 0 && Object.keys(record.requirements).length === 0) ||
        `exit ${r.status}: ${r.stderr}${JSON.stringify(record)}`
      );
    });
    await test("the hook that an install writes holds no pin", () => {
      const dir = repo("install-hook");
      install(dir, first);
      const hook = fs.readFileSync(path.join(dir, ".githooks/pre-commit"), "utf8");
      return (!hook.includes(first.sha) && !hook.includes(first.file) && hook.includes('RECORD="${OSCAL_SPECS_RECORD:-openspec/traceability.json}"')) || hook;
    });
    await test("install: the install prints the tag of the release to check out for planning", () => {
      const dir = repo("install-tag");
      const r = install(dir, first);
      const tag = `git -C <clone> checkout v${version}`;
      return (r.status === 0 && r.stdout.includes(tag)) || `exit ${r.status}, no "${tag}" in: ${r.stdout}`;
    });
    await test("install: another hash fails and changes no file", () => {
      const dir = repo("install-hash");
      const r = install(dir, { file: first.file, sha: "0".repeat(64) });
      const written = fs.readdirSync(dir).filter((f) => f !== ".git" && f !== "vendor");
      return (r.status === 1 && written.length === 0) || `exit ${r.status}, wrote ${written.join(", ")}`;
    });
    await test("install: a record that exists holds the pin, so --archive and --sha256 fail and change no file", () => {
      const dir = repo("install-flags");
      install(dir, first);
      const before = fs.readFileSync(path.join(dir, "openspec/traceability.json"), "utf8");
      const r = install(dir, first);
      return (r.status === 1 && r.stderr.includes("holds the pin") && fs.readFileSync(path.join(dir, "openspec/traceability.json"), "utf8") === before) || `exit ${r.status}: ${r.stderr}`;
    });
    await test("STO-065.01 a pin move edits the record only, and no other file holds the old pin", () => {
      const dir = repo("install-move");
      install(dir, first);
      const ledger = "prefixes:\n  PYB:\n    capability: python-api\n    next: 1\nretired: []\n";
      fs.writeFileSync(path.join(dir, "openspec/spec-ids.yaml"), ledger);
      fs.appendFileSync(path.join(dir, "AGENTS.md"), "1. Language: Python.\n");
      // The new release has another version. The binding edits pin in the record, and runs the script of the new archive.
      const nextVersion = `99.0.0+oscal.${release}`;
      fs.writeFileSync(path.join(storeTop, "VERSION"), `${nextVersion}\n`);
      const next = pack("next.tar.gz");
      const file = path.join(dir, "openspec/traceability.json");
      const record = JSON.parse(fs.readFileSync(file, "utf8"));
      record.pin = { archive: next.file, sha256: next.sha };
      fs.writeFileSync(file, JSON.stringify(record, null, 2) + "\n");
      const r = install(dir);
      const read = (f: string) => fs.readFileSync(path.join(dir, f), "utf8");
      const holdsOld = spawnSync("grep", ["-rlE", `${first.sha}|first\\.tar\\.gz`, ".", "--exclude-dir=.git", "--exclude-dir=vendor"], { cwd: dir, encoding: "utf8" }).stdout.trim().length;
      return (
        (r.status === 0 && read("openspec/spec-ids.yaml") === ledger &&
          read("AGENTS.md").endsWith("## Binding notes\n\n<!-- Facts of this binding that an agent needs: its language, its pin location, its commands. Keep this section on\n     each pin move. -->\n1. Language: Python.\n") &&
          holdsOld === 0 && readRecord(dir).pin.sha256 === next.sha) ||
        `exit ${r.status}: ${r.stderr}`
      );
    });
    await test("STO-065.03 the install script refreshes the badge after a pin move", () => {
      const dir = repo("install-badge");
      install(dir, first);
      const nextVersion = `98.0.0+oscal.${release}`;
      fs.writeFileSync(path.join(storeTop, "VERSION"), `${nextVersion}\n`);
      const next = pack("badge.tar.gz");
      const file = path.join(dir, "openspec/traceability.json");
      const record = JSON.parse(fs.readFileSync(file, "utf8"));
      record.pin = { archive: next.file, sha256: next.sha };
      fs.writeFileSync(file, JSON.stringify(record, null, 2) + "\n");
      const r = install(dir);
      return (r.status === 0 && readRecord(dir).badge === `${nextVersion} | 0% implemented`) || `exit ${r.status}: ${r.stderr}${readRecord(dir).badge}`;
    });
    await test("STO-065.04 the install script moves a record of format 1 to format 2, and keeps its operations", () => {
      const dir = repo("install-format1");
      const operations = [{ name: "parse_oscal", requirements: ["PRS-001"] }];
      fs.mkdirSync(path.join(dir, "openspec"), { recursive: true });
      fs.writeFileSync(path.join(dir, "openspec/traceability.json"), JSON.stringify({ format: 1, operations }, null, 2) + "\n");
      const without = install(dir);
      const r = install(dir, first);
      const record = readRecord(dir);
      return (
        (without.status === 1 && without.stderr.includes("has format 1") && r.status === 0 && record.format === 2 &&
          record.pin.archive === "vendor/first.tar.gz" && record.pin.sha256 === first.sha &&
          JSON.stringify(record.operations) === JSON.stringify(operations) && record.badge.startsWith(`${version} | `)) ||
        `without ${without.status} ${without.stderr}, exit ${r.status}: ${r.stderr}${JSON.stringify(record)}`
      );
    });
    await test("STO-065.05 the install script stores the archive path relative to the root, and fails for an archive outside the repository", () => {
      const inside = repo("install-relative");
      const copied = vendor(inside, first);
      const r = install(inside, { file: path.join(inside, copied.file), sha: first.sha }, true);
      const outside = repo("install-outside");
      const o = install(outside, first, true);
      const written = fs.readdirSync(outside).filter((f) => f !== ".git");
      return (
        (r.status === 0 && readRecord(inside).pin.archive === "vendor/first.tar.gz" && o.status === 1 && o.stderr.includes("outside the repository") && written.length === 0) ||
        `inside ${r.status} ${r.stderr} ${fs.existsSync(path.join(inside, "openspec/traceability.json")) ? readRecord(inside).pin.archive : ""}, outside ${o.status} ${o.stderr} wrote ${written.join(", ")}`
      );
    });
    await test("the binding checker gives a usage error for a store whose cases.json is not a corpus", () => {
      const bad = path.join(tmp, "bad-store");
      fs.cpSync(storeTop, bad, { recursive: true });
      fs.writeFileSync(path.join(bad, "corpus", release, "cases.json"), '{"cases": [');
      const r = spawnSync("node", [path.join(bin, "check-binding.mjs"), "--contract-store", bad], { cwd: fixture("bad-corpus"), encoding: "utf8", env: fixtureEnv });
      return (r.status === 2 && r.stderr.includes("is not an extracted spec artifact")) || `exit ${r.status}: ${r.stderr}`;
    });

    console.log("\n## pre-commit hook");
    await test("STO-055.04 the hook fails for an archive with another hash, and runs no checker", () => {
      const archive = path.join(tmp, "store.tar.gz");
      execFileSync("tar", ["-czf", archive, "-C", root, "VERSION"]);
      const dir = fixture("hook-hash", (d) => {
        const file = path.join(d, "openspec/traceability.json");
        const record = JSON.parse(fs.readFileSync(file, "utf8"));
        record.pin = { archive, sha256: "0".repeat(64) };
        fs.writeFileSync(file, JSON.stringify(record, null, 2) + "\n");
      });
      execFileSync("git", ["add", "-A"], { cwd: dir });
      const r = spawnSync("sh", [path.join(root, HOOK)], { cwd: dir, encoding: "utf8", env: fixtureEnv });
      return (
        (r.status === 1 && r.stderr.includes("not the pinned") && !`${r.stdout}${r.stderr}`.includes("binding check")) ||
        `exit ${r.status}: ${r.stdout}${r.stderr}`
      );
    });
    await test("the hook reads a staged record that OSCAL_SPECS_RECORD names by an absolute or ./ path", () => {
      const archive = path.join(tmp, "store-path.tar.gz");
      execFileSync("tar", ["-czf", archive, "-C", root, "VERSION"]);
      const dir = fixture("hook-path", (d) => {
        const file = path.join(d, "openspec/traceability.json");
        const record = JSON.parse(fs.readFileSync(file, "utf8"));
        record.pin = { archive, sha256: "0".repeat(64) };
        fs.writeFileSync(file, JSON.stringify(record, null, 2) + "\n");
      });
      execFileSync("git", ["add", "-A"], { cwd: dir });
      const outs = [path.join(dir, "openspec/traceability.json"), "./openspec/traceability.json"].map((recordPath) =>
        spawnSync("sh", [path.join(root, HOOK)], { cwd: dir, encoding: "utf8", env: { ...fixtureEnv, OSCAL_SPECS_RECORD: recordPath } }),
      );
      // The hook gets past the read of the record, to the hash of the pinned archive.
      return outs.every((r) => r.status === 1 && r.stderr.includes("not the pinned")) || outs.map((r) => `exit ${r.status}: ${r.stderr}`).join("; ");
    });
    await test("the hook fails when the record is not staged", () => {
      const r = spawnSync("sh", [path.join(root, HOOK)], { cwd: fixture("hook-unstaged"), encoding: "utf8", env: fixtureEnv });
      return (r.status === 1 && r.stderr.includes("not staged")) || `exit ${r.status}: ${r.stdout}${r.stderr}`;
    });
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }

  console.log(failed ? `\n${failed} FAILED` : "\nall template scenarios pass");
  return failed ? 1 : 0;
}

if (process.argv[1] !== undefined && path.basename(process.argv[1]) === "templates.ts") {
  const exit = process.argv.includes("--self-test")
    ? selfTest()
    : main(process.argv.includes("--write") ? "write" : "check");
  exit.then((code) => process.exit(code));
}
