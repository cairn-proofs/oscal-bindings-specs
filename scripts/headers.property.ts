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
 * The property tests of `scripts/headers.ts`, written with fast-check (200 cases for each property). The generators
 * are in `scripts/headers-arbitraries.ts`. Each case below is one property of the license-headers design.
 *
 * - Property 1, fix round trip: for a style and `x = shebang + body`, with `y = fix(x, style)`, `check(y, style)` holds,
 *   and removing the rendered header plus the single empty line after it from `y` gives `x` byte for byte, with the
 *   shebang still first. When the body is empty, `y` has no trailing empty line.
 *
 * - Property 2, fix is idempotent: for a style and a content `x`, and for `x` after `fix`, `fix(fix(x, style), style)` has
 *   the same content as `fix(x, style)`, and the second status is `unchanged`.
 *
 * - Property 3, an altered header is rejected and left alone: for a style, a body and a mutation of the rendered header
 *   (see `mutationArb`), with `z = mutation + "\n" + body`, `check(z, style)` is false, and `fix(z, style)` returns `z`
 *   unchanged with the status `altered`.
 *
 *   npm run headers:property   run the properties (`tsx scripts/headers.property.ts`)
 */
import path from "node:path";
import * as fc from "fast-check";
import { check, fix, render } from "./headers.js";
import { NUM_RUNS, bodyArb, contentArb, mutationArb, stripHeader, styleArb } from "./headers-arbitraries.js";

/** A case passes when its promise resolves. `fc.assert` (fast-check 5) is asynchronous: it rejects with the counterexample and the seed, so each case must return it. */
const CASES: Array<[name: string, run: () => Promise<void>]> = [
  // Feature: license-headers, Property 1: Fix round trip
  // Validates: Requirements 1.1, 1.3, 3.2, 3.3
  [
    "Property 1: fix round trip",
    () =>
      fc.assert(
        fc.property(styleArb, contentArb, (style, { shebang, body, x }) => {
          const { content: y, status } = fix(x, style);
          const header = render(style);
          return (
            status === "inserted" &&
            check(y, style) &&
            y.startsWith(shebang) &&
            y.slice(shebang.length, shebang.length + header.length) === header &&
            stripHeader(y, shebang, style) === x &&
            (body === "" ? y === shebang + header : y === `${shebang}${header}\n${body}`)
          );
        }),
        { numRuns: NUM_RUNS },
      ),
  ],
  // Feature: license-headers, Property 2: Fix is idempotent
  // Validates: Requirements 3.4
  [
    "Property 2: fix is idempotent",
    () =>
      fc.assert(
        fc.property(styleArb, contentArb, (style, { x }) => {
          // The input is a content `x` from the Property 1 generators, then that content after `fix`.
          const afterFix = fix(x, style).content;
          return [x, afterFix].every((input) => {
            const once = fix(input, style);
            const twice = fix(once.content, style);
            return twice.content === once.content && twice.status === "unchanged";
          });
        }),
        { numRuns: NUM_RUNS },
      ),
  ],
  // Feature: license-headers, Property 3: An altered header is rejected and left alone
  // Validates: Requirements 1.2, 3.5
  [
    "Property 3: an altered header is rejected and left alone",
    () =>
      fc.assert(
        fc.property(
          styleArb.chain((style) => mutationArb(style).map((mutation) => ({ style, mutation }))),
          bodyArb,
          ({ style, mutation }, body) => {
            const z = `${mutation}\n${body}`;
            const result = fix(z, style);
            return !check(z, style) && result.content === z && result.status === "altered";
          },
        ),
        { numRuns: NUM_RUNS },
      ),
  ],
];

/** Runs the cases and prints one line for each. Gives the process exit code. */
async function main(): Promise<number> {
  let failed = 0;
  for (const [name, run] of CASES) {
    try {
      await run();
      console.log(`ok   ${name}`);
    } catch (error) {
      failed++;
      console.log(`FAIL ${name}\n${(error as Error).message}`);
    }
  }
  console.log(`\n${CASES.length - failed}/${CASES.length} passed`);
  return failed ? 1 : 0;
}

if (process.argv[1] !== undefined && path.basename(process.argv[1]) === "headers.property.ts") process.exit(await main());
