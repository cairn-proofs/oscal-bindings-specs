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
 * Builds the published site of the specs and checks that each live identifier has a target in it
 * (openspec/specs/spec-site). The site is the directory `_site/`, which GitHub Pages serves.
 *
 * `--build` reads these inputs and writes these files. It makes no network call: the workflow gathers the inputs first.
 *
 * 1. `--spek-index <file>` is the identifier index that the spek action writes (`id-index-path`): a JSON array of
 *    `{ "id", "kind", "href" }`. `--releases <file>` is the list of the published releases:
 *    `{ "tag", "url", "published", "assets": [{ "name", "url" }], "sha256sums" }` for each release, where `sha256sums` is
 *    the text of its `SHA256SUMS` asset. `--out <dir>` is the site directory, `_site` by default. `--banner <text>` is
 *    the text that each page under `main/` states.
 * 2. The build writes `<out>/ids/main.json` (the live identifiers with their targets, and the retired identifiers of
 *    openspec/spec-ids.yaml), `<out>/versions.json` (the release list), `<out>/index.html` (a copy of site/index.html)
 *    and `<out>/site.js` (site/site.ts bundled for the browser). It does not write `<out>/main/index.html`: the spek
 *    action wrote it.
 * 3. The build is the identifier check. It fails, and writes no file, when:
 *    1. A live requirement or scenario identifier of openspec/specs/ has no entry in the spek index.
 *    2. The spek index has an identifier that is not live.
 *    3. The spek index is not valid: not a JSON array, an entry without a string `id` that has the form of an
 *       identifier, a `kind` that is not `requirement` or `scenario`, an `href` that is not a string that starts with
 *       `#`, or an identifier on two entries.
 *    4. A spec heading has no well-formed identifier.
 *    5. Two entries of the spek index have the same `href`.
 *    6. `<out>/main/index.html` does not exist or does not hold the banner text.
 *    7. The release list or the ledger is not valid: a tag that is not a version, two releases with one version, a
 *       release without its archive or its `SHA256SUMS` asset, a `SHA256SUMS` text that is not one line for the
 *       archive, or a retired entry without an identifier or a reason.
 * 4. Each failure goes to stderr with the prefix `[site]`, and the exit code is 1. An unknown option gives exit code 2.
 *
 *   npm run site:build -- --spek-index tmp/spek-ids.json --releases tmp/releases.json --out _site --banner "<text>"
 *   npm run site:self-test    run the self-test on in-memory inputs and on a temporary git repository
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { build } from "esbuild";
import YAML from "yaml";

import {
  MAIN,
  normalizeId,
  normalizeVersion,
  REPOSITORY_URL,
  resolve,
  type IdIndex,
  type Link,
  type ReleaseEntry,
  type Result,
  type VersionsFile,
} from "../site/lookup.js";
import { ID, LEDGER, parseSpec, render } from "./spec-ids.js";
import { readRepository, SPEC_PATH, type Files } from "./spec-markdown.js";
import { parseVersion, precedence } from "./version-lib.js";

const SITE_SOURCES = "site";
const DEFAULT_OUT = "_site";

/** One entry of the spek identifier index, with the identifier in the published form. */
export interface SpekEntry {
  id: string;
  kind: "requirement" | "scenario";
  href: string;
}

/** The files of a repository that the site links, by name. */
export interface LinkSource {
  /** The commit that the site shows as `main`. */
  commit: string;
  /** The links of `main`. */
  main: Link[];
  /** The links of the release with the tag `tag`: the files that exist at the tag. */
  release(tag: string): Link[];
}

/** The text of `value` for a message. */
const show = (value: unknown) => JSON.stringify(value) ?? String(value);

/**
 * The identifier `id` in the published form, or undefined when it has no identifier form or its numbers are too
 * large to keep exactly. The first check keeps the exact form rule of the callers: `normalizeId` also accepts lower
 * case and surrounding white space, which a heading, a spek entry and a ledger entry do not allow.
 */
function published(id: string): string | undefined {
  return ID.test(id) ? normalizeId(id) : undefined;
}

/** The identifiers of the headings of the main specs in `files`, in the published form, and the heading failures. */
export function liveIdentifiers(files: Files): { live: Set<string>; failures: string[] } {
  const live = new Set<string>();
  const failures: string[] = [];
  for (const [file, text] of Object.entries(files)) {
    if (!SPEC_PATH.test(file)) continue;
    const { headings, bad } = parseSpec(file, text);
    failures.push(...bad);
    for (const heading of headings) if (heading.id !== undefined) live.add(render(heading.id));
  }
  return { live, failures };
}

/** The entries of the spek identifier index `raw`, and the failures of its shape. */
export function parseSpekIndex(raw: unknown): { entries: SpekEntry[]; failures: string[] } {
  const entries: SpekEntry[] = [];
  const failures: string[] = [];
  if (!Array.isArray(raw)) return { entries, failures: ["the spek identifier index is not a JSON array."] };
  const seen = new Set<string>();
  raw.forEach((item, position) => {
    const where = `entry ${position} of the spek identifier index`;
    const entry = item as Record<string, unknown> | null;
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
      failures.push(`${where} is not an object.`);
      return;
    }
    const id = typeof entry.id === "string" && ID.test(entry.id) ? published(entry.id) : undefined;
    if (id === undefined) {
      failures.push(`${where} has no \`id\` with the form of an identifier: ${show(entry.id)}.`);
      return;
    }
    if (entry.kind !== "requirement" && entry.kind !== "scenario") {
      failures.push(`${where} (${id}) has a \`kind\` that is neither "requirement" nor "scenario": ${show(entry.kind)}.`);
      return;
    }
    if (typeof entry.href !== "string" || !entry.href.startsWith("#")) {
      failures.push(`${where} (${id}) has an \`href\` that is not a string that starts with "#": ${show(entry.href)}.`);
      return;
    }
    if (seen.has(id)) {
      failures.push(`the spek identifier index has ${id} on two entries.`);
      return;
    }
    seen.add(id);
    entries.push({ id, kind: entry.kind, href: entry.href });
  });
  return { entries, failures };
}

/**
 * The failures of the comparison of the live identifiers with the entries of the spek index: a live identifier without
 * an entry, an entry that is not live, and an `href` on two entries. Each failure names every identifier concerned.
 */
export function compareIdentifiers(live: ReadonlySet<string>, entries: readonly SpekEntry[]): string[] {
  const failures: string[] = [];
  const indexed = new Set(entries.map((e) => e.id));
  const missing = [...live].filter((id) => !indexed.has(id)).sort();
  const extra = [...indexed].filter((id) => !live.has(id)).sort();
  if (missing.length > 0) failures.push(`the spek index has no entry for the live identifier(s) ${missing.join(", ")}.`);
  if (extra.length > 0) failures.push(`the spek index has an entry for ${extra.join(", ")}, which no spec declares.`);
  const byHref = new Map<string, string[]>();
  for (const e of entries) byHref.set(e.href, [...(byHref.get(e.href) ?? []), e.id]);
  for (const [href, ids] of byHref) {
    if (ids.length > 1) failures.push(`the spek index has the href ${href} on ${ids.sort().join(" and ")}.`);
  }
  return failures;
}

/** The failures of the banner check: `html` is the text of the file `file`, or undefined when it does not exist. */
export function checkBanner(html: string | undefined, banner: string, file: string): string[] {
  if (html === undefined) return [`${file} does not exist, so it cannot state the banner.`];
  return html.includes(banner) ? [] : [`${file} does not hold the banner text ${show(banner)}.`];
}

/**
 * The retired identifiers of the ledger text, in the published form, with each reason and replacement. The ledger
 * is read here and not by `parseLedger`, because that function drops the reason, and the generated binding checker
 * bundles it.
 */
export function readRetired(text: string | undefined): { retired: IdIndex["retired"]; failures: string[] } {
  const retired: IdIndex["retired"] = {};
  const failures: string[] = [];
  if (text === undefined) return { retired, failures: [`${LEDGER} does not exist.`] };
  let data: unknown;
  try {
    data = YAML.parse(text);
  } catch (error) {
    return { retired, failures: [`${LEDGER} is not valid YAML: ${(error as Error).message}`] };
  }
  const list = (data as { retired?: unknown } | null)?.retired;
  if (list === undefined) return { retired, failures };
  if (!Array.isArray(list)) return { retired, failures: [`${LEDGER}: \`retired\` is not a list.`] };
  list.forEach((item: { id?: unknown; reason?: unknown; replaced_by?: unknown } | null, position) => {
    const id = typeof item?.id === "string" ? published(item.id) : undefined;
    if (id === undefined || typeof item?.reason !== "string" || item.reason.trim() === "") {
      failures.push(`${LEDGER}: retired entry ${position} has no identifier or no reason.`);
      return;
    }
    const replacedBy = typeof item.replaced_by === "string" ? published(item.replaced_by) : undefined;
    if (item.replaced_by !== undefined && replacedBy === undefined) {
      failures.push(`${LEDGER}: the retired entry ${id} has a \`replaced_by\` that is not an identifier.`);
      return;
    }
    retired[id] = { reason: item.reason.trim(), ...(replacedBy === undefined ? {} : { replacedBy }) };
  });
  return { retired, failures };
}

/** The identifier index of main: the entries of the spek index and the retired identifiers, ordered by identifier. */
export function buildIdIndex(entries: readonly SpekEntry[], retired: IdIndex["retired"]): IdIndex {
  const order = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
  const ids: IdIndex["ids"] = {};
  for (const e of [...entries].sort((a, b) => order(a.id, b.id))) ids[e.id] = { href: e.href };
  const sorted: IdIndex["retired"] = {};
  for (const id of Object.keys(retired).sort(order)) sorted[id] = retired[id];
  return { version: MAIN, ids, retired: sorted };
}

/** A published release of the release list file. */
interface PublishedRelease {
  tag: string;
  url: string;
  published: string;
  assets: Array<{ name: string; url: string }>;
  sha256sums: string;
}

function isPublishedRelease(value: unknown): value is PublishedRelease {
  const r = value as Record<string, unknown> | null;
  return (
    typeof r === "object" &&
    r !== null &&
    typeof r.tag === "string" &&
    typeof r.url === "string" &&
    typeof r.published === "string" &&
    typeof r.sha256sums === "string" &&
    Array.isArray(r.assets) &&
    r.assets.every((a) => typeof a?.name === "string" && typeof a?.url === "string")
  );
}

/**
 * The release list: the releases of `raw` in descending version precedence, each with the links that `links` gives for
 * its tag. The version of a release is its tag without the leading `v` and without the build metadata.
 */
export function buildReleases(raw: unknown, links: LinkSource): { releases: ReleaseEntry[]; failures: string[] } {
  const releases: Array<{ entry: ReleaseEntry; order: ReturnType<typeof parseVersion> & object }> = [];
  const failures: string[] = [];
  if (!Array.isArray(raw)) return { releases: [], failures: ["the release list is not a JSON array."] };
  const byVersion = new Map<string, string>();
  raw.forEach((item, position) => {
    if (!isPublishedRelease(item)) {
      failures.push(`entry ${position} of the release list is not a release with a tag, a url, a publication time, assets and sha256sums.`);
      return;
    }
    const full = item.tag.startsWith("v") ? item.tag.slice(1) : item.tag;
    const parsed = item.tag.startsWith("v") ? parseVersion(full) : undefined;
    if (parsed === undefined) {
      failures.push(`the tag ${item.tag} does not parse as a version of the contract store.`);
      return;
    }
    const version = parsed.core.join(".");
    const other = byVersion.get(version);
    if (other !== undefined) {
      failures.push(`the tags ${other} and ${item.tag} have the same version ${version}.`);
      return;
    }
    byVersion.set(version, item.tag);
    const archiveName = `oscal-bindings-specs-${full}.tar.gz`;
    const archive = item.assets.find((a) => a.name === archiveName);
    if (archive === undefined || !item.assets.some((a) => a.name === "SHA256SUMS")) {
      failures.push(`the release ${item.tag} has no asset ${archive === undefined ? archiveName : "SHA256SUMS"}.`);
      return;
    }
    const lines = item.sha256sums.replace(/\n$/, "").split("\n");
    const sum = lines.length === 1 ? /^([0-9a-f]{64}) {2}(.+)$/.exec(lines[0]) : null;
    if (sum === null || sum[2] !== archiveName) {
      failures.push(`the SHA256SUMS of the release ${item.tag} is not one line "<sha256>  ${archiveName}".`);
      return;
    }
    releases.push({
      order: parsed,
      entry: {
        version,
        tag: item.tag,
        url: item.url,
        published: item.published,
        archive: { name: archiveName, url: archive.url, sha256: sum[1] },
        links: links.release(item.tag),
      },
    });
  });
  releases.sort((a, b) => precedence(b.order, a.order));
  return { releases: releases.map((r) => r.entry), failures };
}

/** The URL of `file` on GitHub at the git ref `ref`. A tag goes into the URL with its `+` encoded. */
const blobUrl = (ref: string, file: string) => `${REPOSITORY_URL}/blob/${encodeURIComponent(ref)}/${file}`;

/** The manifest files and the corpus case index of the OSCAL release `oscal`, as repository paths. */
const generatedFiles = (oscal: string) => [
  `manifest/${oscal}/names.json`,
  `manifest/${oscal}/constraints.json`,
  `corpus/${oscal}/cases.json`,
];

/**
 * The links of the checkout at `root`. `main` links each file of docs/ with the extension `.md` and each manifest file
 * that exists in the working tree. A release links the manifest files that exist at its tag (`git cat-file -e`), with
 * the OSCAL release from the build metadata of the tag. A release without a file has no link for it.
 */
export function gitLinkSource(root: string, mainVersion: string): LinkSource {
  const git = (...args: string[]) => execFileSync("git", args, { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const exists = (ref: string, file: string) => {
    try {
      git("cat-file", "-e", `${ref}:${file}`);
      return true;
    } catch {
      return false;
    }
  };
  const mainOscal = parseVersion(mainVersion)?.release;
  const docsDir = path.join(root, "docs");
  const docs = fs.existsSync(docsDir) ? fs.readdirSync(docsDir).filter((f) => f.endsWith(".md")).sort() : [];
  const mainFiles = [
    ...docs.map((f) => `docs/${f}`),
    ...(mainOscal === undefined ? [] : generatedFiles(mainOscal).filter((f) => fs.existsSync(path.join(root, f)))),
  ];
  return {
    commit: git("rev-parse", "HEAD").trim(),
    main: mainFiles.map((file) => ({ label: file, url: blobUrl(MAIN, file) })),
    release(tag) {
      const oscal = parseVersion(tag.replace(/^v/, ""))?.release;
      if (oscal === undefined) return [];
      return generatedFiles(oscal)
        .filter((file) => exists(tag, file))
        .map((file) => ({ label: file, url: blobUrl(tag, file) }));
    },
  };
}

/** The inputs of the build. The file inputs are read by the caller, so that the check runs on in-memory text. */
export interface BuildInput {
  /** The Markdown files of the repository, and the ledger. */
  files: Files;
  /** The parsed JSON of the spek identifier index. */
  spekIndex: unknown;
  /** The parsed JSON of the release list. */
  releases: unknown;
  /** The text of `<out>/main/index.html`, or undefined when it does not exist. */
  mainHtml: string | undefined;
  /** The path of the file of `mainHtml`, for the messages. */
  mainFile: string;
  banner: string;
  links: LinkSource;
}

/** The files that the build writes, or the failures that stop it. A build with a failure writes nothing. */
export function plan(input: BuildInput): { failures: string[]; ids: IdIndex; versions: VersionsFile } {
  const { live, failures } = liveIdentifiers(input.files);
  const spek = parseSpekIndex(input.spekIndex);
  failures.push(...spek.failures);
  if (spek.failures.length === 0) failures.push(...compareIdentifiers(live, spek.entries));
  const ledger = readRetired(input.files[LEDGER]);
  failures.push(...ledger.failures);
  const releases = buildReleases(input.releases, input.links);
  failures.push(...releases.failures);
  failures.push(...checkBanner(input.mainHtml, input.banner, input.mainFile));
  return {
    failures,
    ids: buildIdIndex(spek.entries, ledger.retired),
    versions: { main: { commit: input.links.commit, links: input.links.main }, releases: releases.releases },
  };
}

/** The options of `--build`. */
interface Options {
  spekIndex: string;
  releases: string;
  out: string;
  banner: string;
}

/** The options of the command line `args`, or the text of the error that names the problem. */
export function parseOptions(args: string[]): Options | string {
  const values = new Map<string, string>();
  for (let i = 0; i < args.length; i++) {
    const name = args[i];
    if (!["--spek-index", "--releases", "--out", "--banner"].includes(name)) return `unknown option ${name}`;
    const value = args[++i];
    if (value === undefined) return `the option ${name} needs a value`;
    values.set(name, value);
  }
  const need = (name: string) => values.get(name);
  const spekIndex = need("--spek-index");
  const releases = need("--releases");
  const banner = need("--banner");
  if (spekIndex === undefined || releases === undefined || banner === undefined || banner.trim() === "") {
    return "the options --spek-index, --releases and --banner are required, and the banner is not blank";
  }
  return { spekIndex, releases, out: need("--out") ?? DEFAULT_OUT, banner: banner.trim() };
}

/** Reads the JSON file `file`. A file that is missing or is not JSON gives a failure text and no value. */
function readJson(file: string, what: string): { value?: unknown; failure?: string } {
  try {
    return { value: JSON.parse(fs.readFileSync(file, "utf8")) };
  } catch (error) {
    return { failure: `${what} ${file} cannot be read as JSON: ${(error as Error).message}` };
  }
}

/** Runs the build in the repository at `root`. Returns the exit code. */
async function runBuild(root: string, options: Options): Promise<number> {
  const failures: string[] = [];
  const spek = readJson(options.spekIndex, "the spek identifier index");
  const releases = readJson(options.releases, "the release list");
  for (const r of [spek, releases]) if (r.failure !== undefined) failures.push(r.failure);
  const version = fs.existsSync(path.join(root, "VERSION")) ? fs.readFileSync(path.join(root, "VERSION"), "utf8").trim() : "";
  if (parseVersion(version) === undefined) failures.push("the file VERSION does not hold a version of the contract store.");
  if (failures.length > 0) return report(failures);

  const mainFile = path.join(options.out, "main", "index.html");
  const result = plan({
    files: readRepository(root, [LEDGER]),
    spekIndex: spek.value,
    releases: releases.value,
    mainHtml: fs.existsSync(mainFile) ? fs.readFileSync(mainFile, "utf8") : undefined,
    mainFile,
    banner: options.banner,
    links: gitLinkSource(root, version),
  });
  if (result.failures.length > 0) return report(result.failures);

  try {
    fs.mkdirSync(path.join(options.out, "ids"), { recursive: true });
    fs.writeFileSync(path.join(options.out, "ids", "main.json"), `${JSON.stringify(result.ids, null, 2)}\n`);
    fs.writeFileSync(path.join(options.out, "versions.json"), `${JSON.stringify(result.versions, null, 2)}\n`);
    fs.copyFileSync(path.join(root, SITE_SOURCES, "index.html"), path.join(options.out, "index.html"));
    await build({
      entryPoints: [path.join(root, SITE_SOURCES, "site.ts")],
      outfile: path.join(options.out, "site.js"),
      bundle: true,
      format: "iife",
      platform: "browser",
      target: "es2022",
      logLevel: "silent",
    });
  } catch (error) {
    return report([`the site files cannot be written: ${(error as Error).message}`]);
  }
  console.log(
    `site: ${Object.keys(result.ids.ids).length} live and ${Object.keys(result.ids.retired).length} retired identifiers, ` +
      `${result.versions.releases.length} release(s), written to ${options.out}`,
  );
  return 0;
}

/** Prints each failure to stderr with the prefix `[site]` and returns the exit code 1. */
function report(failures: string[]): number {
  for (const failure of failures) console.error(`[site] ${failure}`);
  return 1;
}

/** Runs the self-test cases and prints one line for each. Returns the process exit code. */
async function selfTest(): Promise<number> {
  let failed = 0;
  const check = (name: string, run: () => true | string) => {
    let outcome: true | string;
    try {
      outcome = run();
    } catch (error) {
      outcome = `threw ${(error as Error).message}`;
    }
    if (outcome !== true) failed++;
    console.log(`${outcome === true ? "PASS" : "FAIL"}  ${name}${outcome === true ? "" : `\n      ${outcome}`}`);
  };
  const same = (actual: unknown, expected: unknown): true | string =>
    JSON.stringify(actual) === JSON.stringify(expected) || `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`;

  const release = (tag: string, version: string): ReleaseEntry => ({
    version,
    tag,
    url: `${REPOSITORY_URL}/releases/tag/${tag}`,
    published: "2026-01-01T00:00:00Z",
    archive: { name: `oscal-bindings-specs-${tag.slice(1)}.tar.gz`, url: "https://example.test/a.tar.gz", sha256: "0".repeat(64) },
    links: [],
  });
  const versions = [release("v0.13.0+oscal.1.2.3", "0.13.0"), release("v0.12.0+oscal.1.2.3", "0.12.0")];
  const index: IdIndex = {
    version: MAIN,
    ids: {
      "BMB-001": { href: "#/specs/backmatter-builders#requirement-bmb-001-hash" },
      "BMB-001.02": { href: "#/specs/backmatter-builders#scenario-bmb-001-02-explicit" },
    },
    retired: {},
  };
  const kind = (result: Result) => result.kind;

  console.log("## the identifier URL");
  check("SITE-002.01: a requirement identifier opens its heading", () =>
    same(resolve("BMB-001", null, versions, index), { kind: "forward", id: "BMB-001", href: index.ids["BMB-001"].href }));
  check("SITE-002.02: a scenario identifier opens its heading", () =>
    same(resolve("BMB-001.02", null, versions, index), { kind: "forward", id: "BMB-001.02", href: index.ids["BMB-001.02"].href }));
  check("SITE-002.03: letter case and leading zeros do not matter", () => {
    for (const raw of ["bmb-1.2", "BMB-0001.002", " Bmb-001.02 ", "BMB-1.02"]) {
      const result = resolve(raw, null, versions, index);
      if (result.kind !== "forward" || result.id !== "BMB-001.02") return `${raw} gave ${JSON.stringify(result)}`;
    }
    return same(resolve("BMB-0001", null, versions, index), { kind: "forward", id: "BMB-001", href: index.ids["BMB-001"].href });
  });
  check("SITE-002.04: an identifier that is neither live nor retired", () =>
    same(resolve("BMB-999", null, versions, index), { kind: "unknown-id", id: "BMB-999" }));
  check("SITE-002.05: a value that is not an identifier", () => {
    for (const raw of ["BMB", "BMB-", "B-001", "BMBBMB-001", "BMB-001.", "BMB-001.02.03", "", "BMB-1e3", "\u00dfMB-001"]) {
      if (resolve(raw, null, versions, index).kind !== "bad-id") return `${JSON.stringify(raw)} was not rejected`;
    }
    return true;
  });

  console.log("\n## the version parameter");
  check("SITE-004.01: the version main", () =>
    same(resolve("BMB-001", "main", versions, index), { kind: "forward", id: "BMB-001", href: index.ids["BMB-001"].href }));
  check("SITE-004.02: a release that has no spec pages", () => {
    const result = resolve("BMB-001", "0.13.0", versions, index);
    return same(result, { kind: "release-without-pages", id: "BMB-001", release: versions[0], href: index.ids["BMB-001"].href });
  });
  check("SITE-004.03: the full version with a space for the plus sign", () => {
    const expected = resolve("BMB-001", "0.13.0", versions, index);
    for (const raw of ["0.13.0 oscal.1.2.3", "0.13.0+oscal.1.2.3", "v0.13.0+oscal.1.2.3", "v0.13.0 oscal.1.2.3"]) {
      const outcome = same(resolve("BMB-001", raw, versions, index), expected);
      if (outcome !== true) return `${raw}: ${outcome}`;
    }
    return true;
  });
  check("SITE-004.04: a version that names no release", () =>
    same(resolve("BMB-001", "9.9.9", versions, index), { kind: "unknown-version", version: "9.9.9" }));
  const real = readRetired(fs.readFileSync(path.join(process.cwd(), LEDGER), "utf8"));
  const withRetired: IdIndex = { ...index, retired: real.retired };
  check("SITE-004.05: a retired identifier with a release version", () => {
    const result = resolve("YML-011", "0.13.0", versions, withRetired);
    return same(result, resolve("YML-011", null, versions, withRetired)) === true && result.kind === "retired" || JSON.stringify(result);
  });

  console.log("\n## retired identifiers");
  check("SITE-005.01: a retired identifier with a replacement", () => {
    const result = resolve("YML-011", null, versions, withRetired);
    return result.kind === "retired" && result.replacedBy === "PRS-010" && result.reason !== "" || JSON.stringify(result);
  });
  check("SITE-005.02: a retired identifier without a replacement", () => {
    const result = resolve("FAC-001.02", null, versions, withRetired);
    return result.kind === "retired" && result.replacedBy === undefined && result.reason !== "" || JSON.stringify(result);
  });
  check("SITE-005.03: a scenario of a retired requirement", () => {
    const entry = real.retired["MDL-004"];
    const result = resolve("MDL-004.01", null, versions, withRetired);
    return same(result, { kind: "retired", id: "MDL-004.01", retiredId: "MDL-004", reason: entry.reason, replacedBy: entry.replacedBy });
  });
  check("the real ledger reads without a failure", () => same(real.failures, []));

  console.log("\n## the rules of the lookup");
  check("normalizeId: the published form equals render(canonical(value)) of scripts/spec-ids.ts", () => {
    for (const raw of ["BMB-001", "bmb-1", "BMB-0001.002", "WID-12.3", "ELV-100", "CLI-007.10", "PRS-001.01"]) {
      const expected = published(raw.toUpperCase());
      if (normalizeId(raw) !== expected) return `${raw}: ${normalizeId(raw)} and ${expected}`;
    }
    return true;
  });
  check("normalizeId: values above the length limit and numbers that Number() cannot keep are rejected", () =>
    same(
      [normalizeId(`BMB-${"1".repeat(40)}`), normalizeId("BMB-1234567890123456"), normalizeId("BMB-0000000000000001"), normalizeId(null)],
      [undefined, undefined, "BMB-001", undefined],
    ));
  check("normalizeVersion: main, a leading v, build metadata and the length limit", () =>
    same(
      [
        normalizeVersion("main"),
        normalizeVersion("v1.2.3"),
        normalizeVersion("1.2.3+oscal.1.2.3"),
        normalizeVersion("1.2.3 oscal.1.2.3"),
        normalizeVersion("1.2.3-rc.1"),
        normalizeVersion("vv1.2.3"),
        normalizeVersion("1.2"),
        normalizeVersion("01.2.3"),
        normalizeVersion("1.2.3".padEnd(65, "x")),
        normalizeVersion(" 1.2.3"),
      ],
      ["main", "1.2.3", "1.2.3", "1.2.3", "1.2.3-rc.1", undefined, undefined, undefined, undefined, undefined],
    ));
  check("resolve: a missing id gives home, and a version alone has no effect", () =>
    same([kind(resolve(null, null, versions, index)), kind(resolve(null, "9.9.9", versions, index))], ["home", "home"]));
  check("resolve: the order of the rules", () =>
    same(
      [
        kind(resolve("BMB-999", "9.9.9", versions, index)),
        kind(resolve("BMB", "9.9.9", versions, index)),
        kind(resolve("BMB-001", "x.y", versions, index)),
        kind(resolve("BMB", "x.y", versions, index)),
        kind(resolve("BMB-001", "v".repeat(70), versions, index)),
        kind(resolve("BMB-001", "main", versions, index)),
        kind(resolve("BMB-999", "0.13.0", versions, index)),
      ],
      ["unknown-version", "bad-id", "bad-version", "bad-id", "bad-version", "forward", "unknown-id"],
    ));
  check("resolve: an identifier that is an object property name is not found", () =>
    same([kind(resolve("BMB-001", null, versions, { ...index, ids: {} })), kind(resolve("TOS-001", null, versions, index))], ["unknown-id", "unknown-id"]));

  console.log("\n## the identifier check");
  const spec = (...headings: string[]) => `# t Specification\n\n## Requirements\n\n${headings.join("\n\n")}\n`;
  const specFiles = (text: string): Files => ({ "openspec/specs/backmatter-builders/spec.md": text });
  const live = liveIdentifiers(specFiles(spec("### Requirement: BMB-001 A", "#### Scenario: BMB-001.01 B", "#### Scenario: BMB-001.02 C")));
  const fullIndex: SpekEntry[] = [
    { id: "BMB-001", kind: "requirement", href: "#/s#a" },
    { id: "BMB-001.01", kind: "scenario", href: "#/s#b" },
    { id: "BMB-001.02", kind: "scenario", href: "#/s#c" },
  ];
  check("the live identifiers are the identifiers of the headings", () => same([...live.live].sort(), ["BMB-001", "BMB-001.01", "BMB-001.02"]));
  check("SITE-003.01: a live identifier without a target fails", () => {
    const out = compareIdentifiers(live.live, fullIndex.filter((e) => e.id !== "BMB-001.02"));
    return same(out.length === 1 && out[0].includes("BMB-001.02"), true);
  });
  check("SITE-003.02: a target for an identifier that is not live fails", () => {
    const out = compareIdentifiers(live.live, [...fullIndex, { id: "BMB-999", kind: "requirement", href: "#/s#z" }]);
    return same(out.length === 1 && out[0].includes("BMB-999"), true);
  });
  check("the failure names each identifier that lacks a target", () => {
    const out = compareIdentifiers(live.live, [fullIndex[0]]);
    return same(out.length === 1 && out[0].includes("BMB-001.01, BMB-001.02"), true);
  });
  check("an index that matches the live identifiers passes", () => same(compareIdentifiers(live.live, fullIndex), []));
  check("two entries with one href fail and name both identifiers", () => {
    const out = compareIdentifiers(live.live, [fullIndex[0], fullIndex[1], { ...fullIndex[2], href: "#/s#b" }]);
    return same(out.length === 1 && out[0].includes("BMB-001.01 and BMB-001.02"), true);
  });
  check("a spec heading without a well-formed identifier fails", () =>
    same(liveIdentifiers(specFiles(spec("### Requirement: BMB-1 A"))).failures.length, 1));
  check("the spek index is checked for its shape", () => {
    const bad = (raw: unknown) => parseSpekIndex(raw).failures.length;
    return same(
      [
        bad({}),
        bad([null]),
        bad([{ id: 5, kind: "requirement", href: "#a" }]),
        bad([{ id: "bmb-1", kind: "requirement", href: "#a" }]),
        bad([{ id: "BMB-001", kind: "heading", href: "#a" }]),
        bad([{ id: "BMB-001", kind: "requirement", href: "a" }]),
        bad([{ id: "BMB-001", kind: "requirement", href: 5 }]),
        bad([
          { id: "BMB-001", kind: "requirement", href: "#a" },
          { id: "BMB-1", kind: "requirement", href: "#b" },
        ]),
        bad([{ id: "BMB-001", kind: "requirement", href: "#a" }]),
      ],
      [1, 1, 1, 1, 1, 1, 1, 1, 0],
    );
  });
  check("SITE-001.01: a page of main that states the banner passes, and one that does not fails", () => {
    const banner = "Unreleased: this page shows the main branch, not a release.";
    return same(
      [
        checkBanner(`<html>${banner}</html>`, banner, "_site/main/index.html"),
        checkBanner("<html></html>", banner, "_site/main/index.html").length,
        checkBanner(undefined, banner, "_site/main/index.html").length,
      ],
      [[], 1, 1],
    );
  });

  console.log("\n## the ledger");
  check("a retired entry keeps its reason and its replacement in the published form", () => {
    const out = readRetired("prefixes: {}\nretired:\n  - id: MDL-004\n    reason: >-\n      Folded\n      here.\n    replaced_by: STO-49\n  - id: FAC-001.02\n    reason: Gone.\n");
    return same(out, {
      retired: { "MDL-004": { reason: "Folded here.", replacedBy: "STO-049" }, "FAC-001.02": { reason: "Gone." } },
      failures: [],
    });
  });
  check("a ledger without an identifier or a reason fails", () =>
    same(
      [
        readRetired("retired:\n  - id: MDL-004\n").failures.length,
        readRetired("retired:\n  - reason: x\n").failures.length,
        readRetired("retired: 5\n").failures.length,
        readRetired("retired:\n  - id: MDL-004\n    reason: x\n    replaced_by: nope\n").failures.length,
        readRetired(undefined).failures.length,
        readRetired("a: [\n").failures.length,
        readRetired("prefixes: {}\n").failures.length,
      ],
      [1, 1, 1, 1, 1, 1, 0],
    ));
  check("the retired identifiers are ordered by identifier", () =>
    same(
      Object.keys(buildIdIndex([], { "YML-011": { reason: "a" }, "FAC-001.02": { reason: "b" }, "MDL-004": { reason: "c" } }).retired),
      ["FAC-001.02", "MDL-004", "YML-011"],
    ));

  console.log("\n## the release list");
  const sums = (tag: string) => `${"a".repeat(64)}  oscal-bindings-specs-${tag.slice(1)}.tar.gz\n`;
  const publishedRelease = (tag: string, over: Partial<PublishedRelease> = {}): PublishedRelease => ({
    tag,
    url: `${REPOSITORY_URL}/releases/tag/${encodeURIComponent(tag)}`,
    published: "2026-01-01T00:00:00Z",
    assets: [
      { name: `oscal-bindings-specs-${tag.slice(1)}.tar.gz`, url: `https://example.test/${tag}.tar.gz` },
      { name: "SHA256SUMS", url: "https://example.test/SHA256SUMS" },
    ],
    sha256sums: sums(tag),
    ...over,
  });
  const noLinks: LinkSource = { commit: "c".repeat(40), main: [], release: () => [] };
  const failuresOf = (raw: unknown) => buildReleases(raw, noLinks).failures;
  check("the releases are in descending version precedence, with the short version as the key", () => {
    const out = buildReleases(
      [publishedRelease("v0.9.0+oscal.1.2.3"), publishedRelease("v0.13.0+oscal.1.2.3"), publishedRelease("v0.10.0+oscal.1.2.3")],
      noLinks,
    );
    return same(out.releases.map((r) => [r.version, r.tag]), [
      ["0.13.0", "v0.13.0+oscal.1.2.3"],
      ["0.10.0", "v0.10.0+oscal.1.2.3"],
      ["0.9.0", "v0.9.0+oscal.1.2.3"],
    ]);
  });
  check("an archive name keeps the build metadata and the digest comes from the SHA256SUMS line", () => {
    const out = buildReleases([publishedRelease("v0.13.0+oscal.1.2.3")], noLinks).releases[0];
    return same([out.version, out.archive.name, out.archive.sha256], ["0.13.0", "oscal-bindings-specs-0.13.0+oscal.1.2.3.tar.gz", "a".repeat(64)]);
  });
  check("a tag that is not a version fails and is named", () => {
    const out = failuresOf([publishedRelease("v0.13.0"), publishedRelease("latest")]);
    return same(out.length === 2 && out[0].includes("v0.13.0") && out[1].includes("latest"), true);
  });
  check("two tags with one version fail and are named", () => {
    const out = failuresOf([publishedRelease("v0.13.0+oscal.1.2.3"), publishedRelease("v0.13.0+oscal.1.2.4")]);
    return same(out.length === 1 && out[0].includes("v0.13.0+oscal.1.2.3") && out[0].includes("v0.13.0+oscal.1.2.4"), true);
  });
  check("a release without its archive or its SHA256SUMS asset fails and is named", () => {
    const tag = "v0.13.0+oscal.1.2.3";
    const [archive, sha] = publishedRelease(tag).assets;
    return same(
      [failuresOf([publishedRelease(tag, { assets: [sha] })]), failuresOf([publishedRelease(tag, { assets: [archive] })])].map(
        (out) => out.length === 1 && out[0].includes(tag),
      ),
      [true, true],
    );
  });
  check("a SHA256SUMS text that is not one line for the archive fails", () => {
    const tag = "v0.13.0+oscal.1.2.3";
    const good = sums(tag);
    const texts = [
      "",
      good + good,
      good.replace(/^a{64}/, "A".repeat(64)),
      good.replace("  ", " "),
      good.replace("0.13.0", "0.12.0"),
      `${"a".repeat(63)}  oscal-bindings-specs-${tag.slice(1)}.tar.gz\n`,
    ];
    return same(texts.map((t) => failuresOf([publishedRelease(tag, { sha256sums: t })]).length), texts.map(() => 1));
  });
  check("a release list that is not a list of releases fails", () =>
    same([failuresOf({}).length, failuresOf([{ tag: "v0.1.0+oscal.1.2.3" }]).length, failuresOf([]).length], [1, 1, 0]));

  console.log("\n## the links of the files on GitHub");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "site-"));
  try {
    const git = (...args: string[]) =>
      execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "-c", "tag.gpgsign=false", ...args], {
        cwd: dir,
        stdio: "ignore",
      });
    const write = (file: string, text: string) => {
      fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
      fs.writeFileSync(path.join(dir, file), text);
    };
    execFileSync("git", ["init", "-q", dir]);
    write("manifest/1.2.3/names.json", "{}");
    write("docs/a.md", "a");
    git("add", "-A");
    git("commit", "-q", "-m", "one");
    git("tag", "v0.1.0+oscal.1.2.3");
    write("manifest/1.2.3/constraints.json", "{}");
    write("corpus/1.2.3/cases.json", "{}");
    write("docs/b.md", "b");
    write("docs/notes.txt", "n");
    git("add", "-A");
    git("commit", "-q", "-m", "two");
    git("tag", "v0.2.0+oscal.1.2.3");
    const links = gitLinkSource(dir, "0.2.0+oscal.1.2.3");
    const base = `${REPOSITORY_URL}/blob`;
    check("a release links only the files that exist at its tag, with the tag encoded", () =>
      same(
        [links.release("v0.1.0+oscal.1.2.3"), links.release("v0.2.0+oscal.1.2.3").map((l) => l.label)],
        [
          [{ label: "manifest/1.2.3/names.json", url: `${base}/v0.1.0%2Boscal.1.2.3/manifest/1.2.3/names.json` }],
          ["manifest/1.2.3/names.json", "manifest/1.2.3/constraints.json", "corpus/1.2.3/cases.json"],
        ],
      ));
    check("main links each Markdown file of docs/ and each manifest file", () =>
      same(links.main.map((l) => l.url.slice(base.length)), [
        "/main/docs/a.md",
        "/main/docs/b.md",
        "/main/manifest/1.2.3/names.json",
        "/main/manifest/1.2.3/constraints.json",
        "/main/corpus/1.2.3/cases.json",
      ]));
    check("the site shows the commit of main", () => same(links.commit, execFileSync("git", ["rev-parse", "HEAD"], { cwd: dir, encoding: "utf8" }).trim()));
    check("a tag that the checkout lacks has no links", () => same(links.release("v9.9.9+oscal.1.2.3"), []));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }

  console.log("\n## the command line");
  check("the options are read, and a missing or unknown option is an error", () => {
    const ok = parseOptions(["--spek-index", "a", "--releases", "b", "--banner", " Text "]);
    return same(
      [ok, typeof parseOptions(["--releases", "b", "--banner", "t"]), typeof parseOptions(["--x", "1"]), typeof parseOptions(["--banner"]), typeof parseOptions(["--spek-index", "a", "--releases", "b", "--banner", " "])],
      [{ spekIndex: "a", releases: "b", out: DEFAULT_OUT, banner: "Text" }, "string", "string", "string", "string"],
    );
  });

  console.log(failed ? `\n${failed} FAILED` : "\nall site scenarios pass");
  return failed ? 1 : 0;
}

if (process.argv[1] !== undefined && path.basename(process.argv[1]) === "site.ts") {
  if (process.argv.includes("--self-test")) {
    process.exit(await selfTest());
  } else if (process.argv[2] === "--build") {
    const options = parseOptions(process.argv.slice(3));
    if (typeof options === "string") {
      console.error(`[site] ${options}`);
      process.exit(2);
    }
    process.exit(await runBuild(process.cwd(), options));
  } else {
    console.error("usage: tsx scripts/site.ts --build --spek-index <file> --releases <file> --banner <text> [--out <dir>] | --self-test");
    process.exit(2);
  }
}
