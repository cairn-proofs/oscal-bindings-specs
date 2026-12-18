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

import fs from "node:fs";
import { evaluateManifest } from "./scripts/constraints-manifest.js";
const man = JSON.parse(fs.readFileSync("manifest/1.2.3/constraints.json", "utf8"));
const entries = man.entries.filter((e: any) => e.kind === "allowed-values");
const out: Record<string, string[]> = {};
const dirs = ["corpus/1.2.3/documents/valid", "corpus/1.2.3/documents/invalid/constraints"];
for (const d of dirs) for (const f of fs.readdirSync(d)) if (f.endsWith(".json")) {
  const doc = JSON.parse(fs.readFileSync(`${d}/${f}`, "utf8"));
  out[`${d}/${f}`] = evaluateManifest(entries, doc, { document: true }).map((x) => String(x.id)).sort();
}
const extra = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
for (const c of extra) out["extra/" + c.id] = evaluateManifest(entries, c.document, { document: true }).map((x) => String(x.id)).sort();
fs.writeFileSync(process.argv[3], JSON.stringify(out, null, 1));
