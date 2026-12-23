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
 * The reference check for the datatype rules of the document-parsing capability (PRS-007, PRS-017, PRS-018, PRS-019,
 * PRS-028).
 * The corpus checker, the constraint scripts and the YAML reader register these four formats on their ajv instance, in
 * place of a format library. The contract does not require a binding to implement the rules this way (design.md of
 * the define-datatype-format-rules change, D2).
 *
 * 1. `uri`: a string that matches the production `URI` of RFC 3986.
 * 2. `uri-reference`: a string that matches the production `URI-reference` of RFC 3986.
 * 3. `email`: a string that holds no ASCII control character (U+0000 to U+001F, and U+007F).
 * 4. `date-time`: a string that matches the production `date-time` of RFC 3339.
 *
 * Each regular expression composes the productions of the ABNF in appendix A of RFC 3986. The script adds no
 * dependency. A library for this check would be another approximation.
 *
 * The script also holds the one correction of the vendored date patterns (PRS-028): `correctLeapYears` for a pattern
 * text, and `correctDatePatterns` for a parsed schema. The vendored files stay as NIST wrote them.
 *
 *   npm run datatype-rules:self-test     run the self-test
 */
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

import { Ajv } from "ajv";
import type { RegExpEngine } from "ajv/dist/types/index.js";

// ---------------------------------------------------------------------------------------------------------------
// RFC 3986, appendix A. Each constant is the source of a regular expression without anchors or capture groups.

const ALPHA = "[A-Za-z]";
const DIGIT = "[0-9]";
const HEXDIG = "[0-9A-Fa-f]";
const UNRESERVED = "[A-Za-z0-9\\-._~]";
const SUB_DELIMS = "[!$&'()*+,;=]";
const PCT_ENCODED = `%${HEXDIG}${HEXDIG}`;

const PCHAR = `(?:${UNRESERVED}|${PCT_ENCODED}|${SUB_DELIMS}|[:@])`;
const SEGMENT = `${PCHAR}*`;
const SEGMENT_NZ = `${PCHAR}+`;
const SEGMENT_NZ_NC = `(?:${UNRESERVED}|${PCT_ENCODED}|${SUB_DELIMS}|@)+`;

const SCHEME = `${ALPHA}(?:${ALPHA}|${DIGIT}|[+\\-.])*`;
const USERINFO = `(?:${UNRESERVED}|${PCT_ENCODED}|${SUB_DELIMS}|:)*`;

const DEC_OCTET = `(?:25[0-5]|2[0-4]${DIGIT}|1${DIGIT}${DIGIT}|[1-9]${DIGIT}|${DIGIT})`;
const IPV4_ADDRESS = `${DEC_OCTET}\\.${DEC_OCTET}\\.${DEC_OCTET}\\.${DEC_OCTET}`;
const H16 = `${HEXDIG}{1,4}`;
const LS32 = `(?:${H16}:${H16}|${IPV4_ADDRESS})`;
/** `[ *n( h16 ":" ) h16 ]`: zero to n+1 groups before the "::". */
const before = (n: number) => `(?:(?:${H16}:){0,${n}}${H16})?`;
const IPV6_ADDRESS = [
  `(?:${H16}:){6}${LS32}`,
  `::(?:${H16}:){5}${LS32}`,
  `${before(0)}::(?:${H16}:){4}${LS32}`,
  `${before(1)}::(?:${H16}:){3}${LS32}`,
  `${before(2)}::(?:${H16}:){2}${LS32}`,
  `${before(3)}::${H16}:${LS32}`,
  `${before(4)}::${LS32}`,
  `${before(5)}::${H16}`,
  `${before(6)}::`,
]
  .map((alternative) => `(?:${alternative})`)
  .join("|");
const IPV_FUTURE = `v${HEXDIG}+\\.(?:${UNRESERVED}|${SUB_DELIMS}|:)+`;
const IP_LITERAL = `\\[(?:${IPV6_ADDRESS}|${IPV_FUTURE})\\]`;
const REG_NAME = `(?:${UNRESERVED}|${PCT_ENCODED}|${SUB_DELIMS})*`;
const HOST = `(?:${IP_LITERAL}|${IPV4_ADDRESS}|${REG_NAME})`;
const AUTHORITY = `(?:${USERINFO}@)?${HOST}(?::${DIGIT}*)?`;

const PATH_ABEMPTY = `(?:/${SEGMENT})*`;
const PATH_ABSOLUTE = `/(?:${SEGMENT_NZ}(?:/${SEGMENT})*)?`;
const PATH_NOSCHEME = `${SEGMENT_NZ_NC}(?:/${SEGMENT})*`;
const PATH_ROOTLESS = `${SEGMENT_NZ}(?:/${SEGMENT})*`;

const QUERY = `(?:${PCHAR}|[/?])*`;
const FRAGMENT = QUERY;

const HIER_PART = `(?://${AUTHORITY}${PATH_ABEMPTY}|${PATH_ABSOLUTE}|${PATH_ROOTLESS}|)`;
const RELATIVE_PART = `(?://${AUTHORITY}${PATH_ABEMPTY}|${PATH_ABSOLUTE}|${PATH_NOSCHEME}|)`;
const TAIL = `(?:\\?${QUERY})?(?:#${FRAGMENT})?`;

const URI = `${SCHEME}:${HIER_PART}${TAIL}`;
const RELATIVE_REF = `${RELATIVE_PART}${TAIL}`;

// ---------------------------------------------------------------------------------------------------------------
// RFC 3339, section 5.6. The ABNF strings are case-insensitive, so "t" and "z" match. The day is 01 to 31. The
// pattern of the schema decides the days of each month.

const FULL_DATE = `${DIGIT}{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]${DIGIT}|3[01])`;
const TIME_OFFSET = `(?:[Zz]|[+-](?:[01]${DIGIT}|2[0-3]):[0-5]${DIGIT})`;
const PARTIAL_TIME = `(?:[01]${DIGIT}|2[0-3]):[0-5]${DIGIT}:(?:[0-5]${DIGIT}|60)(?:\\.${DIGIT}+)?`;
const DATE_TIME = `${FULL_DATE}[Tt]${PARTIAL_TIME}${TIME_OFFSET}`;

// A JavaScript `$` without the flag `m` matches only at the end of the string, so a trailing line feed fails.
const anchored = (source: string) => new RegExp(`^(?:${source})$`);
const URI_RE = anchored(URI);
const URI_REFERENCE_RE = anchored(`${URI}|${RELATIVE_REF}`);
const DATE_TIME_RE = anchored(DATE_TIME);
// eslint-disable-next-line no-control-regex
const CONTROL_CHARACTER_RE = /[\u0000-\u001f\u007f]/;

/** The rule of each format. */
export const datatypeRules: Record<"uri" | "uri-reference" | "email" | "date-time", (value: string) => boolean> = {
  uri: (value) => URI_RE.test(value),
  "uri-reference": (value) => URI_REFERENCE_RE.test(value),
  email: (value) => !CONTROL_CHARACTER_RE.test(value),
  "date-time": (value) => DATE_TIME_RE.test(value),
};

/** Register the four formats on an ajv instance. */
export function addDatatypeFormats(ajv: Ajv): Ajv {
  for (const [name, validate] of Object.entries(datatypeRules)) ajv.addFormat(name, { type: "string", validate });
  return ajv;
}

// ---------------------------------------------------------------------------------------------------------------
// PRS-028: the leap-year branch of the date patterns

/**
 * The leap-year branch of the NIST date patterns, and its correction. In `defective`, `19|2[0-9](...)` groups as `19`
 * or `2[0-9](...)`, so a year `19xx` never reaches the leap-year check and 29 February of 1904 to 1996 fails. In
 * `corrected`, `(19|2[0-9])` groups both prefixes. The bare alternative `19` goes, so `19-02-29` no longer matches
 * (D-012).
 */
export const LEAP_YEAR_BRANCH = {
  defective: "(19|2[0-9](0[48]|[2468][048]|[13579][26]))",
  corrected: "((19|2[0-9])(0[48]|[2468][048]|[13579][26]))",
} as const;

/**
 * Returns `pattern` with `LEAP_YEAR_BRANCH.corrected` in place of `LEAP_YEAR_BRANCH.defective`.
 *
 * @throws Error when the pattern holds the defective branch zero times or more than once. A pattern that does not
 *   hold it means that the vendored release fixed the defect, so the correction must go. A silent no-op would keep a
 *   correction that no longer applies. The message names the count and the first 60 characters of the pattern.
 */
export function correctLeapYears(pattern: string): string {
  const count = pattern.split(LEAP_YEAR_BRANCH.defective).length - 1;
  if (count !== 1) {
    throw new Error(`the pattern holds the leap-year branch ${count} times, not once: ${pattern.slice(0, 60)}`);
  }
  return pattern.replace(LEAP_YEAR_BRANCH.defective, () => LEAP_YEAR_BRANCH.corrected);
}

/** The definitions of the JSON Schema that hold the leap-year branch (PRS-028). */
const DATE_DEFINITIONS = ["DateDatatype", "DateTimeWithTimezoneDatatype"] as const;

/**
 * Replaces the `pattern` of `definitions.DateDatatype` and `definitions.DateTimeWithTimezoneDatatype` of a parsed
 * schema with `correctLeapYears` of that pattern (PRS-028). It changes the parsed object, not the file. Call it before
 * `ajv.addSchema`.
 *
 * @throws Error that names the definition when the definition or its `pattern` string is absent, and any error of
 *   `correctLeapYears`.
 */
export function correctDatePatterns(schema: { definitions?: Record<string, unknown> }): void {
  for (const name of DATE_DEFINITIONS) {
    const definition = schema.definitions?.[name] as { pattern?: unknown } | undefined;
    if (typeof definition?.pattern !== "string") throw new Error(`the schema has no pattern for definitions.${name}`);
    definition.pattern = correctLeapYears(definition.pattern);
  }
}

// ---------------------------------------------------------------------------------------------------------------
// PRS-007: the XSD reading of the patterns of the vendored schema

/**
 * Returns an error for a token that PRS-007 gives no meaning. The message names the token, its zero-based index and
 * the first 60 characters of the pattern, so the check that fails names the input.
 */
function unsupportedPattern(token: string, index: number, pattern: string): Error {
  return new Error(`the pattern holds ${token} at ${index}, which PRS-007 gives no meaning: ${pattern.slice(0, 60)}`);
}

/**
 * Reads an XML Schema regular expression of the vendored schema and returns its ECMA-262 source (PRS-007).
 *
 * Outside a character class, `\s` becomes `[\t\n\r ]`, `\S` becomes `[^\t\n\r ]` and `.` becomes `[^\n\r]`. Inside
 * a class, `\s` becomes `\t\n\r `, and `.` stays a literal. Each other escape, and `\p{...}` and `\P{...}`, stays as
 * written, so a caller that compiles the result with the `u` flag keeps the Unicode categories. `^` and `$` stay.
 *
 * @throws Error when a token has no meaning in PRS-007: `\S` or `-[` inside a class, or `\d`, `\D`, `\w`, `\W`, `\i`,
 *   `\I`, `\c` or `\C` in either state. The error is fatal: a new OSCAL pattern with such a token needs a meaning in
 *   PRS-007 before the store can check it.
 */
export function toEcmaPattern(pattern: string): string {
  let source = "";
  let inClass = false;
  for (let index = 0; index < pattern.length; index++) {
    const character = pattern[index];
    if (character === "\\") {
      const escaped = pattern[index + 1];
      // A trailing backslash has no token. Leave it for `new RegExp` to reject.
      if (escaped === undefined) {
        source += character;
        continue;
      }
      if (escaped === "s") {
        source += inClass ? "\\t\\n\\r " : "[\\t\\n\\r ]";
      } else if (escaped === "S") {
        if (inClass) throw unsupportedPattern("\\S", index, pattern);
        source += "[^\\t\\n\\r ]";
      } else if ("dDwWiIcC".includes(escaped)) {
        throw unsupportedPattern(`\\${escaped}`, index, pattern);
      } else {
        // `\p{...}`, `\P{...}` and each other escape keep their text. The `{...}` that follows `\p` or `\P` is
        // read as ordinary characters, which gives the same result.
        source += `\\${escaped}`;
      }
      index++;
      continue;
    }
    if (inClass && character === "-" && pattern[index + 1] === "[") {
      throw unsupportedPattern("-[", index, pattern);
    }
    if (character === "[") {
      inClass = true;
    } else if (character === "]") {
      inClass = false;
    } else if (character === "." && !inClass) {
      source += "[^\\n\\r]";
      continue;
    }
    source += character;
  }
  return source;
}

/**
 * The Ajv regular-expression engine that reads each pattern of the vendored schema as XML Schema (PRS-007).
 *
 * Pass it to each Ajv instance as `code: { regExp: xsdRegExp }`. `code` is not `"new RegExp"`, so Ajv does not
 * generate a bare `new RegExp` for a pattern whose schema is not a literal. The vendored schema has no `$data`
 * pattern, and Ajv embeds the RegExp value that this engine returns for each literal pattern.
 *
 * @throws Error from `toEcmaPattern` for a token that PRS-007 gives no meaning, and `SyntaxError` from `new RegExp`
 *   when ECMA-262 cannot read the translated source.
 */
export const xsdRegExp: RegExpEngine = Object.assign(
  (pattern: string, flags: string): RegExp => new RegExp(toEcmaPattern(pattern), flags),
  { code: "xsdRegExp" },
);

// ---------------------------------------------------------------------------------------------------------------
// Self-test

type Format = keyof typeof datatypeRules;

/** Each entry: the format, the value, and whether the rule accepts it. */
const cases: Array<[Format, string, boolean]> = [
  // RFC 3986, section 1.1.2
  ...[
    "ftp://ftp.is.co.za/rfc/rfc1808.txt",
    "http://www.ietf.org/rfc/rfc2396.txt",
    "ldap://[2001:db8::7]/c=GB?objectClass?one",
    "mailto:John.Doe@example.com",
    "news:comp.infosystems.www.servers.unix",
    "tel:+1-816-555-1212",
    "telnet://192.0.2.16:80/",
    "urn:oasis:names:specification:docbook:dtd:xml:4.1.2",
    // The URI forms of PRS-017.07
    "https://example.org/a",
    "ftp://u:pw@h:21/x",
    "http://[::1]/",
    "urn:example:ns",
    // The production URI accepts nothing after the scheme. The pattern of the schema rejects it.
    "http:",
    // IPv6 forms
    "http://[1:2:3:4:5:6:7:8]/",
    "http://[1:2:3:4:5:6:1.2.3.4]/",
    "http://[::]/",
    "http://[1::]/",
    "http://[v7.a:b]/",
  ].flatMap((value): Array<[Format, string, boolean]> => [["uri", value, true], ["uri-reference", value, true]]),
  // RFC 3986, section 5.4: relative references
  ...[
    "g:h", "g", "./g", "g/", "/g", "//g", "?y", "g?y", "#s", "g#s", "g?y#s", ";x", "g;x", "g;x?y#s",
    "", ".", "./", "..", "../", "../g", "../..", "../../g", "/./g", "g.", ".g", "g..", "..g", "./../g", "g/./h",
    "g?y/./x", "g?y/../x", "g#s/./x", "g#s/../x",
    // The relative forms of PRS-017.07
    "#a", "../x", "a%20b", "./a:b", "//h/p", "?q",
  ].map((value): [Format, string, boolean] => ["uri-reference", value, true]),
  // A relative reference is not a URI
  ...["", "a/b", "//h/p", "#a", "?q", "../x", "1http://x", ":a"].map((value): [Format, string, boolean] => [
    "uri",
    value,
    false,
  ]),
  // The classes of fault of design.md, D3. A fast format library can accept `%zz` and `http://[x`.
  ...[
    "a b", // PRS-017.01 space
    "%zz", // PRS-017.02 invalid escape
    "%a", // a truncated escape
    "http://[x", // PRS-017.03 open bracket
    "http://[1::2::3]/", // two "::"
    "http://[1:2:3:4:5:6:7]/", // too few groups
    "http://[12345::]/", // a group of five digits
    "#a ", // PRS-017.04 trailing space
    "java\tscript:alert(1)", // PRS-017.05 control character
    "http://exa mple.org", // PRS-017.06 space
    "http://é.example/", // PRS-017.10 non-ASCII
    "/a\\b", // PRS-017.11 backslash
    "#a\n", // PRS-017.12 trailing line feed
    "#a\u0001",
    "#a\u007f",
    ":a", // a first segment with a colon, and no scheme
    "http://h:8a/", // a port with a letter
    "a#b#c", // two fragments
    "<a>", // a character outside the grammar
    '"a"',
    "{a}",
    "^a",
    "|a",
    "`a",
  ].map((value): [Format, string, boolean] => ["uri-reference", value, false]),
  ...["a b", "%zz", "http://[x", "http://exa mple.org", "http://é.example/", "http:\\\\x", "http://x/\n"].map(
    (value): [Format, string, boolean] => ["uri", value, false],
  ),
  // PRS-018: an email address holds no ASCII control character, and no other rule applies
  ...["a@b", "用户@例子.广告", "a b@c", "a@b@c", "@", "a@b.org\u0080", "a@b "].map((value): [Format, string, boolean] => [
    "email",
    value,
    true,
  ]),
  ...["a@b\u0001.org", "a@b\u007f.org", "a@b\t", "a@b\n", "\u0000a@b", "a@b\u001f"].map((value): [Format, string, boolean] => [
    "email",
    value,
    false,
  ]),
  // PRS-019: the production date-time of RFC 3339
  ...[
    "2026-01-01T00:00:00Z",
    "2026-01-01T00:00:00z", // the grammar accepts a lowercase "z". The pattern of the schema rejects it.
    "2026-01-01t00:00:00Z",
    "2026-01-01T00:00:00.123456789Z",
    "2026-01-01T23:59:60Z",
    "2026-01-01T00:00:00+14:00",
    "2026-01-01T00:00:00-12:00",
    "2026-12-31T23:59:59-23:59",
  ].map((value): [Format, string, boolean] => ["date-time", value, true]),
  ...[
    "19-02-29T00:00:00Z", // PRS-019.01
    "2026-01-01T00:00:00", // no offset
    "2026-01-01 00:00:00Z", // no "T"
    "2026-13-01T00:00:00Z",
    "2026-00-01T00:00:00Z",
    "2026-01-32T00:00:00Z",
    "2026-01-00T00:00:00Z",
    "2026-01-01T24:00:00Z",
    "2026-01-01T00:60:00Z",
    "2026-01-01T00:00:61Z",
    "2026-01-01T00:00:00.Z",
    "2026-01-01T00:00:00+24:00",
    "2026-01-01T00:00:00+0000",
    "2026-01-01T00:00:00Z\n",
    " 2026-01-01T00:00:00Z",
    "20260-01-01T00:00:00Z",
  ].map((value): [Format, string, boolean] => ["date-time", value, false]),
];

/** True when `fn` throws. */
const throws = (fn: () => unknown): boolean => {
  try {
    fn();
    return false;
  } catch {
    return true;
  }
};

/** The error message when `fn` throws, and the empty string otherwise. */
const message = (fn: () => unknown): string => {
  try {
    fn();
    return "";
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
};

/** PRS-028: checks of `correctLeapYears` and `correctDatePatterns`. Returns the number of failures. */
function selfTestLeapYears(): number {
  let failed = 0;
  const check = (name: string, ok: boolean) => {
    if (!ok) {
      failed++;
      console.log(`FAIL  ${name}`);
    }
  };
  const schema = JSON.parse(readFileSync("schemas/1.2.3/oscal_complete_schema.json", "utf8")) as {
    definitions: Record<string, { pattern: string }>;
  };
  const vendored = new RegExp(schema.definitions.DateDatatype.pattern);
  const corrected = new RegExp(correctLeapYears(schema.definitions.DateDatatype.pattern));

  // 1. The corrected pattern accepts 1904 and 1996, and rejects the years that 4 does not divide, and 1900 and 2100.
  for (const date of ["1904-02-29", "1996-02-29"]) check(`${date} is accepted`, corrected.test(date));
  for (const date of ["1900-02-29", "1997-02-29", "2100-02-29"]) check(`${date} is rejected`, !corrected.test(date));

  // 2. Each date from 1900-01-01 to 2999-12-31 keeps its result, except 1904-02-29 to 1996-02-29.
  const changed: string[] = [];
  for (let year = 1900; year <= 2999; year++) {
    for (let month = 1; month <= 12; month++) {
      for (let day = 1; day <= 31; day++) {
        const date = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        if (vendored.test(date) !== corrected.test(date)) changed.push(date);
      }
    }
  }
  const expected: string[] = [];
  for (let year = 1904; year <= 1996; year += 4) expected.push(`${year}-02-29`);
  check(`the correction changes only the 24 leap days of 1904 to 1996 (changed: ${changed.length})`, changed.join() === expected.join());

  // 3. 19-02-29 loses its result: the vendored pattern accepts it, the corrected pattern rejects it.
  check("19-02-29 is rejected after the correction", vendored.test("19-02-29") && !corrected.test("19-02-29"));

  // 4. A pattern without the branch, and a pattern with the branch twice, throw.
  check("a pattern without the branch throws", throws(() => correctLeapYears("^[0-9]+$")));
  check("a pattern with the branch twice throws", throws(() => correctLeapYears(LEAP_YEAR_BRANCH.defective.repeat(2))));
  check(
    "the error of a pattern without the branch names the count",
    message(() => correctLeapYears("^[0-9]+$")) === "the pattern holds the leap-year branch 0 times, not once: ^[0-9]+$",
  );
  const twice = `${"x".repeat(80)}${LEAP_YEAR_BRANCH.defective.repeat(2)}`;
  check(
    "the error of a pattern with the branch twice names the count and the first 60 characters",
    message(() => correctLeapYears(twice)) === `the pattern holds the leap-year branch 2 times, not once: ${"x".repeat(60)}`,
  );

  // 5. correctDatePatterns changes both definitions, and throws for a schema without one.
  const parsed = structuredClone(schema);
  correctDatePatterns(parsed);
  for (const name of DATE_DEFINITIONS) {
    check(`correctDatePatterns corrects ${name}`, parsed.definitions[name].pattern.includes(LEAP_YEAR_BRANCH.corrected));
  }
  check("correctDatePatterns throws for a schema without DateDatatype", throws(() => correctDatePatterns({ definitions: {} })));
  const valid = LEAP_YEAR_BRANCH.defective;
  check(
    "the error of correctDatePatterns names the definition without a pattern",
    message(() => correctDatePatterns({ definitions: {} })) === "the schema has no pattern for definitions.DateDatatype" &&
      message(() => correctDatePatterns({ definitions: { DateDatatype: { pattern: valid } } })) ===
        "the schema has no pattern for definitions.DateTimeWithTimezoneDatatype" &&
      message(() => correctDatePatterns({ definitions: { DateDatatype: { pattern: valid }, DateTimeWithTimezoneDatatype: {} } })) ===
        "the schema has no pattern for definitions.DateTimeWithTimezoneDatatype",
  );
  return failed;
}

/**
 * PRS-007: checks of `toEcmaPattern`, `xsdRegExp` and the vendored patterns. Returns the number of failures.
 */
function selfTestXsdPatterns(): number {
  let failed = 0;
  const check = (name: string, ok: boolean) => {
    if (!ok) {
      failed++;
      console.log(`FAIL  ${name}`);
    }
  };
  // 1. Each row of the table of design.md, D2.
  const translations: Array<[string, string]> = [
    ["\\s", "[\\t\\n\\r ]"],
    ["\\S", "[^\\t\\n\\r ]"],
    [".", "[^\\n\\r]"],
    ["a-[b", "a-[b"],
    ["\\p{L}", "\\p{L}"],
    ["\\P{N}", "\\P{N}"],
    ["\\.", "\\."],
    ["[a\\s]", "[a\\t\\n\\r ]"],
    ["]", "]"],
    ["abc", "abc"],
    ["^a$", "^a$"],
    ["[\\s]", "[\\t\\n\\r ]"],
    ["[.]", "[.]"],
    ["[\\p{L}]", "[\\p{L}]"],
    ["[\\P{N}]", "[\\P{N}]"],
    ["[\\.]", "[\\.]"],
    ["[[]", "[[]"],
    ["[a]\\s", "[a][\\t\\n\\r ]"],
  ];
  for (const [pattern, want] of translations) {
    check(`PRS-007: toEcmaPattern(${JSON.stringify(pattern)}) is ${JSON.stringify(want)}`, toEcmaPattern(pattern) === want);
  }
  for (const escape of ["d", "D", "w", "W", "i", "I", "c", "C"]) {
    check(`PRS-007: \\${escape} outside a class throws`, throws(() => toEcmaPattern(`\\${escape}`)));
    check(`PRS-007: \\${escape} inside a class throws`, throws(() => toEcmaPattern(`[\\${escape}]`)));
  }
  check("PRS-007: \\S inside a class throws", throws(() => toEcmaPattern("[\\S]")));
  check("PRS-007: a class subtraction throws", throws(() => toEcmaPattern("[a-[b]]")));
  check(
    "PRS-007: the error of \\S inside a class names the token and its index",
    message(() => toEcmaPattern("[\\S]")) === "the pattern holds \\S at 1, which PRS-007 gives no meaning: [\\S]",
  );
  check(
    "PRS-007: the error of a class subtraction names the token and its index",
    message(() => toEcmaPattern("[a-[b]]")) === "the pattern holds -[ at 2, which PRS-007 gives no meaning: [a-[b]]",
  );

  const schema = JSON.parse(readFileSync("schemas/1.2.3/oscal_complete_schema.json", "utf8")) as {
    definitions: Record<string, { pattern?: string; allOf?: Array<{ pattern?: string }> }>;
  };
  const stringPattern = schema.definitions.StringDatatype.pattern as string;
  const string = xsdRegExp(stringPattern, "u");

  // 2. The six results of the proposal for StringDatatype.
  const accepted = ["\u00a0a", "\ufeffa", "\u3000a", "\u000ba", "a\u2028b"];
  for (const value of accepted) {
    check(`PRS-007: StringDatatype accepts ${JSON.stringify(value)}`, string.test(value));
  }
  check("PRS-007: StringDatatype rejects a\\rb", !string.test("a\rb"));

  // 2a. The anchors match only the start and the end of the string (rule item 4).
  const anchored = xsdRegExp("^a$", "u");
  check(
    "PRS-007: ^ and $ match only the start and end of the string, never before a final LF",
    anchored.test("a") &&
      !anchored.test("a\n") &&
      !anchored.test("a\r") &&
      !anchored.test("a\u2028") &&
      !anchored.test("\na") &&
      !anchored.test("ba"),
  );

  // 3. The email and URI patterns.
  const emailPattern = schema.definitions.EmailAddressDatatype.allOf?.[1].pattern as string;
  const email = xsdRegExp(emailPattern, "u");
  check("PRS-007: the email pattern accepts a\\u2028b@example.org", email.test("a\u2028b@example.org"));
  check("PRS-007: the email pattern rejects a\\rb@example.org", !email.test("a\rb@example.org"));
  const uriPattern = schema.definitions.URIDatatype.pattern as string;
  const uri = xsdRegExp(uriPattern, "u");
  check("PRS-007: the URI pattern accepts ab:c\\u2028d", uri.test("ab:c\u2028d"));
  check("PRS-007: the URI pattern rejects ab:c\\rd", !uri.test("ab:c\rd"));

  // 3a. The property escapes keep their Unicode meaning with the `u` flag.
  const unicodeLetter = xsdRegExp("^\\p{L}+$", "u");
  const unicodeNumber = xsdRegExp("^\\p{N}+$", "u");
  check(
    "PRS-007: \\p{L} matches a Unicode letter and rejects a non-letter",
    unicodeLetter.test("é") && !unicodeLetter.test("1"),
  );
  check(
    "PRS-007: \\p{N} matches a Unicode number and rejects a non-number",
    unicodeNumber.test("١") && !unicodeNumber.test("a"),
  );

  // 3b. The errors of the translation and of the RegExp constructor stay visible.
  let syntaxError = false;
  try {
    xsdRegExp("[", "u");
  } catch (error) {
    syntaxError = error instanceof SyntaxError;
  }
  check("PRS-007: xsdRegExp does not catch a SyntaxError of new RegExp", syntaxError);
  const unsupportedAjv = new Ajv({ strict: false, code: { regExp: xsdRegExp } });
  check(
    "PRS-007: Ajv propagates the unsupported-token error of the engine",
    message(() => unsupportedAjv.compile({ $id: "https://example.org/schema", type: "string", pattern: "\\d" })).includes(
      "the pattern holds \\d at 0, which PRS-007 gives no meaning: \\d",
    ),
  );

  // 4. An Ajv instance with the engine compiles the whole vendored schema.
  try {
    const ajv = addDatatypeFormats(new Ajv({ strict: false, code: { regExp: xsdRegExp } }));
    ajv.compile(schema);
    check("PRS-007: Ajv compiles the vendored schema with xsdRegExp", true);
  } catch (error) {
    check("PRS-007: Ajv compiles the vendored schema with xsdRegExp", false);
    console.log(`  ${error instanceof Error ? error.message : String(error)}`);
  }

  // 5. The error message names the token, its zero-based index and the first 60 characters.
  const faulty = `^[0-9]\\d${"x".repeat(70)}`;
  check(
    "PRS-007: the error of a \\d pattern names the token and its index",
    message(() => toEcmaPattern(faulty)) ===
      `the pattern holds \\d at 6, which PRS-007 gives no meaning: ${faulty.slice(0, 60)}`,
  );
  return failed;
}

function selfTest(): number {
  let failed = selfTestLeapYears() + selfTestXsdPatterns();
  for (const [format, value, want] of cases) {
    const got = datatypeRules[format](value);
    if (got !== want) {
      failed++;
      console.log(`FAIL  ${format} ${JSON.stringify(value)}: want ${want ? "accept" : "reject"}, got ${got ? "accept" : "reject"}`);
    }
  }
  console.log(failed ? `\n${failed} FAILED` : `all ${cases.length} datatype-rules cases pass`);
  return failed ? 1 : 0;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href && process.argv.includes("--self-test")) {
  process.exit(selfTest());
}
