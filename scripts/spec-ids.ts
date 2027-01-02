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
 * The field `implemented-by` of the ledger of the contract store (STO-061). The library
 * `@cairn-proofs/spec-ids` parses the specs and the ledger and holds the generic identifier rules.
 */
import { type Ledger, LEDGER, parseLedger } from "@cairn-proofs/spec-ids";

/** Who implements the requirements of a capability (STO-061). */
export type ImplementedBy = "binding" | "contract-store";

type Entry = NonNullable<ReturnType<Ledger["prefixes"]["get"]>>;

export interface StoreLedger extends Ledger {
  prefixes: Map<string, Entry & { implementedBy: ImplementedBy }>;
}

/**
 * Parses the ledger of the contract store, where each prefix entry needs `implemented-by`. An entry without a valid
 * value is a failure, and the result does not hold it.
 */
export function parseStoreLedger(text: string | undefined, failures: string[]): StoreLedger | undefined {
  const ledger = parseLedger(text, failures);
  if (!ledger) return undefined;
  const prefixes: StoreLedger["prefixes"] = new Map();
  for (const [prefix, entry] of ledger.prefixes) {
    const implementedBy = entry.fields["implemented-by"];
    if (implementedBy === "binding" || implementedBy === "contract-store") prefixes.set(prefix, { ...entry, implementedBy });
    else failures.push(`[ledger] ${LEDGER}: prefix entry "${prefix}" needs implemented-by with the value binding or contract-store.`);
  }
  return { ...ledger, prefixes };
}
