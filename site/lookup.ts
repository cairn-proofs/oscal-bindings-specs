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
 * The rules of the identifier lookup of the published site (openspec/specs/spec-site). Every function is pure and
 * reads no browser API and no file, so the page (site/site.ts) and the self-test (scripts/site.ts) share one
 * implementation. The page bundles this file for the browser, so it imports no Node module.
 */

/** The repository that the site describes. The links to its files and releases start with this URL. */
export const REPOSITORY_URL = "https://github.com/cairn-proofs/oscal-bindings-specs";

/** The longest identifier value that the lookup reads, in characters. */
export const MAX_ID_LENGTH = 32;

/** The longest version value that the lookup reads, in characters. */
export const MAX_VERSION_LENGTH = 64;

/** The version that names the `main` branch. */
export const MAIN = "main";

const ID_VALUE = /^([A-Z]{2,5})-(\d+)(?:\.(\d+))?$/;
// A Semantic Versioning core with an optional pre-release part, and no build metadata.
const SEMVER =
  /^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:-(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*)(?:\.(?:0|[1-9]\d*|\d*[A-Za-z-][0-9A-Za-z-]*))*)?$/;
// A number that Number() reads without a loss. The published identifiers have three digits or fewer.
const MAX_DIGITS = 15;

/** A release of versions.json, as far as the lookup reads it. */
export interface Release {
  /** The tag without the leading `v` and without the build metadata. This is the lookup key. */
  version: string;
  /** The tag, with the build metadata. */
  tag: string;
  /** The release page on GitHub. */
  url: string;
}

/** A link to a file on GitHub. */
export interface Link {
  label: string;
  url: string;
}

/** A release of versions.json. */
export interface ReleaseEntry extends Release {
  /** The publication time of the release, as GitHub writes it. */
  published: string;
  /** The release archive, and the digest that the `SHA256SUMS` asset of the release states for it. */
  archive: { name: string; url: string; sha256: string };
  /** The manifest files and the corpus case index that exist at the tag. */
  links: Link[];
}

/** The release list (_site/versions.json). The releases are in descending version precedence. */
export interface VersionsFile {
  main: { commit: string; links: Link[] };
  releases: ReleaseEntry[];
}

/** The identifier index of main (_site/ids/main.json). */
export interface IdIndex {
  version: "main";
  /** Each live identifier in the published form, such as BMB-001.02, with the fragment that opens its heading. */
  ids: Record<string, { href: string }>;
  /** Each retired identifier of the ledger in the published form, with its reason and its replacement. */
  retired: Record<string, { reason: string; replacedBy?: string }>;
}

/** The outcome of a lookup. The page shows one outcome and nothing else. */
export type Result =
  | { kind: "home" }
  | { kind: "bad-id" }
  | { kind: "bad-version" }
  | { kind: "unknown-version"; version: string }
  | { kind: "unknown-id"; id: string }
  | { kind: "forward"; id: string; href: string }
  | { kind: "retired"; id: string; retiredId: string; reason: string; replacedBy?: string }
  | { kind: "release-without-pages"; id: string; release: Release; href: string };

/** The number of `digits` without leading zeros, as text, or undefined when it is too large to keep exactly. */
function strip(digits: string): string | undefined {
  const text = digits.replace(/^0+(?=\d)/, "");
  return text.length > MAX_DIGITS ? undefined : text;
}

/**
 * The identifier of a query value in the published form, or undefined when the value is not an identifier.
 *
 * The value has at most MAX_ID_LENGTH characters. White space at each end and the letter case do not matter, and
 * neither do the leading zeros of a number: `bmb-1.2` and `BMB-0001` give `BMB-001.02` and `BMB-001`. The result
 * is the same text as render(canonical(value)) of scripts/spec-ids.ts. The self-test of scripts/site.ts checks that.
 * A number with more than MAX_DIGITS digits after its leading zeros is no identifier, because it could not be kept
 * exactly.
 */
export function normalizeId(raw: string | null | undefined): string | undefined {
  if (raw === null || raw === undefined || raw.length > MAX_ID_LENGTH) return undefined;
  // Only ASCII letters change case: a locale rule such as "ß" to "SS" must not make a letter of an identifier.
  const text = raw.trim().replace(/[a-z]/g, (c) => c.toUpperCase());
  const m = ID_VALUE.exec(text);
  if (!m) return undefined;
  const requirement = strip(m[2]);
  const scenario = m[3] === undefined ? undefined : strip(m[3]);
  if (requirement === undefined || (m[3] !== undefined && scenario === undefined)) return undefined;
  const base = `${m[1]}-${requirement.padStart(3, "0")}`;
  return scenario === undefined ? base : `${base}.${scenario.padStart(2, "0")}`;
}

/**
 * The version of a query value, or undefined when the value is not a version. The value has at most
 * MAX_VERSION_LENGTH characters. `main` stays `main`. For another value the function removes one leading `v`, then
 * the text from the first `+` or space to the end, because a query string reads `+` as a space. The rest must be a
 * Semantic Versioning core with an optional pre-release part.
 */
export function normalizeVersion(raw: string | null | undefined): string | undefined {
  if (raw === null || raw === undefined || raw.length > MAX_VERSION_LENGTH) return undefined;
  if (raw === MAIN) return MAIN;
  const withoutV = raw.startsWith("v") ? raw.slice(1) : raw;
  const cut = withoutV.search(/[+ ]/);
  const version = cut === -1 ? withoutV : withoutV.slice(0, cut);
  return SEMVER.test(version) ? version : undefined;
}

/** The requirement of a scenario identifier, such as MDL-004 for MDL-004.01. A requirement identifier gives itself. */
const requirementOf = (id: string) => id.split(".")[0];

/**
 * The outcome of a lookup. `id` and `version` are the raw query values, or null when the parameter is absent.
 *
 * The first rule that matches wins, in this order:
 *
 * 1. No `id`: `home`. A `version` without an `id` has no effect. A blank `version` is the same as no `version`.
 * 2. A value that fails its rule: `bad-id`, then `bad-version`.
 * 3. A version that is neither `main` nor the version of a release of `versions`: `unknown-version`.
 * 4. With no version or `main`, a live identifier gives `forward`, a retired one gives `retired`, and any other gives
 *    `unknown-id`. With a release version, a retired identifier gives `retired`, a live one gives
 *    `release-without-pages`, and any other gives `unknown-id`.
 *
 * An identifier is retired when the ledger retires it or, for a scenario, its requirement. The result then holds the
 * entry that retires it.
 */
export function resolve(
  id: string | null,
  version: string | null,
  versions: readonly Release[],
  index: IdIndex,
): Result {
  if (id === null) return { kind: "home" };
  const normalId = normalizeId(id);
  if (normalId === undefined) return { kind: "bad-id" };
  let normalVersion: string | undefined = MAIN;
  // The form of the page sends `v=` when its optional version field is blank. A blank value names no version.
  if (version !== null && version.trim() !== "") {
    normalVersion = normalizeVersion(version);
    if (normalVersion === undefined) return { kind: "bad-version" };
  }
  const release = normalVersion === MAIN ? undefined : versions.find((r) => r.version === normalVersion);
  if (normalVersion !== MAIN && release === undefined) return { kind: "unknown-version", version: normalVersion };

  const live = Object.hasOwn(index.ids, normalId) ? index.ids[normalId] : undefined;
  const retiredId = [normalId, requirementOf(normalId)].find((key) => Object.hasOwn(index.retired, key));
  const retired = retiredId === undefined ? undefined : index.retired[retiredId];

  const retiredResult = (): Result => ({
    kind: "retired",
    id: normalId,
    retiredId: retiredId!,
    reason: retired!.reason,
    ...(retired!.replacedBy === undefined ? {} : { replacedBy: retired!.replacedBy }),
  });
  if (release === undefined) {
    if (live !== undefined) return { kind: "forward", id: normalId, href: live.href };
    return retired === undefined ? { kind: "unknown-id", id: normalId } : retiredResult();
  }
  if (retired !== undefined) return retiredResult();
  return live === undefined
    ? { kind: "unknown-id", id: normalId }
    : { kind: "release-without-pages", id: normalId, release, href: live.href };
}
