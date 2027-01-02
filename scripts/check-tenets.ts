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
 * Checks that the contract store publishes the same tenets in README.md and in the `context` of openspec/config.yaml
 * (STO-088).
 *
 * 1. A section is the lines after a line equal to `## Tenets` (compared after `trimEnd()`), up to the next
 *    `#` or `##` heading line, indented by at most three spaces, or up to the end of the text. A level-3 heading does
 *    not end it. A line inside a fenced code block is text of the section and is no heading.
 * 2. Each file must hold exactly one non-empty section. For openspec/config.yaml the text is the parsed `context`
 *    string, so the block indentation of the YAML literal is already gone.
 * 3. The two sections are the same when their words are the same. A word is a run of characters that are not white
 *    space, so line breaks and indentation are no part of the text. Every other character counts, including the
 *    Markdown marks `**` and `1.`.
 *
 *   npm run tenets:check        check README.md and openspec/config.yaml
 *   npm run tenets:self-test    run the self-test
 */
import fs from "node:fs";
import path from "node:path";
import { parse } from "yaml";

import { proseLines } from "@cairn-proofs/spec-ids";

const README = "README.md";
const CONFIG = "openspec/config.yaml";
const HEADING = "## Tenets";
/** A level-1 or level-2 heading line. */
const SECTION_END = /^ {0,3}#{1,2}(?:[ \t]|$)/;

/** The text of the sections that start with HEADING in `text`, one entry per heading line, in file order. */
function sections(text: string): string[] {
  const found: string[][] = [];
  let open: string[] | undefined;
  const prose = new Set(proseLines(text).map(([number]) => number));
  text.split(/\r?\n/).forEach((line, i) => {
    const heading = prose.has(i + 1);
    if (heading && line.trimEnd() === HEADING) {
      open = [];
      found.push(open);
    } else if (heading && SECTION_END.test(line)) {
      open = undefined;
    } else if (open) {
      open.push(line);
    }
  });
  return found.map((lines) => lines.join("\n"));
}

function words(text: string): string[] {
  return text.split(/\s+/).filter(Boolean);
}

/**
 * Finds the section of `text` that a file must hold. Reports each failure of the file through `fail` and gives
 * undefined when the file has no usable section: none, more than one, or one with no word. Otherwise gives its words.
 */
function tenetWords(file: string, text: string, fail: (message: string) => void): string[] | undefined {
  const found = sections(text);
  if (found.length !== 1) {
    fail(`${file} ${found.length === 0 ? "has no" : "has more than one"} "${HEADING}" section.`);
    return undefined;
  }
  const list = words(found[0]);
  if (list.length === 0) {
    fail(`the "${HEADING}" section of ${file} is empty.`);
    return undefined;
  }
  return list;
}

/**
 * Reads the `context` string of the text of openspec/config.yaml. Reports a failure through `fail` and gives
 * undefined when the text is not valid YAML or `context` is not a string.
 */
function configContext(config: string, fail: (message: string) => void): string | undefined {
  let doc: unknown;
  try {
    doc = parse(config);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    fail(`${CONFIG} is not valid YAML: ${message.split("\n")[0]}.`);
    return undefined;
  }
  const context = doc !== null && typeof doc === "object" ? (doc as { context?: unknown }).context : undefined;
  if (typeof context !== "string") {
    fail(`${CONFIG} has no string context.`);
    return undefined;
  }
  return context;
}

/**
 * Returns the failures for the raw text of README.md and of openspec/config.yaml, each `undefined` when the file does
 * not exist. It never throws for content, and it returns all failures of one run. The two sections are compared only
 * when neither file has another failure, so a failure names the file that is wrong and adds no difference.
 */
export function checkTenets(readme: string | undefined, config: string | undefined): string[] {
  const failures: string[] = [];
  const fail = (message: string) => failures.push(`[tenets] ${message}`);
  let readmeWords: string[] | undefined;
  let configWords: string[] | undefined;
  if (readme === undefined) fail(`${README} does not exist.`);
  else readmeWords = tenetWords(README, readme, fail);
  if (config === undefined) {
    fail(`${CONFIG} does not exist.`);
  } else {
    const context = configContext(config, fail);
    if (context !== undefined) configWords = tenetWords(CONFIG, context, fail);
  }
  if (readmeWords && configWords) {
    for (let i = 0; i < Math.max(readmeWords.length, configWords.length); i++) {
      if (readmeWords[i] === configWords[i]) continue;
      fail(
        `the "${HEADING}" sections of ${README} and ${CONFIG} differ at word ${i + 1}: ` +
          `"${readmeWords[i] ?? "(end)"}" and "${configWords[i] ?? "(end)"}".`,
      );
      break;
    }
  }
  return failures;
}

/** Runs the self-test cases on in-memory text and prints one line per case. Returns the process exit code. */
function selfTest(): number {
  const tenets = [
    "The contract has five tenets. They state the purpose of the contract.",
    "",
    "1. **Same input, same result.** Interoperability is the purpose of this initiative.",
    "2. **Smallest durable change.** Prefer the smallest change that is a durable solution.",
    "",
    "The tenets are not ordered.",
  ];
  const readme = (...section: string[]) => ["# Store", "", "Text.", "", ...section, "", "## Next", "", "More."].join("\n");
  const readmeText = readme(HEADING, "", ...tenets);
  // The text of a config file whose `context` is the given lines, as a YAML literal block.
  const config = (...lines: string[]) => `schema: spec-driven\ncontext: |\n${lines.map((l) => `  ${l}`).join("\n")}\nrules: {}\n`;
  const configText = config("Other rule.", HEADING, "", ...tenets);
  const rebroken = config(
    HEADING,
    "",
    "The contract has five tenets. They state",
    "  the purpose of the contract.",
    "1. **Same input, same result.**",
    "   Interoperability is the purpose of this initiative.",
    "2. **Smallest durable change.** Prefer the smallest change",
    "   that is a durable solution.",
    "The tenets are not ordered.",
  );
  const changed = config(HEADING, "", ...tenets.map((l) => l.replace("smallest change", "smallest edit")));
  const longer = config(HEADING, "", ...tenets, "Extra.");
  const shorter = config(HEADING, "", ...tenets.slice(0, -1));
  const cases: Array<[string, string[], string | null]> = [
    ["STO-088.01 same words with other line breaks pass", checkTenets(readmeText, rebroken), null],
    ["STO-088.01 same words with other surrounding lines pass", checkTenets(readmeText, configText), null],
    [
      "STO-088.02 a changed word fails and names both files",
      checkTenets(readmeText, changed),
      `sections of ${README} and ${CONFIG} differ at word 32: "change" and "edit"`,
    ],
    [
      "STO-088.03 a README without the section fails and names README.md",
      checkTenets("# Store\n\nText.\n", configText),
      `${README} has no "${HEADING}" section`,
    ],
    ["missing README fails", checkTenets(undefined, configText), `${README} does not exist`],
    ["missing config fails", checkTenets(readmeText, undefined), `${CONFIG} does not exist`],
    ["invalid YAML fails", checkTenets(readmeText, "context: [unclosed\n"), `${CONFIG} is not valid YAML`],
    ["config without context fails", checkTenets(readmeText, "schema: spec-driven\n"), "has no string context"],
    ["empty config fails", checkTenets(readmeText, ""), "has no string context"],
    ["context that is not a string fails", checkTenets(readmeText, "context: 5\n"), "has no string context"],
    ["config without the section fails", checkTenets(readmeText, config("Other rule.")), `${CONFIG} has no "${HEADING}"`],
    [
      "two sections in one file fail",
      checkTenets(readme(HEADING, "", ...tenets, "", "## Again", "", HEADING, "", ...tenets), configText),
      `${README} has more than one "${HEADING}" section`,
    ],
    [
      "empty section fails",
      checkTenets(readme(HEADING, ""), configText),
      `the "${HEADING}" section of ${README} is empty`,
    ],
    [
      "section ends at a level-1 heading",
      checkTenets([HEADING, "", ...tenets, "", "# Top", "", "Extra words."].join("\n"), configText),
      null,
    ],
    [
      "level-3 heading does not end the section",
      checkTenets(readme(HEADING, "", ...tenets, "", "### Detail", "", "Extra."), config(HEADING, "", ...tenets, "", "### Detail", "", "Extra.")),
      null,
    ],
    [
      "level-3 heading text counts as a difference",
      checkTenets(readme(HEADING, "", ...tenets, "", "### Detail"), configText),
      "differ at word",
    ],
    [
      "a # line in a fenced code block does not end the section",
      checkTenets(
        readme(HEADING, "", ...tenets, "```sh", "# comment", "```", "One."),
        config(HEADING, "", ...tenets, "```sh", "# comment", "```", "Two."),
      ),
      `"One." and "Two."`,
    ],
    [
      "indented level-2 heading ends the section",
      checkTenets(readme(HEADING, "", ...tenets, "", "   ## Indented", "", "Extra words."), configText),
      null,
    ],
    [
      "config longer than README names the end of README",
      checkTenets(readmeText, longer),
      `"(end)" and "Extra."`,
    ],
    [
      "README longer than config names the end of config",
      checkTenets(readmeText, shorter),
      `"The" and "(end)"`,
    ],
    [
      "the old heading is not a section",
      checkTenets(readme("## Contract tenets", "", ...tenets), configText),
      `${README} has no "${HEADING}" section`,
    ],
    [
      "a ## Tenets line in a fenced code block does not open a section",
      checkTenets(
        readme(HEADING, "", ...tenets, "```markdown", "## Tenets", "```"),
        config(HEADING, "", ...tenets, "```markdown", "## Tenets", "```"),
      ),
      null,
    ],
    [
      "a README with the heading only in a fenced code block has no section",
      checkTenets(readme("```markdown", "## Tenets", "```", "", ...tenets), configText),
      `${README} has no "${HEADING}" section`,
    ],
    [
      "a section that ends at the end of the text passes",
      checkTenets([HEADING, "", ...tenets].join("\n"), configText),
      null,
    ],
    [
      "CRLF line endings are not part of the text",
      checkTenets(readmeText.replace(/\n/g, "\r\n"), configText),
      null,
    ],
  ];
  // A file with a failure gets no difference report, so a README without the section has exactly one failure.
  const only = checkTenets("# Store\n", changed);
  cases.push(["failure of one file is the only failure", only.length === 1 ? [] : only, null]);
  const onlyConfig = checkTenets(readmeText, config("Other rule."));
  cases.push(["a failure of the config is the only failure", onlyConfig.length === 1 ? [] : onlyConfig, null]);
  let failed = 0;
  for (const [name, out, needle] of cases) {
    const ok = needle === null ? out.length === 0 : out.some((line) => line.includes(needle));
    if (!ok) failed++;
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `\n      ${JSON.stringify(out)}`}`);
  }
  return failed ? 1 : 0;
}

/** The text of the file `p`, or undefined when it does not exist. */
function readText(p: string): string | undefined {
  try {
    return fs.readFileSync(p, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw error;
  }
}

if (process.argv[1] !== undefined && path.basename(process.argv[1]) === "check-tenets.ts") {
  if (process.argv.includes("--self-test")) process.exit(selfTest());
  const failures = checkTenets(readText(README), readText(CONFIG));
  for (const failure of failures) console.error(failure);
  if (!failures.length) console.log("tenets: ok");
  process.exit(failures.length ? 1 : 0);
}
