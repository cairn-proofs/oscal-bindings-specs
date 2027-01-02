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
 * Checks the traceability record of a binding against its pinned store (openspec/specs/binding-surface, STO-057 and
 * STO-064). scripts/binding-check.ts calls checkRecord(), badgeText() and reportText(). Each failure starts with the
 * name of the rule that failed.
 *
 * The pure README sticker rules are encodePath() and stickerFailures() (STO-131, SRF-018).
 *
 *   npx tsx scripts/traceability.ts --self-test   run the rule scenarios on in-memory records
 */
import fs from "node:fs";
import path from "node:path";

import { Ajv } from "ajv";
import GithubSlugger from "github-slugger";

import { canonical, LEDGER, parseSpec } from "./spec-ids.js";
import { storeSpecs } from "./check-spec-ids.js";
import { anchors, type Files, proseLines, readRepository, SPEC_PATH, withoutCode } from "./spec-markdown.js";

export const RECORD = "openspec/traceability.json";
export const RECORD_SCHEMA = "openspec/traceability.schema.json";
export const INDEX = "openspec/requirements.json";

/** The path of the conformance report when the record has no `report` member (STO-108). */
export const DEFAULT_REPORT = "docs/conformance.md";

/** The repository of the contract store. The report links to it and to the specs at the release tag (STO-109). */
const STORE_URL = "https://github.com/cairn-proofs/oscal-bindings-specs";

/** The members of the requirement index that the record checks and the report read (STO-053). */
export interface RequirementIndex {
  requirements: Array<{
    id: string;
    /** The capability whose spec holds the requirement. It names the spec file that the report links to. */
    capability: string;
    /** The text after the identifier in the heading of the requirement. */
    title: string;
    /** `conditional` is `true` for a requirement that a binding can give the status `not-offered` (SRF-016, STO-087). */
    conditional?: boolean;
  }>;
}

interface Entry {
  name: string;
  requirements?: string[];
  "binding-local"?: string;
}

/** The members of a record of format 2 that the badge reads (SRF-015). */
export interface BadgeRecord {
  requirements: Record<string, string>;
  corpus?: { cases: number; failed: string[]; expected: string[] };
}

/** Each share rounds down to a whole percent (SRF-017). */
const share = (part: number, whole: number, none: number) => (whole === 0 ? none : Math.floor((part * 100) / whole));

/**
 * The text that `badge` holds for `record` (SRF-017). The implemented share leaves the `not-offered` statuses out of
 * its whole, and it is 0 when no other status remains. `version` is the text of `VERSION` in the pinned spec artifact. The
 * record holds no copy of it, because `pin.sha256` already fixes the archive that holds it.
 */
export function badgeText(record: BadgeRecord, version: string): string {
  const statuses = Object.values(record.requirements).filter((status) => status !== "not-offered");
  const implemented = statuses.filter((status) => status === "implemented").length;
  let text = `${version} | ${share(implemented, statuses.length, 0)}% implemented`;
  if (record.corpus) {
    const { cases, failed, expected } = record.corpus;
    text += ` | ${share(cases - failed.length - expected.length, cases - expected.length, 100)}% pass`;
    if (expected.length > 0) text += ` (${expected.length} expected failures)`;
  }
  return text;
}

/**
 * Percent-encodes each slash-separated segment of a repository-relative path (SRF-018). Slashes stay as path
 * separators. Parentheses become percent escapes because they end a Markdown link destination.
 */
export function encodePath(p: string): string {
  return p
    .split("/")
    .map((segment) => encodeURIComponent(segment).replaceAll("(", "%28").replaceAll(")", "%29"))
    .join("/");
}

/** The decoded parameters of a candidate sticker image URL (STO-131). */
interface StickerParameters {
  /** The `url` parameter, or `null` when the image URL has none. */
  url: string | null;
  /** The `query` parameter, or `null` when the image URL has none. */
  query: string | null;
}

/**
 * Parses an image URL as a sticker candidate (STO-131). Returns `undefined` unless the URL is an HTTPS Shields
 * dynamic JSON badge whose label is `oscal-bindings-specs`. URLSearchParams decodes its parameters.
 */
function stickerUrl(value: string): StickerParameters | undefined {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return undefined;
  }
  if (
    url.protocol !== "https:" ||
    url.host !== "img.shields.io" ||
    url.pathname !== "/badge/dynamic/json" ||
    url.searchParams.get("label") !== "oscal-bindings-specs"
  ) {
    return undefined;
  }
  return { url: url.searchParams.get("url"), query: url.searchParams.get("query") };
}

/** Escapes the regular-expression metacharacters of literal text for use in a `RegExp` constructor. */
const patternText = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** A destination that a Markdown image or link parser found. `end` is the index after its closing `)`. */
interface MarkdownDestination {
  urlStart: number;
  urlEnd: number;
  end: number;
}

/** A sticker that the HTML scanner found, with its destinations and the index after its closing `</a>`. */
interface HtmlSticker {
  imageUrl: string;
  target: string;
  end: number;
}

const WHITESPACE = /\s/;
const isWhitespace = (char: string | undefined) => char !== undefined && WHITESPACE.test(char);

/** For each index of `text`, the first index at or after it whose character satisfies `matches`, or the length. */
function nextMatching(text: string, matches: (char: string) => boolean): number[] {
  const next = Array.from({ length: text.length + 1 }, () => 0);
  next[text.length] = text.length;
  for (let i = text.length - 1; i >= 0; i--) next[i] = matches(text[i]) ? i : next[i + 1];
  return next;
}

/**
 * Parses the destination that starts at `open`, the `(` after a Markdown image or link text. The three `next` arrays
 * give the next destination character that ends the URL, the next quote, and the next non-whitespace character.
 */
function markdownDestination(
  line: string,
  open: number,
  nextStop: number[],
  nextQuote: number[],
  nextNonSpace: number[],
): MarkdownDestination | undefined {
  if (line[open] !== "(") return undefined;
  let cursor = nextNonSpace[open + 1];
  let urlStart = cursor;
  if (line[cursor] === "<") {
    // The optional `<` is greedy. If no URL character follows it, backtrack and let the URL start with `<`.
    urlStart = nextStop[cursor + 1] === cursor + 1 ? cursor : cursor + 1;
  }
  const urlEnd = nextStop[urlStart];
  if (urlEnd === urlStart) return undefined;

  cursor = urlEnd;
  if (line[cursor] === ">") cursor++;
  const afterSpace = nextNonSpace[cursor];
  if (afterSpace !== cursor && line[afterSpace] === '"') {
    const closingQuote = nextQuote[afterSpace + 1];
    if (closingQuote >= line.length) return undefined;
    const end = nextNonSpace[closingQuote + 1];
    return line[end] === ")" ? { urlStart, urlEnd, end: end + 1 } : undefined;
  }
  const end = nextNonSpace[cursor];
  return line[end] === ")" ? { urlStart, urlEnd, end: end + 1 } : undefined;
}

/**
 * Finds the Markdown image links of `line` in the order of D4. The index tables keep the scan linear: a failed opening
 * `![` does not rescan the rest of the line, and a successful match advances past it.
 */
function markdownStickers(line: string): Array<{ imageUrl: string; target: string }> {
  const nextClose = nextMatching(line, (char) => char === "]");
  const nextStop = nextMatching(line, (char) => char === ")" || char === ">" || isWhitespace(char));
  const nextQuote = nextMatching(line, (char) => char === '"');
  const nextNonSpace = nextMatching(line, (char) => !isWhitespace(char));
  const stickers: Array<{ imageUrl: string; target: string }> = [];

  let from = 0;
  while (from < line.length) {
    const start = line.indexOf("![", from);
    if (start < 0) break;
    const close = nextClose[start + 2];
    if (close === line.length) break;
    const image = markdownDestination(line, close + 1, nextStop, nextQuote, nextNonSpace);
    if (image === undefined) {
      // Every `![` before this `]` has the same destination and fails with it.
      from = close + 1;
      continue;
    }
    if (line[start - 1] === "[" && line[image.end] === "]") {
      const link = markdownDestination(line, image.end + 1, nextStop, nextQuote, nextNonSpace);
      if (link !== undefined) {
        stickers.push({
          imageUrl: line.slice(image.urlStart, image.urlEnd),
          target: line.slice(link.urlStart, link.urlEnd),
        });
      }
    }
    from = image.end;
  }
  return stickers;
}

/**
 * Finds the HTML stickers of `line` in the order of D4. The index tables resolve the attribute values and tag endings
 * once for the line, so repeated `<a ` openings do not rescan the suffix.
 */
function htmlStickers(line: string): HtmlSticker[] {
  const n = line.length;
  const nextGreater = nextMatching(line, (char) => char === ">");
  const nextNonSpace = nextMatching(line, (char) => !isWhitespace(char));
  const nextTerminator = nextMatching(
    line,
    (char) => char === "\n" || char === "\r" || char === "\u2028" || char === "\u2029",
  );

  // `closeEnd[g]` is the index after `</a>` when a `>` at `g` is followed by optional whitespace and that closing tag.
  const closeEnd = Array.from({ length: n + 1 }, () => -1);
  for (let greater = 0; greater < n; greater++) {
    if (line[greater] !== ">") continue;
    const after = nextNonSpace[greater + 1];
    if (line.startsWith("</a>", after)) closeEnd[greater] = after + 4;
  }

  /** The next quote at or after each index whose first following `>` satisfies `closes`. */
  const nextGoodValue = (quote: string, closes: (greater: number) => boolean): number[] => {
    const next = Array.from({ length: n + 1 }, () => n);
    for (let i = n - 1; i >= 0; i--) {
      next[i] = next[i + 1];
      if (line[i] !== quote) continue;
      const greater = nextGreater[i + 1];
      if (greater < n && closes(greater)) next[i] = i;
    }
    return next;
  };

  const goodImageValue: Record<string, number[]> = {
    '"': nextGoodValue('"', (greater) => closeEnd[greater] >= 0),
    "'": nextGoodValue("'", (greater) => closeEnd[greater] >= 0),
  };

  /** A `src` attribute that completes its image tag and the closing `</a>`. */
  const validSource = (start: number): { valueStart: number; valueEnd: number; end: number } | undefined => {
    if (!line.startsWith("src", start)) return undefined;
    let cursor = nextNonSpace[start + 3];
    if (line[cursor] !== "=") return undefined;
    cursor = nextNonSpace[cursor + 1];
    const quote = line[cursor];
    if (quote !== '"' && quote !== "'") return undefined;
    const valueStart = cursor + 1;
    const valueEnd = goodImageValue[quote][valueStart];
    if (valueEnd >= n || valueEnd >= nextTerminator[valueStart]) return undefined;
    const end = closeEnd[nextGreater[valueEnd + 1]];
    return end < 0 ? undefined : { valueStart, valueEnd, end };
  };

  const nextValidSource = Array.from({ length: n + 1 }, () => n);
  for (let i = n - 1; i >= 0; i--) {
    nextValidSource[i] = validSource(i) === undefined ? nextValidSource[i + 1] : i;
  }

  // `imageAfterGreater[g]` holds the `src` and end of an `<img>` that starts after the `>` at `g`.
  const imageAfterGreater: Array<{ valueStart: number; valueEnd: number; end: number } | undefined> = Array.from(
    { length: n + 1 },
    () => undefined,
  );
  for (let greater = 0; greater < n; greater++) {
    if (line[greater] !== ">") continue;
    const after = nextNonSpace[greater + 1];
    if (!line.startsWith("<img", after) || !isWhitespace(line[after + 4])) continue;
    const from = after + 5;
    const source = nextValidSource[from];
    if (source >= n || source >= nextGreater[from]) continue;
    imageAfterGreater[greater] = validSource(source);
  }

  const goodAnchorValue: Record<string, number[]> = {
    '"': nextGoodValue('"', (greater) => imageAfterGreater[greater] !== undefined),
    "'": nextGoodValue("'", (greater) => imageAfterGreater[greater] !== undefined),
  };

  /** An `href` attribute whose value ends at a `>` that starts a complete image and closing tag. */
  const validAnchor = (
    start: number,
  ): { targetStart: number; targetEnd: number; image: { valueStart: number; valueEnd: number; end: number } } | undefined => {
    if (!line.startsWith("href", start)) return undefined;
    let cursor = nextNonSpace[start + 4];
    if (line[cursor] !== "=") return undefined;
    cursor = nextNonSpace[cursor + 1];
    const quote = line[cursor];
    if (quote !== '"' && quote !== "'") return undefined;
    const targetStart = cursor + 1;
    const targetEnd = goodAnchorValue[quote][targetStart];
    if (targetEnd >= n || targetEnd >= nextTerminator[targetStart]) return undefined;
    const image = imageAfterGreater[nextGreater[targetEnd + 1]];
    return image === undefined ? undefined : { targetStart, targetEnd, image };
  };

  const nextValidAnchor = Array.from({ length: n + 1 }, () => n);
  for (let i = n - 1; i >= 0; i--) {
    nextValidAnchor[i] = validAnchor(i) === undefined ? nextValidAnchor[i + 1] : i;
  }

  const stickers: HtmlSticker[] = [];
  let from = 0;
  while (from < n) {
    const start = line.indexOf("<a", from);
    if (start < 0) break;
    if (!isWhitespace(line[start + 2])) {
      from = start + 2;
      continue;
    }
    const anchorFrom = start + 3;
    const href = nextValidAnchor[anchorFrom];
    if (href >= n || href >= nextGreater[anchorFrom]) {
      from = start + 2;
      continue;
    }
    const anchor = validAnchor(href);
    if (anchor === undefined) {
      from = start + 2;
      continue;
    }
    stickers.push({
      imageUrl: line.slice(anchor.image.valueStart, anchor.image.valueEnd),
      target: line.slice(anchor.targetStart, anchor.targetEnd),
      end: anchor.image.end,
    });
    from = anchor.image.end;
  }
  return stickers;
}

/** Returns `value` with C0 and C1 control characters written as `\uXXXX`, so a README value cannot forge output lines. */
function printable(value: string): string {
  const chars: string[] = [];
  for (const char of value) {
    const code = char.codePointAt(0)!;
    chars.push(
      code <= 0x1f || (code >= 0x7f && code <= 0x9f)
        ? `\\u${code.toString(16).toUpperCase().padStart(4, "0")}`
        : char,
    );
  }
  return chars.join("");
}

/**
 * Checks the README sticker of a binding (STO-131, SRF-018). The function reads no file. `recordPath` and `reportPath`
 * are repository-relative POSIX paths. The result holds one failure for each broken `query`, image `url`, or link
 * target, in line order. A README with no sticker gives an empty result.
 */
export function stickerFailures(readme: string, recordPath: string, reportPath: string): string[] {
  const failures: string[] = [];
  const recordPattern = new RegExp(
    `^https://raw\\.githubusercontent\\.com/[^/?#]+/[^/?#]+/[^?#]+/${patternText(encodePath(recordPath))}$`,
  );
  const reportPattern = new RegExp(
    `^https://github\\.com/[^/?#]+/[^/?#]+/blob/[^?#]+/${patternText(encodePath(reportPath))}$`,
  );

  /** Checks one candidate sticker at `line`. `imageUrl` and `target` are the destinations as the README writes them. */
  const checkCandidate = (line: number, imageUrl: string, target: string) => {
    const sticker = stickerUrl(imageUrl);
    if (sticker === undefined) return;

    // Each broken member is a separate failure. A candidate stays a sticker when its query is wrong, so it cannot
    // hide a bad image URL or link target. Escape README values before interpolation: the checker writes one line
    // per failure, and decoded URL parameters can hold controls.
    if (sticker.query !== "$.badge") {
      failures.push(
        `[sticker] README.md:${line}: the badge query is ${sticker.query === null ? "no query" : printable(sticker.query)}, not $.badge (SRF-018)`,
      );
    }
    if (sticker.url === null || !recordPattern.test(sticker.url)) {
      failures.push(
        `[sticker] README.md:${line}: the badge reads ${sticker.url === null ? "no url" : printable(sticker.url)}, not the record ${printable(recordPath)} (SRF-018)`,
      );
    }
    if (!reportPattern.test(target)) {
      failures.push(
        `[sticker] README.md:${line}: the badge links to ${printable(target)}, not to the report path ${printable(reportPath)} (SRF-018)`,
      );
    }
  };

  // proseLines() splits on LF, so normalize CRLF first; a trailing CR would become part of a URL or a line tail.
  const text = readme.replaceAll("\r\n", "\n");
  for (const [number, line] of proseLines(text)) {
    const prose = withoutCode(line);
    for (const sticker of markdownStickers(prose)) {
      checkCandidate(number, sticker.imageUrl, sticker.target);
    }
    for (const sticker of htmlStickers(prose)) {
      // HTML escapes the ampersands between query parameters as &amp;. Decode both destinations before parsing.
      checkCandidate(number, sticker.imageUrl.replace(/&amp;/g, "&"), sticker.target.replace(/&amp;/g, "&"));
    }
  }
  return failures;
}

/** The members of a record of format 2 that the conformance report reads (STO-109). */
export interface ReportRecord extends BadgeRecord {
  pin: { sha256: string };
}

/** The statuses of a requirement in the record, in the order of the groups of the report (SRF-016). */
const STATUSES = ["implemented", "not-implemented", "not-offered"] as const;

/** The lines of a numbered Markdown list that holds `items`, or the line `None.` when `items` is empty. */
const numbered = (items: string[]) => (items.length === 0 ? "None." : items.map((item, i) => `${i + 1}. ${item}`).join("\n"));

/**
 * The text of the conformance report for `record` (STO-109). `index` is the requirement index of the pinned archive, and
 * `version` is the text of `VERSION` in that archive. The function reads no file, and the same arguments give the same
 * text, byte for byte: the binding checker writes this text and compares a committed report with it (STO-063, STO-064).
 * Each line ends with `\n`, and the text ends with one `\n`.
 *
 * A requirement links to its heading in the spec of its capability at the release tag of `version`. The anchor is the
 * github-slugger slug of the heading with each backtick removed, as anchors() in scripts/spec-markdown.ts computes it.
 * A status for an identifier that the index does not hold gets the identifier alone: [record-requirements] already
 * fails such a record (SRF-016).
 */
export function reportText(record: ReportRecord, index: RequirementIndex, version: string): string {
  const byId = new Map(index.requirements.map((r) => [r.id, r]));
  const tag = encodeURIComponent(version);
  const item = (id: string) => {
    const entry = byId.get(id);
    if (entry === undefined) return id;
    const anchor = new GithubSlugger().slug(`Requirement: ${id} ${entry.title}`.replace(/`/g, ""));
    return `[${id}](${STORE_URL}/blob/v${tag}/openspec/specs/${entry.capability}/spec.md#${anchor}) ${entry.title}`;
  };
  const blocks = [
    "# Conformance report",
    "This report restates the traceability record of this binding. It does not prove that the\n" +
      "binding ran the corpus. The binding checker of the [OSCAL bindings\n" +
      `contract](${STORE_URL}) writes this file with \`--write\`,\n` +
      "and fails when the file differs from the record. Do not edit this file.",
    "## Pin",
    `1. Spec artifact version: \`${version}\`\n2. Archive \`sha256\`: \`${record.pin.sha256}\``,
    "## Requirements",
  ];
  for (const status of STATUSES) {
    const ids = Object.keys(record.requirements)
      .filter((id) => record.requirements[id] === status)
      .sort();
    blocks.push(`### ${status} (${ids.length})`, numbered(ids.map(item)));
  }
  blocks.push("## Corpus");
  if (record.corpus === undefined) {
    blocks.push("The record has no corpus result.");
  } else {
    const { cases, failed, expected } = record.corpus;
    blocks.push(
      `1. Cases: ${cases}\n2. Failed cases: ${failed.length}\n3. Expected failures: ${expected.length}`,
      "### Failed cases",
      numbered(failed.map((id) => `\`${id}\``)),
      "### Expected failures",
      numbered(expected.map((id) => `\`${id}\``)),
    );
  }
  return `${blocks.join("\n\n")}\n`;
}

/**
 * Checks `record` against the JSON Schema `schema` and the requirement index `index` of the contract store. `files` holds the
 * main specs of the binding. `contractStorePrefixes` holds the prefixes of the contract store ledger. `corpusCases` holds
 * the case identifiers of the pinned corpus. `version` is the text of `VERSION` in the pinned spec artifact.
 */
export function checkRecord(
  record: unknown,
  schema: object,
  index: RequirementIndex,
  files: Files,
  contractStorePrefixes: Set<string>,
  corpusCases: string[],
  version: string,
): string[] {
  const failures: string[] = [];

  // record-format: a record of format 1 gets one failure that names the way to format 2, not the schema errors.
  if ((record as { format?: unknown } | null)?.format === 1) {
    return [
      "[record-format] the record has format 1, and this spec artifact reads format 2. Run templates/binding/bin/install.sh " +
        "of release 0.13.0+oscal.1.2.3 once, with --archive and --sha256 of that archive: it moves the record to format 2 and keeps its operations. " +
        "Then move the pin to this spec artifact.",
    ];
  }

  // record-schema: the record conforms to the JSON Schema of the contract store (STO-054). The other rules need its shape.
  const validate = new Ajv({ allErrors: true, strict: true }).compile(schema);
  if (!validate(record)) {
    for (const error of validate.errors ?? []) {
      failures.push(`[record-schema] ${error.instancePath || "/"} ${error.message}.`);
    }
    return failures;
  }
  const entries = (record as { operations: Entry[] }).operations;
  const data = record as BadgeRecord;

  // record-contract: each contract identifier names a requirement of the pinned index (SRF-016).
  const indexed = new Set(index.requirements.map((r) => r.id));
  for (const entry of entries) {
    for (const id of entry.requirements ?? []) {
      if (!indexed.has(id)) {
        failures.push(`[record-contract] ${entry.name}: ${id} is not in the requirement index of the contract store.`);
      }
    }
  }

  // record-local: each binding-local identifier names a live requirement of the binding (SRF-003), and its prefix is
  // not a contract store prefix (SRF-010).
  const local = new Set<string>();
  for (const [file, text] of Object.entries(files)) {
    if (!SPEC_PATH.test(file)) continue;
    for (const heading of parseSpec(file, text).headings) {
      if (heading.kind === "requirement" && heading.id) local.add(heading.id);
    }
  }
  for (const entry of entries) {
    const id = entry["binding-local"];
    if (id === undefined) continue;
    if (contractStorePrefixes.has(id.split("-")[0])) {
      failures.push(`[record-local] ${entry.name}: ${id} uses a prefix of the contract store.`);
    } else if (!local.has(canonical(id)!)) {
      failures.push(`[record-local] ${entry.name}: ${id} names no requirement in the main specs of the binding.`);
    }
  }

  // record-duplicate: each operation name is in one entry only (SRF-003).
  const seen = new Map<string, number>();
  for (const entry of entries) seen.set(entry.name, (seen.get(entry.name) ?? 0) + 1);
  for (const [name, count] of seen) {
    if (count > 1) failures.push(`[record-duplicate] operation ${name} is in ${count} entries.`);
  }

  // record-requirements: one status for each requirement of the index, and for no other identifier. Only a conditional
  // requirement has the status not-offered, and an operation entry cites only implemented requirements (SRF-016).
  for (const id of indexed) {
    if (data.requirements[id] === undefined) failures.push(`[record-requirements] ${id} has no status in requirements.`);
  }
  for (const id of Object.keys(data.requirements)) {
    if (!indexed.has(id)) failures.push(`[record-requirements] ${id} has a status, and it is not in the requirement index of the contract store.`);
  }
  const conditionalIds = new Set(index.requirements.filter((r) => r.conditional === true).map((r) => r.id));
  for (const [id, status] of Object.entries(data.requirements)) {
    if (status === "not-offered" && indexed.has(id) && !conditionalIds.has(id)) {
      failures.push(`[record-requirements] ${id} has the status not-offered, and the requirement index does not mark it conditional.`);
    }
  }
  // The record itself can show that the binding offers a feature. The member evaluator names a copy of the evaluator
  // (SRF-020) or, for Go, the module version of the evaluator (SRF-023, SRF-024). A cited YAML requirement names a YAML operation, so each YAML requirement applies (YML-001), except
  // YML-007: typed YAML parsers are optional for a binding that offers YAML.
  const evaluator = (record as { evaluator?: { language?: unknown } }).evaluator;
  if ((evaluator?.language === "javascript" || evaluator?.language === "python") && data.requirements["SRF-020"] === "not-offered") {
    failures.push("[record-requirements] SRF-020 has the status not-offered, and the record has the member evaluator.");
  }
  for (const id of ["SRF-023", "SRF-024"]) {
    if (evaluator?.language === "go" && data.requirements[id] === "not-offered") {
      failures.push(`[record-requirements] ${id} has the status not-offered, and the record has the member evaluator with the language go.`);
    }
  }
  const yaml = entries.find((entry) => entry.requirements?.some((id) => id.startsWith("YML-")));
  if (yaml) {
    for (const [id, status] of Object.entries(data.requirements)) {
      if (status === "not-offered" && id.startsWith("YML-") && id !== "YML-007" && conditionalIds.has(id)) {
        failures.push(`[record-requirements] ${id} has the status not-offered, and ${yaml.name} cites a YAML requirement (YML-001).`);
      }
    }
  }
  for (const entry of entries) {
    for (const id of entry.requirements ?? []) {
      const status = data.requirements[id];
      // A cited identifier with no status already has the failure above.
      if (status !== undefined && status !== "implemented") {
        failures.push(`[record-requirements] ${entry.name} cites ${id}, and its status is ${status}.`);
      }
    }
  }

  // record-corpus: the corpus result names only cases of the pinned corpus (SRF-019).
  if (data.corpus) {
    const cases = new Set(corpusCases);
    if (data.corpus.cases !== cases.size) {
      failures.push(`[record-corpus] corpus.cases is ${data.corpus.cases}, and the pinned corpus has ${cases.size} cases.`);
    }
    for (const member of ["failed", "expected"] as const) {
      for (const id of data.corpus[member]) {
        if (!cases.has(id)) failures.push(`[record-corpus] corpus.${member} holds ${id}, which is not a case of the pinned corpus.`);
      }
    }
    for (const id of data.corpus.failed) {
      if (data.corpus.expected.includes(id)) failures.push(`[record-corpus] ${id} is in corpus.failed and in corpus.expected.`);
    }
  }

  // record-badge: the committed badge is the text that the other members give (SRF-017). A write of the checker fixes it.
  const badge = badgeText(data, version);
  if ((record as { badge: string }).badge !== badge) {
    failures.push(`[record-badge] badge is "${(record as { badge: string }).badge}", and it must be "${badge}". Run the binding checker with --write.`);
  }

  return failures;
}

function selfTest(): number {
  const schema = JSON.parse(fs.readFileSync(RECORD_SCHEMA, "utf8"));
  const index: RequirementIndex = JSON.parse(fs.readFileSync(INDEX, "utf8"));
  const conditionalIds = index.requirements.filter((r) => r.conditional === true).map((r) => r.id);
  const store = storeSpecs(readRepository(process.cwd(), [LEDGER]), [])!;
  const contractStorePrefixes = new Set(store.ledger.prefixes.keys());
  const files: Files = {
    "openspec/specs/python-api/spec.md":
      "# python-api Specification\n\n## Purpose\nTest.\n\n## Requirements\n\n" +
      "### Requirement: PYB-001 Parse with a callback\n\nText.\n\n" +
      "#### Scenario: PYB-001.01 Callback gets the result\n\n- **WHEN** x\n- **THEN** y\n",
  };
  const cases = ["a", "b", "c", "d"];
  const version = "0.11.0+oscal.1.2.3";
  const statuses = (overrides: Record<string, string> = {}) => ({
    ...Object.fromEntries(index.requirements.map((r) => [r.id, "implemented"])),
    ...overrides,
  });
  /** A record with a status for each requirement of the index. The badge is the text that the other members give. */
  const make = (operations: unknown[], extra: Record<string, unknown> = {}, requirements: Record<string, unknown> = statuses()) => {
    const record: Record<string, unknown> = {
      format: 2,
      pin: { archive: "https://github.com/cairn-proofs/oscal-bindings-specs/releases/download/v0.11.0%2Boscal.1.2.3/oscal-bindings-specs-0.11.0%2Boscal.1.2.3.tar.gz", sha256: "a".repeat(64) },
      operations,
      requirements,
      ...extra,
    };
    record.badge = badgeText(record as unknown as BadgeRecord, version);
    return record;
  };
  const record = (...operations: unknown[]) => make(operations);
  const valid = record(
    { name: "parse_oscal", requirements: ["PRS-001"] },
    { name: "parse_with_callback", "binding-local": "PYB-001" },
  );

  let failed = 0;
  /** `expect` null: zero failures. Otherwise some failure starts with `[rule]` and contains `needle`. */
  const scenario = (name: string, data: unknown, expect: { rule: string; needle: string } | null) => {
    const out = checkRecord(data, schema, index, files, contractStorePrefixes, cases, version);
    const ok =
      expect === null
        ? out.length === 0
        : out.some((line) => line.startsWith(`[${expect.rule}]`) && line.includes(expect.needle));
    if (!ok) failed++;
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `\n      ${JSON.stringify(out)}`}`);
  };
  const check = (name: string, ok: boolean, detail: unknown) => {
    if (!ok) failed++;
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `\n      ${JSON.stringify(detail)}`}`);
  };

  console.log("## traceability record");
  scenario(
    "STO-057.01 an entry with both kinds of identifier fails the JSON Schema",
    record({ name: "f", requirements: ["PRS-001"], "binding-local": "PYB-001" }),
    { rule: "record-schema", needle: "/operations/0" },
  );
  const retired = record({ name: "build_model", requirements: ["MDL-004"] });
  scenario("STO-057.02 the retired contract identifier MDL-004 fails", retired, {
    rule: "record-contract",
    needle: "MDL-004",
  });
  scenario("SRF-016.08 the retired requirement YML-011 does not resolve in the index", record({ name: "read_yaml", requirements: ["YML-011"] }), {
    rule: "record-contract",
    needle: "YML-011 is not in the requirement index",
  });
  scenario(
    "record-contract: the requirement STO-053, which the contract store implements, does not resolve in the index",
    record({ name: "f", requirements: ["STO-053"] }),
    { rule: "record-contract", needle: "STO-053 is not in the requirement index" },
  );
  scenario(
    "STO-057.03 the binding-local identifier PYB-009 with no heading fails",
    record({ name: "f", "binding-local": "PYB-009" }),
    { rule: "record-local", needle: "PYB-009 names no requirement" },
  );
  scenario(
    "STO-057.04 an operation name in two entries fails",
    record({ name: "parse_oscal", requirements: ["PRS-001"] }, { name: "parse_oscal", requirements: ["PRS-003"] }),
    { rule: "record-duplicate", needle: "operation parse_oscal" },
  );
  scenario("STO-057.05 a record with PRS-001 and the live binding-local PYB-001 passes", valid, null);
  scenario("record-contract: the live requirement PRS-001 resolves in the index", valid, null);
  scenario(
    "record-local: a binding-local identifier with a contract store prefix fails",
    record({ name: "f", "binding-local": "PRS-101" }),
    { rule: "record-local", needle: "PRS-101 uses a prefix of the contract store" },
  );
  scenario("record-schema: an empty record passes", record(), null);
  scenario(
    "SRF-020.01 a record that names the copy of the evaluator passes",
    make([], { evaluator: { language: "python", path: "src/oscal/evaluator" } }),
    null,
  );
  scenario("SRF-020.02 a member evaluator without a path fails the JSON Schema", make([], { evaluator: { language: "python" } }), {
    rule: "record-schema",
    needle: "/evaluator",
  });
  scenario(
    "SRF-020: a member evaluator with another language fails the JSON Schema",
    make([], { evaluator: { language: "java", path: "internal/evaluator" } }),
    { rule: "record-schema", needle: "/evaluator" },
  );
  scenario("SRF-023.01 a record that names the module version of the evaluator passes", make([], { evaluator: { language: "go", version: "v0.14.0" } }), null);
  scenario("SRF-023.02 a Go member with a path fails the JSON Schema", make([], { evaluator: { language: "go", version: "v0.14.0", path: "internal/evaluator" } }), {
    rule: "record-schema",
    needle: "/evaluator",
  });
  scenario("SRF-023.03 a Go member without a version fails the JSON Schema", make([], { evaluator: { language: "go" } }), {
    rule: "record-schema",
    needle: "/evaluator",
  });

  scenario("STO-108.02 a record that names another report path passes", make([], { report: "doc/conformance.md" }), null);
  scenario("STO-108.03 a report path with another file name fails the JSON Schema", make([], { report: "docs/report.md" }), {
    rule: "record-schema",
    needle: "/report",
  });
  scenario("STO-108.04 a report path outside the repository fails the JSON Schema", make([], { report: "../conformance.md" }), {
    rule: "record-schema",
    needle: "/report",
  });
  scenario("STO-108.06 a report path in the .git directory fails the JSON Schema", make([], { report: ".git/conformance.md" }), {
    rule: "record-schema",
    needle: "/report",
  });
  scenario("STO-108.07 a report path with a line break fails the JSON Schema", make([], { report: "docs/conformance.md\n" }), {
    rule: "record-schema",
    needle: "/report",
  });
  {
    const accepted = ["conformance.md", "docs/conformance.md", "..vendor/conformance.md", "docs/claims#2026/conformance.md", "docs/.github/conformance.md", "docs/a.git/conformance.md"];
    const rejected = ["/conformance.md", "a/./conformance.md", "a/../conformance.md", "a//conformance.md", "a\\b/conformance.md", "xconformance.md", "", ".git/conformance.md", "a/.GIT/conformance.md", "docs/conformance.md\n", "do\nc/conformance.md"];
    const outcome = (report: string) => checkRecord(make([], { report }), schema, index, files, contractStorePrefixes, cases, version).length === 0;
    check(
      "the pattern of report accepts a relative path and rejects an absolute path, a dot segment, an empty segment, a backslash, a .git segment and a line break",
      accepted.every(outcome) && rejected.every((report) => !outcome(report)),
      { accepted: accepted.filter((r) => !outcome(r)), rejected: rejected.filter(outcome) },
    );
  }

  console.log("\n## requirement statuses");
  {
    // SRF-016.01: a record passes with one status for each requirement of the index, and fails with one fewer.
    const all = checkRecord(valid, schema, index, files, contractStorePrefixes, cases, version);
    const [first, ...others] = index.requirements.map((r) => r.id);
    const fewer = make([], {}, Object.fromEntries(others.map((id) => [id, "implemented"])));
    const short = checkRecord(fewer, schema, index, files, contractStorePrefixes, cases, version);
    check(
      "SRF-016.01 the record holds one status for each requirement of the index",
      Object.keys(valid.requirements as object).length === index.requirements.length && all.length === 0 && short.some((f) => f.includes(`${first} has no status`)),
      { all, short },
    );
  }
  scenario("a record with every status passes", valid, null);
  scenario("a record of format 1 gets one failure that names the install script", { format: 1, operations: [] }, { rule: "record-format", needle: "0.13.0+oscal.1.2.3" });
  {
    const out = checkRecord({ format: 1, operations: [] }, schema, index, files, contractStorePrefixes, cases, version);
    check(
      "a record of format 1 gets exactly one failure that names the migration release and the next step",
      out.length === 1 &&
        out[0].startsWith("[record-format]") &&
        out[0].includes("of release 0.13.0+oscal.1.2.3 once, with --archive and --sha256 of that archive") &&
        out[0].endsWith("Then move the pin to this spec artifact."),
      out,
    );
  }
  {
    const { "PRS-001": _dropped, ...rest } = statuses();
    scenario("STO-064.04 a missing status fails and names PRS-001", make([], {}, rest), {
      rule: "record-requirements",
      needle: "PRS-001 has no status",
    });
  }
  scenario("SRF-016.02 a status for STO-053, which the index does not hold, fails", make([], {}, statuses({ "STO-053": "implemented" })), {
    rule: "record-requirements",
    needle: "STO-053 has a status",
  });
  scenario(
    "SRF-016.03 a cited requirement with the status not-implemented fails",
    make([{ name: "parse_oscal", requirements: ["PRS-001"] }], {}, statuses({ "PRS-001": "not-implemented" })),
    { rule: "record-requirements", needle: "parse_oscal cites PRS-001" },
  );

  {
    scenario(
      "SRF-016.04 a conditional requirement with the status not-offered passes",
      make([], {}, statuses({ "REF-012": "not-offered" })),
      null,
    );
    scenario(
      "SRF-016.05 a requirement that is not conditional with the status not-offered fails",
      make([], {}, statuses({ "PRS-001": "not-offered" })),
      { rule: "record-requirements", needle: "PRS-001 has the status not-offered" },
    );
    scenario(
      "STO-064.05 the status not-offered of PRS-001 fails and names PRS-001",
      make([], {}, statuses({ "PRS-001": "not-offered" })),
      { rule: "record-requirements", needle: "PRS-001 has the status not-offered, and the requirement index does not mark it conditional" },
    );
    scenario(
      "a cited requirement with the status not-offered fails",
      make([{ name: "resolve", requirements: ["REF-012"] }], {}, statuses({ "REF-012": "not-offered" })),
      { rule: "record-requirements", needle: "resolve cites REF-012, and its status is not-offered." },
    );
    scenario(
      "SRF-017.07 a binding that offers no optional feature passes",
      make([], {}, statuses(Object.fromEntries(conditionalIds.map((id) => [id, "not-offered"])))),
      null,
    );
    scenario(
      "a record with a copy member evaluator and SRF-020 not-offered fails",
      make([], { evaluator: { language: "python", path: "src/oscal/evaluator" } }, statuses({ "SRF-020": "not-offered" })),
      { rule: "record-requirements", needle: "SRF-020 has the status not-offered, and the record has the member evaluator" },
    );
    scenario(
      "a record with a Go member evaluator and SRF-023 not-offered fails",
      make([], { evaluator: { language: "go", version: "v0.14.0" } }, statuses({ "SRF-023": "not-offered" })),
      { rule: "record-requirements", needle: "SRF-023 has the status not-offered, and the record has the member evaluator" },
    );
    scenario(
      "a record with a Go member evaluator and SRF-024 not-offered fails",
      make([], { evaluator: { language: "go", version: "v0.14.0" } }, statuses({ "SRF-024": "not-offered" })),
      { rule: "record-requirements", needle: "SRF-024 has the status not-offered, and the record has the member evaluator" },
    );
    scenario(
      "a record with a Go member evaluator and SRF-020 not-offered passes",
      make([], { evaluator: { language: "go", version: "v0.14.0" } }, statuses({ "SRF-020": "not-offered" })),
      null,
    );
    const yamlOperation = [{ name: "parse_oscal_yaml", requirements: ["YML-005"] }];
    scenario(
      "a YAML operation with an uncited YAML requirement not-offered fails",
      make(yamlOperation, {}, statuses({ "YML-002": "not-offered" })),
      { rule: "record-requirements", needle: "YML-002 has the status not-offered, and parse_oscal_yaml cites a YAML requirement" },
    );
    scenario(
      "a YAML operation with no typed parser passes with YML-007 not-offered",
      make(yamlOperation, {}, statuses({ "YML-007": "not-offered" })),
      null,
    );
    check(
      "the index marks a requirement of each optional feature",
      ["REF-012", "SRF-020", "SRF-023", "YML-007"].every((id) => conditionalIds.includes(id)) && !conditionalIds.includes("YML-001") && !conditionalIds.includes("PRS-001"),
      conditionalIds,
    );
  }

  console.log("\n## corpus result");
  const corpus = (value: unknown) => make([], { corpus: value });
  scenario("a corpus result of the pinned corpus passes", corpus({ cases: 4, failed: ["a"], expected: ["b"] }), null);
  scenario("SRF-019.01 a count of another corpus fails", corpus({ cases: 3, failed: [], expected: [] }), {
    rule: "record-corpus",
    needle: "corpus.cases is 3",
  });
  scenario("STO-064.02 a count of another corpus fails and names corpus.cases", corpus({ cases: 5, failed: [], expected: [] }), {
    rule: "record-corpus",
    needle: "corpus.cases",
  });
  scenario("SRF-019.02 an identifier that is not a case fails", corpus({ cases: 4, failed: ["z"], expected: [] }), {
    rule: "record-corpus",
    needle: "corpus.failed holds z",
  });
  scenario("STO-064.03 an identifier that is not a case fails and names it", corpus({ cases: 4, failed: [], expected: ["z"] }), {
    rule: "record-corpus",
    needle: "corpus.expected holds z",
  });
  scenario("SRF-019.03 a case in failed and in expected fails", corpus({ cases: 4, failed: ["a"], expected: ["a"] }), {
    rule: "record-corpus",
    needle: "a is in corpus.failed and in corpus.expected",
  });

  console.log("\n## badge");
  const synthetic = (implemented: number, total: number, corpusResult?: BadgeRecord["corpus"]): BadgeRecord => ({
    requirements: Object.fromEntries(
      Array.from({ length: total }, (_, i) => [`PRS-${String(i + 1).padStart(3, "0")}`, i < implemented ? "implemented" : "not-implemented"]),
    ),
    corpus: corpusResult,
  });
  const badgeOf = (data: BadgeRecord) => badgeText(data, "0.8.0+oscal.1.2.3");
  const failing = (n: number) => Array.from({ length: n }, (_, i) => `f${i}`);
  check(
    "SRF-017.01 a badge with both shares",
    badgeOf(synthetic(90, 100, { cases: 200, failed: failing(2), expected: [] })) === "0.8.0+oscal.1.2.3 | 90% implemented | 99% pass",
    badgeOf(synthetic(90, 100, { cases: 200, failed: failing(2), expected: [] })),
  );
  check("SRF-017.02 a badge without a corpus result ends after implemented", badgeOf(synthetic(90, 100)) === "0.8.0+oscal.1.2.3 | 90% implemented", badgeOf(synthetic(90, 100)));
  check(
    "SRF-017.03 expected failures leave the pass share and stay visible",
    badgeOf(synthetic(100, 100, { cases: 200, failed: [], expected: failing(4) })).endsWith(" | 100% pass (4 expected failures)"),
    badgeOf(synthetic(100, 100, { cases: 200, failed: [], expected: failing(4) })),
  );
  {
    // 199 of 200 is 99.5%: rounding to nearest would give 100%, so these values tell floor from round.
    const implemented = badgeOf(synthetic(199, 200));
    const pass = badgeOf(synthetic(200, 200, { cases: 200, failed: failing(1), expected: [] }));
    check(
      "SRF-017.04 a share rounds down",
      implemented.includes("| 99% implemented") && !implemented.includes("100%") && pass.endsWith("| 99% pass"),
      { implemented, pass },
    );
  }
  {
    const statusesOf = (counts: Record<string, number>): BadgeRecord => ({
      requirements: Object.fromEntries(
        Object.entries(counts).flatMap(([status, n]) => Array.from({ length: n }, (_, i) => [`${status}-${i}`, status])),
      ),
    });
    const mixed = badgeOf(statusesOf({ implemented: 95, "not-offered": 3, "not-implemented": 2 }));
    check("SRF-017.06 not-offered statuses leave the implemented share", mixed === "0.8.0+oscal.1.2.3 | 97% implemented", mixed);
    const everyOptionalOmitted = badgeOf({
      requirements: Object.fromEntries(index.requirements.map((r) => [r.id, conditionalIds.includes(r.id) ? "not-offered" : "implemented"])),
    });
    check("SRF-017.07 a binding that offers no optional feature shows 100% implemented", everyOptionalOmitted === "0.8.0+oscal.1.2.3 | 100% implemented", everyOptionalOmitted);
    const onlyOmitted = badgeOf(statusesOf({ "not-offered": 3 }));
    check("a record with only not-offered statuses has the implemented share 0", onlyOmitted === "0.8.0+oscal.1.2.3 | 0% implemented", onlyOmitted);
  }
  check("SRF-017.05 a record with no status has the implemented share 0", badgeOf(synthetic(0, 0)) === "0.8.0+oscal.1.2.3 | 0% implemented", badgeOf(synthetic(0, 0)));
  check(
    "the pass share is 100 when every case is expected",
    badgeOf(synthetic(1, 1, { cases: 2, failed: [], expected: failing(2) })).includes("| 100% pass (2 expected failures)"),
    badgeOf(synthetic(1, 1, { cases: 2, failed: [], expected: failing(2) })),
  );
  {
    // The badge takes the version of the pinned spec artifact, so a record that a pin move left behind fails.
    const out = checkRecord(valid, schema, index, files, contractStorePrefixes, cases, "0.12.0+oscal.1.2.3");
    check(
      "the badge holds VERSION of the pinned spec artifact, so a badge of another version fails",
      out.length === 1 && out[0].startsWith("[record-badge]") && out[0].includes('must be "0.12.0+oscal.1.2.3 |'),
      out,
    );
  }
  scenario("STO-064.01 a stale badge fails and names badge", { ...valid, badge: "0.11.0+oscal.1.2.3 | 1% implemented" }, {
    rule: "record-badge",
    needle: "badge is",
  });

  console.log("\n## conformance report");
  {
    const reportVersion = "0.14.0+oscal.1.2.3";
    const sha = "b".repeat(64);
    const report = (requirements: Record<string, string>, corpusResult?: BadgeRecord["corpus"], idx: RequirementIndex = index) =>
      reportText({ pin: { sha256: sha }, requirements, corpus: corpusResult }, idx, reportVersion);
    const flat = (text: string) => text.replace(/\s+/g, " ");
    /** The text of the group `### <status> (` of `text`, up to the next heading. */
    const group = (text: string, status: string) => {
      const start = text.indexOf(`### ${status} (`);
      return start < 0 ? "" : text.slice(start, text.indexOf("\n#", start + 1));
    };
    const prs1 =
      "https://github.com/cairn-proofs/oscal-bindings-specs/blob/v0.14.0%2Boscal.1.2.3/openspec/specs/document-parsing/spec.md#requirement-prs-001-parse-an-oscal-document-from-text-or-bytes";

    const pin = report({});
    check(
      "STO-109.01 the report states the version and the hash of the pin",
      pin.includes("Spec artifact version: `0.14.0+oscal.1.2.3`") && pin.includes(`Archive \`sha256\`: \`${sha}\``),
      pin,
    );
    const linked = report({ "PRS-001": "implemented" });
    check(
      "STO-109.02 a requirement links to its text at the tag of the pinned version",
      group(linked, "implemented").includes(`1. [PRS-001](${prs1}) Parse an OSCAL document from text or bytes`),
      group(linked, "implemented"),
    );
    {
      const grouped = report({ "PRS-001": "implemented", "PRS-002": "not-implemented", "REF-012": "not-offered" });
      const each = (status: string, id: string) => group(grouped, status).includes(`[${id}](`) && (grouped.match(new RegExp(`\\[${id}\\]\\(`, "g")) ?? []).length === 1;
      check(
        "STO-109.03 the report lists each requirement once, in the group of its status",
        each("implemented", "PRS-001") && each("not-implemented", "PRS-002") && each("not-offered", "REF-012"),
        grouped,
      );
    }
    {
      const result = report({}, { cases: 580, failed: ["parse/a", "parse/b"], expected: ["parse/c"] });
      const failedGroup = result.slice(result.indexOf("### Failed cases"), result.indexOf("### Expected failures"));
      check(
        "STO-109.04 the report states the number of cases, each failed case and each expected failure",
        result.includes("1. Cases: 580\n2. Failed cases: 2\n3. Expected failures: 1") &&
          failedGroup.includes("1. `parse/a`\n2. `parse/b`") &&
          result.slice(result.indexOf("### Expected failures")).includes("1. `parse/c`"),
        result,
      );
    }
    {
      const none = report({ "PRS-001": "implemented" });
      check(
        "STO-109.05 a record without a corpus result gives a report that says so",
        none.endsWith("## Corpus\n\nThe record has no corpus result.\n") && !none.includes("### Failed cases"),
        none,
      );
    }
    {
      const text = flat(pin);
      check(
        "STO-109.06 the report states its limit and links to the contract store",
        text.includes("restates the traceability record of this binding. It does not prove that the binding ran the corpus.") &&
          text.includes("[OSCAL bindings contract](https://github.com/cairn-proofs/oscal-bindings-specs)"),
        text,
      );
    }
    {
      const empty = report({ "PRS-001": "implemented" });
      check(
        "STO-109.07 an empty group says so",
        empty.includes("### not-offered (0)\n\nNone.\n") && empty.includes("### not-implemented (0)\n\nNone.\n"),
        empty,
      );
    }
    {
      // Decision 8 of link-badge-to-conformance-report: ascending order, and an identifier that the index does not hold.
      const ids = (text: string) => [...text.matchAll(/^\d+\. \[?([A-Z]{2,5}-\d{3})/gm)].map((m) => m[1]);
      const forward = report({ "REF-001": "implemented", "PRS-003": "implemented", "PRS-001": "implemented", "STO-053": "implemented" });
      const backward = report({ "STO-053": "implemented", "PRS-001": "implemented", "PRS-003": "implemented", "REF-001": "implemented" });
      check(
        "the report lists the requirements of a group in ascending order, and the order of the record changes nothing",
        forward === backward && ids(forward).join() === "PRS-001,PRS-003,REF-001,STO-053" && group(forward, "implemented").includes("\n4. STO-053\n"),
        forward,
      );
    }
    {
      const text = report({}, { cases: 3, failed: [], expected: [] });
      check(
        "the report ends with one newline, holds no carriage return and is the same text on a second run",
        text.endsWith("\n") && !text.endsWith("\n\n") && !text.includes("\r") && text === report({}, { cases: 3, failed: [], expected: [] }),
        text,
      );
    }
    {
      // docs/sticker.md tells a binding to percent-encode each segment of the report path. Its examples must be the output
      // of that rule, and the rule must encode the parentheses that end a Markdown link destination.
      const sticker = fs.readFileSync("docs/sticker.md", "utf8");
      const rule = 'report.split("/").map((s) => encodeURIComponent(s).replace(/[()]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase())).join("/")';
      const encode = (report: string) =>
        report.split("/").map((s) => encodeURIComponent(s).replace(/[()]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase())).join("/");
      const examples: [string, string][] = [
        ["docs/claims#2026/conformance.md", "docs/claims%232026/conformance.md"],
        ["docs/a)b/conformance.md", "docs/a%29b/conformance.md"],
      ];
      check(
        "the sticker examples of an encoded report path are the percent-encoding of each segment, with the parentheses encoded",
        sticker.includes(`\`${rule}\``) && examples.every(([example, encoded]) => encode(example) === encoded && sticker.includes(`\`${example}\``) && sticker.includes(`\`${encoded}\``)),
        examples.map(([example]) => encode(example)),
      );
    }
    {
      // The links hold the slug that anchors() computes from the heading of the committed spec of the capability.
      const all = report(Object.fromEntries(index.requirements.map((r) => [r.id, "implemented"])));
      const links = [...all.matchAll(/\]\(https:\/\/github\.com\/cairn-proofs\/oscal-bindings-specs\/blob\/[^/]+\/openspec\/specs\/([^/]+)\/spec\.md#([^)]+)\)/g)];
      const known = new Map<string, Set<string>>();
      const missing = links.filter(([, capability, anchor]) => {
        if (!known.has(capability)) known.set(capability, anchors(fs.readFileSync(`openspec/specs/${capability}/spec.md`, "utf8")));
        return !known.get(capability)!.has(anchor);
      });
      check(
        "each anchor of the report is the anchor of a heading in the committed spec of its capability",
        links.length === index.requirements.length && missing.length === 0,
        { links: links.length, requirements: index.requirements.length, missing: missing.map((m) => m[0]) },
      );
    }
  }

  console.log("\n## README sticker");
  {
    const recordPath = "openspec/traceability.json";
    const reportPath = DEFAULT_REPORT;
    const storeLink = "https://github.com/cairn-proofs/oscal-bindings-specs";

    /** The image URL of a candidate sticker. `null` omits the query parameter. */
    const imageUrl = (urlPath = recordPath, query: string | null = "$.badge", label = "oscal-bindings-specs") =>
      `https://img.shields.io/badge/dynamic/json?url=${encodeURIComponent(
        `https://raw.githubusercontent.com/example/oscal-py/main/${encodePath(urlPath)}`,
      )}${query === null ? "" : `&query=${encodeURIComponent(query)}`}&label=${encodeURIComponent(label)}`;

    /** The report link of the example binding for a repository-relative report path. */
    const reportLink = (path = reportPath) => `https://github.com/example/oscal-py/blob/main/${encodePath(path)}`;

    /** User and system CPU milliseconds that `run` uses. CPU time keeps the scaling regression tests stable under load. */
    const cpuMs = (run: () => void) => {
      const start = process.cpuUsage();
      run();
      const used = process.cpuUsage(start);
      return (used.user + used.system) / 1000;
    };

    /** A Markdown image link. Optional titles test the link forms that D4 accepts. */
    const markdownSticker = (
      urlPath = recordPath,
      query: string | null = "$.badge",
      link = reportLink(),
      label = "oscal-bindings-specs",
      imageTitle = "",
      linkTitle = "",
    ) =>
      `[![oscal-bindings-specs](${imageUrl(urlPath, query, label)}${imageTitle === "" ? "" : ` "${imageTitle}"`})]` +
      `(${link}${linkTitle === "" ? "" : ` "${linkTitle}"`})`;

    const otherLabel = markdownSticker(recordPath, "$.badge", reportLink(), "another-label");
    check(
      "STO-131.02 a README with a Shields badge of another label has no sticker",
      stickerFailures(otherLabel, recordPath, reportPath).length === 0,
      otherLabel,
    );

    const store = stickerFailures(markdownSticker(recordPath, "$.badge", storeLink), recordPath, reportPath);
    check(
      "STO-131.03 a sticker that links to the contract store fails and names README and the link",
      store.length === 1 && store[0].startsWith(`[sticker] README.md:1: the badge links to ${storeLink}`),
      store,
    );

    const documented = fs
      .readFileSync("docs/sticker.md", "utf8")
      .split("\n")
      .find((line) => line.trimStart().startsWith("[![oscal-bindings-specs](https://img.shields.io/"))
      ?.trim()
      .replaceAll("<owner>", "example")
      .replaceAll("<repo>", "oscal-py")
      .replaceAll("<branch>", "main");
    check(
      "STO-131.04 the sticker of docs/sticker.md passes with its placeholders filled",
      documented !== undefined && stickerFailures(documented, recordPath, reportPath).length === 0,
      documented,
    );

    const encodedReport = "docs/claims#2026/conformance.md";
    const encoded = stickerFailures(markdownSticker(recordPath, "$.badge", reportLink(encodedReport)), recordPath, encodedReport);
    const unencoded = stickerFailures(
      markdownSticker(recordPath, "$.badge", `https://github.com/example/oscal-py/blob/main/${encodedReport}`),
      recordPath,
      encodedReport,
    );
    check(
      "STO-131.05 an encoded report path passes and an unencoded path fails",
      encoded.length === 0 && unencoded.length === 1 && unencoded[0].includes("the badge links to"),
      { encoded, unencoded },
    );

    const otherFile = stickerFailures(markdownSticker("spec-pin.json"), recordPath, reportPath);
    check(
      "STO-131.06 a sticker that reads another file fails and names the url",
      otherFile.length === 1 &&
        otherFile[0].includes("the badge reads https://raw.githubusercontent.com/example/oscal-py/main/spec-pin.json") &&
        otherFile[0].includes("not the record openspec/traceability.json"),
      otherFile,
    );

    const imageOnly = `![oscal-bindings-specs](${imageUrl()})`;
    check(
      "STO-131.07 an image of the sticker without a link is not checked",
      stickerFailures(imageOnly, recordPath, reportPath).length === 0,
      imageOnly,
    );

    const fenced = `\`\`\`markdown\n${markdownSticker(recordPath, "$.badge", storeLink)}\n\`\`\`\n`;
    check(
      "STO-131.08 a sticker in a fenced code block is not checked",
      stickerFailures(fenced, recordPath, reportPath).length === 0,
      fenced,
    );

    const otherRecord = "meta/record.json";
    const moved = stickerFailures(markdownSticker(otherRecord), otherRecord, reportPath);
    check("STO-131.09 a record at another path matches the image url", moved.length === 0, moved);

    const otherQuery = stickerFailures(markdownSticker(recordPath, "$.other"), recordPath, reportPath);
    const noQuery = stickerFailures(markdownSticker(recordPath, null), recordPath, reportPath);
    check(
      "STO-131.10 another query or no query fails and names the query",
      otherQuery.length === 1 &&
        otherQuery[0].includes("the badge query is $.other") &&
        noQuery.length === 1 &&
        noQuery[0].includes("the badge query is no query"),
      { otherQuery, noQuery },
    );

    const htmlStore = `<a href="${storeLink}"><img src="${imageUrl()}"></a>`;
    const htmlStoreOut = stickerFailures(htmlStore, recordPath, reportPath);
    check(
      "STO-131.11 an HTML sticker that links to the contract store fails",
      htmlStoreOut.length === 1 && htmlStoreOut[0].startsWith(`[sticker] README.md:1: the badge links to ${storeLink}`),
      htmlStoreOut,
    );

    const htmlReport = `<a href="${reportLink()}"><img src="${imageUrl().replace(/&/g, "&amp;")}"></a>`;
    const htmlReportOut = stickerFailures(htmlReport, recordPath, reportPath);
    check(
      "STO-131.12 an HTML sticker with escaped ampersands and a report link passes",
      htmlReportOut.length === 0,
      htmlReportOut,
    );

    const titled = markdownSticker(recordPath, "$.badge", reportLink(), "oscal-bindings-specs", "badge", "report");
    check("STO-131: a sticker with a link title passes", stickerFailures(titled, recordPath, reportPath).length === 0, titled);

    const crlf = `A binding.\r\n${markdownSticker()}\r\n`;
    check("STO-131: a README with CRLF line endings passes", stickerFailures(crlf, recordPath, reportPath).length === 0, crlf);

    const inline = `The wrong sticker: \`${markdownSticker(recordPath, "$.badge", storeLink)}\`.`;
    check(
      "STO-131: a sticker in inline code is not checked",
      stickerFailures(inline, recordPath, reportPath).length === 0,
      inline,
    );

    const pathCases: Array<[string, string]> = [
      ["docs/claims#2026/conformance.md", "docs/claims%232026/conformance.md"],
      ["docs/a)b/(c).md", "docs/a%29b/%28c%29.md"],
      ["meta/a b/ü.json", "meta/a%20b/%C3%BC.json"],
    ];
    check(
      "STO-131: encodePath escapes each path segment",
      pathCases.every(([path, encoded]) => encodePath(path) === encoded),
      pathCases.map(([path]) => [path, encodePath(path)]),
    );

    const parameters =
      `url=${encodeURIComponent(`https://raw.githubusercontent.com/example/oscal-py/main/${encodePath(recordPath)}`)}` +
      "&query=%24.badge&label=oscal-bindings-specs";
    const otherDestinations = [
      "https://[",
      `http://img.shields.io/badge/dynamic/json?${parameters}`,
      `https://example.com/badge/dynamic/json?${parameters}`,
      `https://img.shields.io/badge/other?${parameters}`,
    ];
    check(
      "STO-131: only an HTTPS Shields dynamic JSON URL with the sticker label is a candidate",
      otherDestinations.every(
        (url) => stickerFailures(`[![x](${url})](${reportLink()})`, recordPath, reportPath).length === 0,
      ),
      otherDestinations,
    );

    const angle = `[![x]( <${imageUrl()}> "badge" )]( <${reportLink()}> "report" )`;
    check(
      "STO-131: Markdown angle destinations and surrounding whitespace pass",
      stickerFailures(angle, recordPath, reportPath).length === 0,
      angle,
    );

    const two = `${markdownSticker()} ${markdownSticker(recordPath, "$.other", storeLink)}`;
    const twoOut = stickerFailures(two, recordPath, reportPath);
    check(
      "STO-131: two stickers on one line are each checked",
      twoOut.length === 2 &&
        twoOut[0].startsWith("[sticker] README.md:1: the badge query is $.other") &&
        twoOut[1].startsWith(`[sticker] README.md:1: the badge links to ${storeLink}`),
      twoOut,
    );

    const htmlAttributes =
      `<a class="badge" href='${reportLink()}' data-x="1">` +
      `<img alt="badge" src='${imageUrl().replace(/&/g, "&amp;")}' width="80"></a>`;
    check(
      "STO-131: HTML attributes before href and src and single quotes pass",
      stickerFailures(htmlAttributes, recordPath, reportPath).length === 0,
      htmlAttributes,
    );

    // The prior backtracking patterns took quadratic time on these lines. CPU time and the growth ratio keep this
    // regression test independent of machine speed and of other checks that run at the same time.
    const markdownScan = (count: number) => {
      const line = "![".repeat(count);
      return cpuMs(() => {
        stickerFailures(line, recordPath, reportPath);
      });
    };
    const markdownSmall = markdownScan(50_000);
    const markdownLarge = markdownScan(100_000);
    const markdownRatio = markdownLarge / Math.max(markdownSmall, 1);
    check(
      "STO-131: adversarial Markdown candidate lines keep linear scan cost",
      markdownLarge < 2000 && markdownRatio < 3,
      { smallMs: markdownSmall, largeMs: markdownLarge, ratio: markdownRatio },
    );

    const htmlScan = (count: number) => {
      const line = "<a ".repeat(count);
      return cpuMs(() => {
        stickerFailures(line, recordPath, reportPath);
      });
    };
    const htmlSmall = htmlScan(50_000);
    const htmlLarge = htmlScan(100_000);
    const htmlRatio = htmlLarge / Math.max(htmlSmall, 1);
    check(
      "STO-131: adversarial HTML candidate lines keep linear scan cost",
      htmlLarge < 2000 && htmlRatio < 3,
      { smallMs: htmlSmall, largeMs: htmlLarge, ratio: htmlRatio },
    );

    const rawImageUrl = (url: string, query: string) =>
      `https://img.shields.io/badge/dynamic/json?url=${encodeURIComponent(url)}` +
      `&query=${encodeURIComponent(query)}&label=oscal-bindings-specs`;
    const hasControl = (value: string) =>
      [...value].some((char) => {
        const code = char.codePointAt(0)!;
        return code <= 0x1f || (code >= 0x7f && code <= 0x9f);
      });
    const control = "\n\u001b[31m\u0085";
    const escapedControl = "\\u000A\\u001B[31m\\u0085";
    const hostileUrl = `https://raw.githubusercontent.com/example/oscal-py/main/openspec/traceability.json${control}`;
    const hostileQuery = `$.other${control}`;
    const hostileTarget = `${reportLink()}\u001b[31m\u0085`;
    const hostileMarkdown = `[![x](${rawImageUrl(hostileUrl, hostileQuery)})](${hostileTarget})`;
    const markdownOut = stickerFailures(hostileMarkdown, recordPath, reportPath);
    const markdownEscaped =
      markdownOut.length === 3 &&
      markdownOut[0].includes(`the badge query is $.other${escapedControl}, not $.badge`) &&
      markdownOut[1].includes(`the badge reads https://raw.githubusercontent.com/example/oscal-py/main/openspec/traceability.json${escapedControl}, not the record`) &&
      markdownOut[2].includes(`the badge links to ${reportLink()}\\u001B[31m\\u0085, not to the report path`) &&
      markdownOut.every((failure) => !hasControl(failure));

    const htmlTarget = `${reportLink()}\u001b[31m\u0085`;
    const hostileHtml = `<a href="${htmlTarget}"><img src="${imageUrl().replace(/&/g, "&amp;")}"></a>`;
    const htmlOut = stickerFailures(hostileHtml, recordPath, reportPath);
    const htmlEscaped =
      htmlOut.length === 1 &&
      htmlOut[0].includes(`the badge links to ${reportLink()}\\u001B[31m\\u0085, not to the report path`) &&
      !hasControl(htmlOut[0]);

    const pathOut = stickerFailures(markdownSticker(), `${recordPath}\u001b[31m`, `${reportPath}\u0085`);
    const pathsEscaped =
      pathOut.length === 2 &&
      pathOut[0].includes(`not the record ${recordPath}\\u001B[31m`) &&
      pathOut[1].includes(`not to the report path ${reportPath}\\u0085`) &&
      pathOut.every((failure) => !hasControl(failure));
    check(
      "STO-131: control characters in sticker values are escaped",
      markdownEscaped && htmlEscaped && pathsEscaped,
      { markdownOut, htmlOut, pathOut },
    );
  }

  console.log(failed ? `\n${failed} FAILED` : "\nall traceability record scenarios pass");
  return failed ? 1 : 0;
}

if (process.argv[1] !== undefined && path.basename(process.argv[1]) === "traceability.ts") {
  if (process.argv.includes("--self-test")) process.exit(selfTest());
  console.error("usage: npx tsx scripts/traceability.ts --self-test");
  process.exit(2);
}
