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
 * Unit tests of the site build and the identifier lookup, in addition to the self-tests of
 * `scripts/site.ts`. They run with `node --import tsx --test scripts/site.test.ts`.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

import * as fc from "fast-check";

import { buildIdIndex, buildReleases, gitLinkSource, liveIdentifiers, parseSpekIndex, plan, readRetired, type LinkSource } from "./site.js";
import { readPrefixes, run as runAutolinks, type Gh } from "./autolinks.js";
import type { Files } from "@cairn-proofs/spec-ids";
import { normalizeId, normalizeVersion, resolve, type IdIndex } from "../site/lookup.js";

const git = (dir: string, ...args: string[]) =>
  execFileSync(
    "git",
    ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", "-c", "tag.gpgsign=false", ...args],
    { cwd: dir, stdio: "ignore" },
  );

function tempRepo(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "site-links-"));
  execFileSync("git", ["init", "-q", dir]);
  return dir;
}

function write(dir: string, file: string, text: string): void {
  fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  fs.writeFileSync(path.join(dir, file), text);
}

function commit(dir: string, message: string): void {
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", message);
}

test("parseSpekIndex publishes canonical identifiers and keeps the valid entries", () => {
  const out = parseSpekIndex([
    { id: "BMB-0001.002", kind: "scenario", href: "#a" },
    { id: "bad", kind: "requirement", href: "#b" },
    { id: "WID-12.3", kind: "scenario", href: "#c", extra: true },
  ]);
  assert.deepEqual(out.entries, [
    { id: "BMB-001.02", kind: "scenario", href: "#a" },
    { id: "WID-012.03", kind: "scenario", href: "#c" },
  ]);
  assert.equal(out.failures.length, 1);
  assert.match(out.failures[0], /bad/);
});

test("parseSpekIndex rejects an oversized numeric identifier without throwing", () => {
  const out = parseSpekIndex([{ id: `BMB-${"9".repeat(30)}`, kind: "requirement", href: "#a" }]);
  assert.deepEqual(out.entries, []);
  assert.equal(out.failures.length, 1);
  assert.match(out.failures[0], /form of an identifier/);
});

test("readRetired rejects an oversized numeric identifier and replacement without throwing", () => {
  const huge = `BMB-${"9".repeat(30)}`;
  const ledgers = [
    `retired:\n  - id: ${huge}\n    reason: Gone.\n`,
    `retired:\n  - id: BMB-001\n    reason: Gone.\n    replaced_by: ${huge}\n`,
  ];
  const read = (text: string) => {
    try {
      const out = readRetired(text);
      return { failures: out.failures.length, entries: Object.keys(out.retired).length };
    } catch (error) {
      return { threw: (error as Error).message };
    }
  };
  assert.deepEqual(ledgers.map(read), [
    { failures: 1, entries: 0 },
    { failures: 1, entries: 0 },
  ]);
});

test("liveIdentifiers ignores Markdown outside the spec paths", () => {
  const files: Files = {
    "openspec/specs/a/spec.md":
      "# t Specification\n\n## Requirements\n\n### Requirement: BMB-001 A\n\n#### Scenario: BMB-001.01 S",
    "openspec/specs/a/notes.md": "### Requirement: BMB-002 B",
    "docs/spec.md": "### Requirement: BMB-003 C",
    "openspec/specs/b/spec.md": "### Requirement: FAC-001 D",
  };
  const out = liveIdentifiers(files);
  assert.deepEqual([...out.live].sort(), ["BMB-001", "BMB-001.01", "FAC-001"]);
  assert.deepEqual(out.failures, []);
});

test("buildIdIndex orders live and retired identifiers", () => {
  const out = buildIdIndex(
    [
      { id: "BMB-001.02", kind: "scenario", href: "#b" },
      { id: "BMB-001", kind: "requirement", href: "#a" },
    ],
    { "YML-011": { reason: "y" }, "FAC-001.02": { reason: "f" }, "MDL-004": { reason: "m" } },
  );
  assert.equal(out.version, "main");
  assert.deepEqual(Object.keys(out.ids), ["BMB-001", "BMB-001.02"]);
  assert.deepEqual(out.ids["BMB-001.02"], { href: "#b" });
  assert.deepEqual(Object.keys(out.retired), ["FAC-001.02", "MDL-004", "YML-011"]);
});
test("readRetired rejects a blank reason and a non-identifier replacement", () => {
  const blank = readRetired("retired:\n  - id: BMB-001\n    reason: '  '\n");
  const replacement = readRetired("retired:\n  - id: BMB-001\n    reason: Gone.\n    replaced_by: 5\n");
  assert.deepEqual([blank.failures.length, Object.keys(blank.retired).length], [1, 0]);
  assert.deepEqual([replacement.failures.length, Object.keys(replacement.retired).length], [1, 0]);
});
test("buildReleases rejects a tag without v or build metadata", () => {
  const noLinks: LinkSource = { commit: "c".repeat(40), main: [], release: () => [] };
  const published = (tag: string) => ({
    tag,
    url: `https://example.test/${tag}`,
    published: "2026-01-01T00:00:00Z",
    assets: [
      { name: `oscal-bindings-specs-${tag.slice(1)}.tar.gz`, url: "https://example.test/a" },
      { name: "SHA256SUMS", url: "https://example.test/s" },
    ],
    sha256sums: `${"a".repeat(64)}  oscal-bindings-specs-${tag.slice(1)}.tar.gz\n`,
  });
  const valid = buildReleases([published("v0.13.0+oscal.1.2.3")], noLinks);
  assert.deepEqual(valid.failures, []);
  assert.deepEqual(
    valid.releases.map((r) => [r.version, r.tag, r.archive.name]),
    [["0.13.0", "v0.13.0+oscal.1.2.3", "oscal-bindings-specs-0.13.0+oscal.1.2.3.tar.gz"]],
  );
  for (const tag of ["0.13.0", "v0.13.0"]) {
    const invalid = buildReleases([published(tag)], noLinks);
    assert.deepEqual(invalid.releases, []);
    assert.equal(invalid.failures.length, 1);
    assert.match(invalid.failures[0], new RegExp(tag.replace(/\./g, "\\.")));
  }
});
test("buildReleases selects the archive by its exact name", () => {
  const tag = "v0.13.0+oscal.1.2.3";
  const name = "oscal-bindings-specs-0.13.0+oscal.1.2.3.tar.gz";
  const out = buildReleases(
    [
      {
        tag,
        url: "https://example.test/release",
        published: "2026-01-01T00:00:00Z",
        assets: [
          { name: "oscal-bindings-specs-0.13.0.tar.gz", url: "https://example.test/wrong" },
          { name, url: "https://example.test/right" },
          { name: "SHA256SUMS", url: "https://example.test/sums" },
        ],
        sha256sums: `${"b".repeat(64)}  ${name}\n`,
      },
    ],
    { commit: "c".repeat(40), main: [], release: () => [] },
  );
  assert.deepEqual(out.failures, []);
  assert.deepEqual(out.releases[0].archive, { name, url: "https://example.test/right", sha256: "b".repeat(64) });
});
test("gitLinkSource links docs but no manifest for an invalid main version", () => {
  const dir = tempRepo();
  try {
    write(dir, "docs/a.md", "a");
    write(dir, "manifest/1.2.3/names.json", "{}");
    commit(dir, "one");
    const links = gitLinkSource(dir, "not-a-version");
    assert.deepEqual(links.main.map((l) => l.label), ["docs/a.md"]);
    assert.equal(links.commit, execFileSync("git", ["rev-parse", "HEAD"], { cwd: dir, encoding: "utf8" }).trim());
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
test("gitLinkSource gives no file links for a tag without build metadata", () => {
  const dir = tempRepo();
  try {
    write(dir, "manifest/1.2.3/names.json", "{}");
    commit(dir, "one");
    git(dir, "tag", "v0.1.0");
    git(dir, "tag", "v0.1.0+oscal.1.2.3");
    const links = gitLinkSource(dir, "0.1.0+oscal.1.2.3");
    assert.deepEqual(links.release("v0.1.0"), []);
    assert.deepEqual(
      links.release("v0.1.0+oscal.1.2.3").map((l) => l.label),
      ["manifest/1.2.3/names.json"],
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
test("plan passes on a complete in-memory site", () => {
  const banner = "Unreleased: this page shows the main branch, not a release.";
  const links: LinkSource = {
    commit: "c".repeat(40),
    main: [{ label: "docs/a.md", url: "https://example.test/a" }],
    release: () => [{ label: "manifest/1.2.3/names.json", url: "https://example.test/n" }],
  };
  const archive = "oscal-bindings-specs-0.13.0+oscal.1.2.3.tar.gz";
  const out = plan({
    files: {
      "openspec/specs/a/spec.md":
        "# t Specification\n\n## Requirements\n\n### Requirement: BMB-001 A\n\n#### Scenario: BMB-001.01 B",
      "openspec/spec-ids.yaml":
        "prefixes:\n  BMB:\n    capability: b\n    next: 2\nretired:\n  - id: FAC-001.02\n    reason: Gone.\n",
    },
    spekIndex: [
      { id: "BMB-001", kind: "requirement", href: "#/r" },
      { id: "BMB-001.01", kind: "scenario", href: "#/s" },
    ],
    releases: [
      {
        tag: "v0.13.0+oscal.1.2.3",
        url: "https://example.test/release",
        published: "2026-01-01T00:00:00Z",
        assets: [
          { name: archive, url: "https://example.test/archive" },
          { name: "SHA256SUMS", url: "https://example.test/sums" },
        ],
        sha256sums: `${"a".repeat(64)}  ${archive}\n`,
      },
    ],
    mainHtml: `<html>${banner}</html>`,
    mainFile: "_site/main/index.html",
    banner,
    links,
  });
  assert.deepEqual(out.failures, []);
  assert.deepEqual(Object.keys(out.ids.ids), ["BMB-001", "BMB-001.01"]);
  assert.deepEqual(Object.keys(out.ids.retired), ["FAC-001.02"]);
  assert.deepEqual(out.versions.releases.map((r) => [r.version, r.links]), [["0.13.0", links.release("v0.13.0+oscal.1.2.3")]]);
  assert.deepEqual(out.versions.main, { commit: links.commit, links: links.main });
});
test("plan reports every failing input", () => {
  const out = plan({
    files: {
      "openspec/specs/a/spec.md":
        "# t Specification\n\n## Requirements\n\n### Requirement: BMB-001 A\n\n#### Scenario: BMB-001.01 B",
      "openspec/spec-ids.yaml": "retired:\n  - id: FAC-001.02\n",
    },
    spekIndex: [
      { id: "BMB-001", kind: "requirement", href: "#/r" },
      { id: "BMB-999", kind: "requirement", href: "#/z" },
    ],
    releases: [
      {
        tag: "latest",
        url: "https://example.test/release",
        published: "2026-01-01T00:00:00Z",
        assets: [],
        sha256sums: "",
      },
    ],
    mainHtml: undefined,
    mainFile: "_site/main/index.html",
    banner: "Unreleased",
    links: { commit: "c".repeat(40), main: [], release: () => [] },
  });
  assert.equal(out.failures.length, 5);
  for (const text of ["BMB-001.01", "BMB-999", "no identifier or no reason", "latest", "does not exist"]) {
    assert.ok(out.failures.some((failure) => failure.includes(text)), `no failure names ${text}: ${out.failures.join(" | ")}`);
  }
});
test("resolve gives a bad version precedence over an unknown identifier", () => {
  const index: IdIndex = { version: "main", ids: {}, retired: {} };
  const versions = [{ version: "0.13.0", tag: "v0.13.0+oscal.1.2.3", url: "https://example.test/release" }];
  assert.deepEqual(resolve("BMB-999", "x.y", versions, index), { kind: "bad-version" });
});
test("resolve reads a blank version, as the page form sends it, as no version", () => {
  const index: IdIndex = { version: "main", ids: { "BMB-001": { href: "#/r" } }, retired: {} };
  const forward = { kind: "forward", id: "BMB-001", href: "#/r" };
  assert.deepEqual(resolve("BMB-001", "", [], index), forward);
  assert.deepEqual(resolve("BMB-001", "  ", [], index), forward);
});
test("resolve retires a scenario of a retired requirement for a release version", () => {
  const index: IdIndex = {
    version: "main",
    ids: { "BMB-001": { href: "#/r" }, "BMB-001.02": { href: "#/s" } },
    retired: { "BMB-001": { reason: "Requirement retired.", replacedBy: "PRS-010" } },
  };
  const versions = [{ version: "0.13.0", tag: "v0.13.0+oscal.1.2.3", url: "https://example.test/release" }];
  assert.deepEqual(resolve("BMB-001.02", "0.13.0", versions, index), {
    kind: "retired",
    id: "BMB-001.02",
    retiredId: "BMB-001",
    reason: "Requirement retired.",
    replacedBy: "PRS-010",
  });
});
test("normalizeId trims Unicode edge white space and does not fold non-ASCII case", () => {
  assert.equal(normalizeId(" bmb-1.2 "), "BMB-001.02");
  assert.equal(normalizeId("ßMB-001"), undefined);
  assert.equal(normalizeId("ＢＭＢ-001"), undefined);
});
test("normalizeVersion rejects an otherwise valid value above the length limit", () => {
  const boundary = `1.2.3-${"a".repeat(58)}`;
  const above = `1.2.3-${"a".repeat(59)}`;
  assert.equal(boundary.length, 64);
  assert.equal(above.length, 65);
  assert.equal(normalizeVersion(boundary), boundary);
  assert.equal(normalizeVersion(above), undefined);
});
test("autolinks reports a malformed ledger", () => {
  const out = readPrefixes("prefixes: [\n");
  assert.deepEqual(out.prefixes, []);
  assert.equal(out.failures.length, 1);
  assert.match(out.failures[0], /not valid YAML/);
});
test("autolinks stops on malformed gh output before it creates an autolink", () => {
  const calls: string[][] = [];
  const gh: Gh = (args) => {
    calls.push(args);
    return "not json\n";
  };
  const out: string[] = [];
  const err: string[] = [];
  const code = runAutolinks({ repo: "o/r", apply: true }, ["BMB"], gh, (t) => out.push(t), (t) => err.push(t));
  assert.equal(code, 1);
  assert.equal(calls.length, 1);
  assert.deepEqual(out, []);
  assert.equal(err.length, 1);
  assert.match(err[0], /^gh failed: /);
});
test("normalizeId is idempotent for arbitrary strings", () => {
  fc.assert(
    fc.property(fc.string(), (raw) => {
      const once = normalizeId(raw);
      return once === undefined || (once.length <= 32 && normalizeId(once) === once);
    }),
    { numRuns: 200 },
  );
});
test("resolve returns a known result for arbitrary query values", () => {
  const index: IdIndex = {
    version: "main",
    ids: { "BMB-001": { href: "#/r" }, "BMB-001.02": { href: "#/s" } },
    retired: { "YML-011": { reason: "r", replacedBy: "PRS-010" }, "MDL-004": { reason: "m" } },
  };
  const versions = [{ version: "0.13.0", tag: "v0.13.0+oscal.1.2.3", url: "https://example.test/release" }];
  const ids = fc.oneof(
    fc.string(),
    fc.constantFrom("BMB-001", "BMB-001.02", "YML-011", "MDL-004.01", "BMB-999", "bmb-1.2", "BMB"),
  );
  const versionValues = fc.oneof(
    fc.string(),
    fc.constantFrom("main", "0.13.0", "9.9.9", "x.y", "v0.13.0+oscal.1.2.3", "0.13.0 oscal.1.2.3"),
  );
  const kinds = new Set([
    "home",
    "bad-id",
    "bad-version",
    "unknown-version",
    "unknown-id",
    "forward",
    "retired",
    "release-without-pages",
  ]);
  fc.assert(
    fc.property(fc.option(ids, { nil: null }), fc.option(versionValues, { nil: null }), (id, version) => {
      const result = resolve(id, version, versions, index);
      return kinds.has(result.kind);
    }),
    { numRuns: 200 },
  );
});
