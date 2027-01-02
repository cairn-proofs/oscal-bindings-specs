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
 * Checks that no Markdown or JSON file of the spec artifact depends on the contract store itself (STO-067). A file of
 * the archive does not cite a requirement or a scenario of a capability that the ledger gives `implemented-by`
 * `contract-store`, and does not link to or name the path of the spec of such a capability. The spec artifact holds no
 * such spec (STO-066), so the citation or the path would lead a binding to a file that it does not have.
 *
 * A citation is an identifier in square brackets, or an identifier in the `requirements` of a corpus case. The check
 * reads the files of `CONTENTS` in scripts/build-archive.ts. The vendored NIST files and the OSCAL data of the corpus
 * are not text of the contract store, so the check does not read them.
 *
 *   npm run shipped:check        check the files of the working tree
 *   npm run shipped:self-test    run the scenarios on in-memory files
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import { CONTENTS } from "./build-archive.js";
import { CITATION, LEDGER } from "@cairn-proofs/spec-ids";
import { parseStoreLedger } from "./spec-ids.js";

/**
 * Files that hold no text of the contract store: the NIST schema files and modules, and the OSCAL data of a corpus. A
 * `README.md` under `documents/`, `elements/` or `expected/` is not data: the corpus index writes it from the document
 * register, which holds text of the contract store, so the lookahead leaves it to the check.
 */
const NOT_STORE_TEXT = /^(?:schemas|metaschema)\/|^corpus\/[^/]+\/(?:documents|elements|expected)\/(?!(?:.*\/)?README\.md$)/;
const BARE_ID = /^([A-Z]{2,5})-\d+(?:\.\d+)?$/;
/** The target of an inline Markdown link, or of a link reference definition. */
const LINK_TARGET = /\]\(\s*<?([^)\s>]+)|^\s*\[[^\]]+\]:\s*<?(\S+?)>?(?:\s|$)/g;

/** A failure for each citation, link or path in `files` that depends on a capability that the contract store implements. */
export function checkShipped(files: Record<string, string>, ledgerText: string | undefined): string[] {
  const failures: string[] = [];
  const ledger = parseStoreLedger(ledgerText, failures);
  if (!ledger) return failures;
  const entries = [...ledger.prefixes].filter(([, e]) => e.implementedBy === "contract-store");
  const prefixes = new Set(entries.map(([prefix]) => prefix));
  const capabilities = entries.map(([, e]) => e.capability);

  /**
   * The problems of one string of `file`. `bare` is true for a JSON string, where the whole string can be an
   * identifier. A relative Markdown link resolves against the directory of `file`.
   */
  const problems = (file: string, text: string, bare: boolean): string[] => {
    const out: string[] = [];
    for (const [, cited] of text.matchAll(CITATION)) {
      if (prefixes.has(cited.split("-")[0])) out.push(`cites [${cited}], which the contract store implements`);
    }
    const id = bare ? BARE_ID.exec(text.trim()) : null;
    if (id && prefixes.has(id[1])) out.push(`cites ${text.trim()}, which the contract store implements`);
    for (const capability of capabilities) {
      if (new RegExp(`openspec/specs/${capability}(?![\\w-])`).test(text)) {
        out.push(`names the path of the spec of the capability ${capability}, which the contract store implements`);
      }
    }
    if (!bare) {
      for (const m of text.matchAll(LINK_TARGET)) {
        const target = (m[1] ?? m[2]).split("#")[0];
        if (target === "" || /^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith("/")) continue;
        const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(file), target));
        for (const capability of capabilities) {
          if (resolved === `openspec/specs/${capability}` || resolved.startsWith(`openspec/specs/${capability}/`)) {
            out.push(`links to ${target}, the spec of the capability ${capability}, which the contract store implements`);
          }
        }
      }
    }
    return out;
  };

  for (const [file, text] of Object.entries(files).sort(([a], [b]) => (a < b ? -1 : 1))) {
    if (NOT_STORE_TEXT.test(file)) continue;
    if (file.endsWith(".md")) {
      text.split("\n").forEach((line, index) => {
        for (const problem of problems(file, line, false)) failures.push(`[shipped] ${file}:${index + 1}: ${problem}.`);
      });
    } else if (file.endsWith(".json")) {
      let data: unknown;
      try {
        data = JSON.parse(text);
      } catch {
        failures.push(`[shipped] ${file}: is not valid JSON.`);
        continue;
      }
      const walk = (value: unknown) => {
        if (typeof value === "string") for (const problem of problems(file, value, true)) failures.push(`[shipped] ${file}: ${problem}.`);
        else if (Array.isArray(value)) value.forEach(walk);
        else if (value !== null && typeof value === "object") Object.values(value).forEach(walk);
      };
      walk(data);
    }
  }
  return failures;
}

/** The tracked Markdown and JSON files of `CONTENTS`, with their text. */
function readArchiveFiles(root: string): Record<string, string> {
  const listed = execFileSync("git", ["ls-files", "--", ...CONTENTS], { cwd: root, encoding: "utf8", maxBuffer: 1 << 28 });
  const files: Record<string, string> = {};
  for (const file of listed.split("\n")) {
    if (/\.(md|json)$/.test(file) && !NOT_STORE_TEXT.test(file)) files[file] = fs.readFileSync(path.join(root, file), "utf8");
  }
  return files;
}

function selfTest(): number {
  const ledger =
    "prefixes:\n" +
    "  PRS:\n    capability: document-parsing\n    next: 2\n    implemented-by: binding\n" +
    "  STO:\n    capability: contract-store\n    next: 2\n    implemented-by: contract-store\n" +
    "retired: []\n";
  let failed = 0;
  const scenario = (name: string, files: Record<string, string>, expect: { file: string } | { files: string[] } | null) => {
    const out = checkShipped(files, ledger);
    const expected = expect === null ? [] : "files" in expect ? expect.files : [expect.file];
    const ok = expect === null
      ? out.length === 0
      : out.length > 0 && expected.every((file) => out.some((f) => f.includes(file))) && out.every((f) => expected.some((file) => f.includes(file)));
    if (!ok) failed++;
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `\n      ${JSON.stringify(out)}`}`);
  };
  const DP = "openspec/specs/document-parsing/spec.md";
  scenario("STO-067.01 a binding spec that cites a requirement of the contract store fails and names the file", {
    [DP]: "### Requirement: PRS-001 Parse\n\nThe parse follows [STO-037].\n",
  }, { file: DP });
  scenario("STO-067.02 a shipped document that links to the contract store spec fails and names the file", {
    "corpus/1.2.3/README.md": "See [the rule](../../openspec/specs/contract-store/spec.md#requirement-sto-005-x).\n",
  }, { file: "corpus/1.2.3/README.md" });
  scenario("STO-067.03 a corpus case that lists a scenario of the contract store fails and names the file", {
    "corpus/1.2.3/cases.json": JSON.stringify({ cases: [{ id: "a", requirements: ["PRS-001.01", "STO-005.01"] }] }),
  }, { file: "corpus/1.2.3/cases.json" });
  scenario("STO-067.04 a JSON Schema that holds the path of the contract store spec fails and names the file", {
    "manifest/names.schema.json": JSON.stringify({ description: "See openspec/specs/contract-store." }),
  }, { file: "manifest/names.schema.json" });
  scenario("a citation of a requirement that a binding implements passes", {
    [DP]: "The parse follows [PRS-001] and `[PRS-001.01]`. See openspec/specs/document-parsing/spec.md.\n",
    "corpus/1.2.3/cases.json": JSON.stringify({ cases: [{ id: "a", requirements: ["PRS-001.01"] }] }),
  }, null);
  scenario("a relative link from a sibling spec to the contract store spec fails and names the file", {
    "openspec/specs/binding-surface/spec.md": "See [the store rules](../contract-store/spec.md).\n",
  }, { file: "openspec/specs/binding-surface/spec.md" });
  scenario("a link reference definition to the contract store spec fails and names the file", {
    "openspec/specs/serialization/spec.md": "[rules]: ../contract-store/spec.md#x\n",
  }, { file: "openspec/specs/serialization/spec.md" });
  scenario("a relative link to the spec of a binding capability passes", {
    "openspec/specs/binding-surface/spec.md": "See [parse](../document-parsing/spec.md) and [x](https://example.com/contract-store/spec.md).\n",
  }, null);
  scenario("the path of a longer capability name is not the path of the contract store spec", {
    "docs/a.md": "See openspec/specs/contract-store-extras/spec.md.\n",
  }, null);
  scenario("the NIST schema files and the OSCAL data of the corpus are not read", {
    "schemas/1.2.3/a.json": JSON.stringify({ description: "[STO-001]" }),
    "corpus/1.2.3/documents/valid/a.json": JSON.stringify({ remarks: "[STO-001]" }),
  }, null);
  scenario("a corpus index file that cites a requirement of the contract store fails and names the file", {
    "corpus/1.2.3/documents/valid/README.md": "# Documents in `documents/valid/`\n\n**Use.** The rule is [STO-005].\n",
  }, { file: "corpus/1.2.3/documents/valid/README.md" });
  scenario("the index of documents, elements and expected is read as text of the contract store", {
    "corpus/1.2.3/documents/README.md": "[STO-005]\n",
    "corpus/1.2.3/elements/README.md": "[STO-005]\n",
    "corpus/1.2.3/expected/README.md": "[STO-005]\n",
  }, { files: ["corpus/1.2.3/documents/README.md", "corpus/1.2.3/elements/README.md", "corpus/1.2.3/expected/README.md"] });
  scenario("a corpus index that cites only binding requirements passes", {
    "corpus/1.2.3/documents/README.md": "See [PRS-001](../document-parsing/spec.md).\n",
  }, null);
  console.log(failed ? `\n${failed} FAILED` : "\nall shipped file scenarios pass");
  return failed ? 1 : 0;
}

if (process.argv[1] !== undefined && path.basename(process.argv[1]) === "check-shipped.ts") {
  if (process.argv.includes("--self-test")) {
    process.exit(selfTest());
  } else {
    const root = process.cwd();
    const failures = checkShipped(readArchiveFiles(root), fs.readFileSync(path.join(root, LEDGER), "utf8"));
    for (const failure of failures) console.error(failure);
    console.log(failures.length ? `\n${failures.length} shipped file failure(s)` : "shipped files: ok");
    process.exit(failures.length ? 1 : 0);
  }
}
