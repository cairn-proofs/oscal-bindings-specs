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
 * The fast-check generators that the property tests of `scripts/headers.ts` share (`scripts/headers.property.ts`).
 * They follow the "Generators for the properties" list of the license-headers design.
 *
 * - `styleArb`: `hash` or `slash`.
 * - `shebangArb`: the empty string, or `#!/bin/sh\n`.
 * - `bodyArb`: text over letters, spaces, `#`, `/`, `*` and line feeds. It is empty or ends in a line feed, and holds
 *   neither header marker (see `hasMarker`). Some of its pieces are whole marker words, in several cases, that the
 *   filter then removes, so the filter has work to do and the body still holds near misses such as `copy right`.
 * - `contentArb`: `{ shebang, body, x }` with `x = shebang + body`.
 *
 * - `mutationArb(style)`: the rendered header after one edit that the check must reject (Property 3).
 *
 * `stripHeader` is the oracle helper of Property 1. It does not use `splitShebang`, so a fault there shows up.
 */
import * as fc from "fast-check";
import { check, hasMarker, render, type Style } from "./headers.js";

/** The number of cases for each property. */
export const NUM_RUNS = 200;

export const styleArb: fc.Arbitrary<Style> = fc.constantFrom<Style>("hash", "slash");

export const shebangArb: fc.Arbitrary<string> = fc.constantFrom("", "#!/bin/sh\n");

const pieceArb: fc.Arbitrary<string> = fc.oneof(
  { weight: 12, arbitrary: fc.constantFrom(..."abcxyz AZ09_.-#/*\n") },
  { weight: 1, arbitrary: fc.constantFrom("copyright", "Copyright", "COPYRIGHT", "SPDX-License-Identifier", "spdx-license-identifier", "copy right", "spdx license") },
);

/** A body that is empty or ends in a line feed, and holds no header marker. */
export const bodyArb: fc.Arbitrary<string> = fc
  .array(pieceArb, { maxLength: 60 })
  .map((pieces) => pieces.join(""))
  .map((text) => (text === "" || text.endsWith("\n") ? text : `${text}\n`))
  .filter((text) => !hasMarker(text));

export interface Content {
  shebang: string;
  body: string;
  /** `shebang + body`. */
  x: string;
}

export const contentArb: fc.Arbitrary<Content> = fc.record({ shebang: shebangArb, body: bodyArb }).map(({ shebang, body }) => ({ shebang, body, x: shebang + body }));

/** Characters of the text that a mutation writes. The line feed is only for the single-character edits. */
const TEXT_CHARS = "abcxyzAZ09 _.-#/*:,\"'";

/** Generated text of `minLength` to 80 characters, with no line feed. */
const lineTextArb = (minLength: number): fc.Arbitrary<string> =>
  fc
    .array(fc.constantFrom(...TEXT_CHARS), { minLength, maxLength: 80 })
    .map((chars) => chars.join(""));

/** A raw index. The mutation takes it modulo the number of choices, so the generator does not depend on the header. */
const indexArb = fc.nat(10_000);

type Mutation =
  | { kind: "replace-line"; at: number; text: string }
  | { kind: "delete-line"; at: number }
  | { kind: "insert-line"; at: number; text: string }
  | { kind: "change-char"; at: number; offset: number; char: string }
  | { kind: "insert-char"; at: number; offset: number; char: string }
  | { kind: "delete-char"; at: number; offset: number };

const mutationKindArb: fc.Arbitrary<Mutation> = fc.oneof(
  fc.record({ kind: fc.constant("replace-line" as const), at: indexArb, text: lineTextArb(0) }),
  fc.record({ kind: fc.constant("delete-line" as const), at: indexArb }),
  fc.record({ kind: fc.constant("insert-line" as const), at: indexArb, text: lineTextArb(1) }),
  fc.record({ kind: fc.constant("change-char" as const), at: indexArb, offset: indexArb, char: fc.constantFrom(...TEXT_CHARS) }),
  fc.record({ kind: fc.constant("insert-char" as const), at: indexArb, offset: indexArb, char: fc.constantFrom(...TEXT_CHARS, "\n") }),
  fc.record({ kind: fc.constant("delete-char" as const), at: indexArb, offset: indexArb }),
);

/** Applies one mutation to the lines of the header, then joins them with a line feed after each. */
function mutate(lines: readonly string[], mutation: Mutation): string {
  const out = [...lines];
  // `insert-line` may use the position after the last line, so it has one more choice than the others.
  const at = mutation.at % (mutation.kind === "insert-line" ? out.length + 1 : out.length);
  switch (mutation.kind) {
    case "replace-line":
      out[at] = mutation.text;
      break;
    case "delete-line":
      out.splice(at, 1);
      break;
    case "insert-line":
      out.splice(at, 0, mutation.text);
      break;
    default: {
      const line = out[at] ?? "";
      // A position inside a line runs from before its first character to after its last.
      const offset = mutation.offset % (mutation.kind === "insert-char" ? line.length + 1 : line.length);
      if (mutation.kind === "change-char") out[at] = line.slice(0, offset) + mutation.char + line.slice(offset + 1);
      else if (mutation.kind === "insert-char") out[at] = line.slice(0, offset) + mutation.char + line.slice(offset);
      else out[at] = line.slice(0, offset) + line.slice(offset + 1);
    }
  }
  return out.map((line) => `${line}\n`).join("");
}

/**
 * The rendered header of `style` after one mutation: one line replaced with generated text, one line deleted, one
 * generated line of 1 to 80 characters inserted at any position, or one character of a line changed, inserted or
 * deleted. Mutations are discarded when they
 * - leave the header unchanged,
 * - remove every header marker, or
 * - leave content that the check accepts once a line feed follows, such as an empty line after the last line.
 *   `check(mutation + "\n", style)` is the test, because the property writes a line feed after the mutation.
 */
export const mutationArb = (style: Style): fc.Arbitrary<string> => {
  const header = render(style);
  const lines = header.slice(0, -1).split("\n");
  return mutationKindArb
    .map((mutation) => mutate(lines, mutation))
    .filter((text) => text !== header && hasMarker(text) && !check(`${text}\n`, style));
};

/**
 * Removes the rendered header from `y`, and the single empty line after it when the header is not the end of the file.
 * Gives `undefined` when `y` is not `shebang`, the rendered header, then either the end of the file or an empty line.
 */
export function stripHeader(y: string, shebang: string, style: Style): string | undefined {
  const header = render(style);
  if (!y.startsWith(shebang + header)) return undefined;
  const after = y.slice(shebang.length + header.length);
  if (after === "") return shebang;
  return after.startsWith("\n") ? shebang + after.slice(1) : undefined;
}
