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
 * The version rules of the store tooling (document-parsing capability, PRS-025 and PRS-026; design.md of the
 * align-oscal-version-rules-to-nist change, D8). The corpus checker, the reference resolver and the profile resolver
 * import this module, so that the parse rule and PRR-041 apply one definition of the major number. The module has no
 * side effect. It reads no file, and it does not know the active release: each caller passes its own document types and
 * release.
 *
 * Each function returns `undefined` for an input that it cannot read, and none throws.
 */

/** The result of `declaredVersion`: the value of `oscal-version` and its Normalized Path (RFC 9535). */
export interface DeclaredVersion {
  /** The text of the `oscal-version` of the `metadata` of the document. */
  value: string;
  /** The Normalized Path of the value, for example `$['catalog']['metadata']['oscal-version']`. */
  location: string;
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * PRS-025: the major number of a value, as the digits of the integer without leading zeros (`0` stays `0`). The number
 * is a digit string because a value such as `99999999999999999999.0.0` is larger than `Number.MAX_SAFE_INTEGER`, and a
 * compare of `Number` values can give a wrong result. It returns `undefined` when the value does not start with an
 * ASCII digit, or is not a string.
 */
export function majorNumber(text: string): string | undefined {
  if (typeof text !== "string") return undefined;
  const major = /^[0-9]+/.exec(text)?.[0];
  return major?.replace(/^0+(?=[0-9])/, "");
}

/**
 * PRS-025: the declared version of a document. It applies when the root keys of the document name exactly one of
 * `rootKeys` (PRS-013), and when the `oscal-version` of its `metadata` is a string. A `revisions` entry of the
 * `metadata` is not read. It returns `undefined` in each other case.
 */
export function declaredVersion(document: unknown, rootKeys: readonly string[]): DeclaredVersion | undefined {
  if (!isRecord(document)) return undefined;
  const types = Object.keys(document).filter((key) => rootKeys.includes(key));
  if (types.length !== 1) return undefined;
  const root = document[types[0]];
  if (!isRecord(root)) return undefined;
  const metadata = root.metadata;
  if (!isRecord(metadata)) return undefined;
  const value = metadata["oscal-version"];
  return typeof value === "string" ? { value, location: `$['${types[0]}']['metadata']['oscal-version']` } : undefined;
}

/**
 * PRS-026: the Normalized Path of the fault of the declared version, or `undefined` when the document has none. A
 * document has the fault when it has a declared version with a major number that differs from the major number of
 * `release`. A declared version with no major number is not a fault.
 */
export function versionFault(document: unknown, rootKeys: readonly string[], release: string): string | undefined {
  const declared = declaredVersion(document, rootKeys);
  if (declared === undefined) return undefined;
  const major = majorNumber(declared.value);
  const active = majorNumber(release);
  return major !== undefined && active !== undefined && major !== active ? declared.location : undefined;
}
