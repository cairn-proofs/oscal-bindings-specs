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
 * Integration tests of `scripts/site.ts --build` in a temporary git repository. They run the real
 * command with `node --import tsx --test scripts/site-build.test.ts`.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TSX = path.join(REPO, "node_modules", ".bin", "tsx");
const SCRIPT = path.join(REPO, "scripts", "site.ts");
const BANNER = "Unreleased: this page shows the main branch, not a release.";

function write(root: string, file: string, text: string): void {
  fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
  fs.writeFileSync(path.join(root, file), text);
}

function git(root: string, ...args: string[]): void {
  execFileSync(
    "git",
    ["-c", "user.name=t", "-c", "user.email=t@example.test", "-c", "commit.gpgsign=false", ...args],
    { cwd: root, stdio: "ignore" },
  );
}

/** A temporary repository with one spec, one retired identifier, one docs file and the site sources. */
function makeRepo(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "site-build-"));
  execFileSync("git", ["init", "-q", dir]);
  write(dir, "VERSION", "0.14.0+oscal.1.2.3\n");
  write(
    dir,
    "openspec/specs/spec-site/spec.md",
    [
      "# spec-site Specification",
      "",
      "## Purpose",
      "",
      "Test.",
      "",
      "## Requirements",
      "",
      "### Requirement: SITE-001 A test requirement",
      "",
      "The system SHALL test.",
      "",
      "#### Scenario: SITE-001.01 A test scenario",
      "",
      "- **WHEN** a test runs",
      "- **THEN** it passes",
      "",
    ].join("\n"),
  );
  write(
    dir,
    "openspec/spec-ids.yaml",
    "prefixes:\n  SITE:\n    capability: spec-site\n    next: 2\nretired:\n  - id: FAC-001.02\n    reason: Gone.\n",
  );
  write(dir, "docs/a.md", "a\n");
  fs.cpSync(path.join(REPO, "site"), path.join(dir, "site"), { recursive: true });
  git(dir, "add", "-A");
  git(dir, "commit", "-q", "-m", "one");
  return dir;
}

function writeJson(root: string, file: string, value: unknown): void {
  write(root, file, `${JSON.stringify(value, null, 2)}\n`);
}

function prepareInputs(root: string): void {
  writeJson(root, "tmp/spek.json", [
    { id: "SITE-001", kind: "requirement", href: "#/r" },
    { id: "SITE-001.01", kind: "scenario", href: "#/s" },
  ]);
  writeJson(root, "tmp/releases.json", []);
  write(root, "_site/main/index.html", `<html>${BANNER}</html>`);
}

interface Run {
  code: number;
  stdout: string;
  stderr: string;
}

function runBuild(root: string, out: string): Run {
  try {
    const stdout = execFileSync(
      TSX,
      [
        SCRIPT,
        "--build",
        "--spek-index",
        path.join(root, "tmp/spek.json"),
        "--releases",
        path.join(root, "tmp/releases.json"),
        "--out",
        out,
        "--banner",
        BANNER,
      ],
      { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
    );
    return { code: 0, stdout, stderr: "" };
  } catch (error) {
    const failure = error as { status?: number; stdout?: string | Buffer; stderr?: string | Buffer };
    return {
      code: failure.status ?? 1,
      stdout: failure.stdout?.toString() ?? "",
      stderr: failure.stderr?.toString() ?? "",
    };
  }
}

function filesUnder(root: string): string[] {
  const out: string[] = [];
  const walk = (dir: string, prefix: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const relative = prefix === "" ? entry.name : `${prefix}/${entry.name}`;
      if (entry.isDirectory()) walk(path.join(dir, entry.name), relative);
      else out.push(relative);
    }
  };
  walk(root, "");
  return out.sort();
}

function snapshot(root: string): Record<string, string> {
  return Object.fromEntries(filesUnder(root).map((file) => [file, fs.readFileSync(path.join(root, file), "utf8")]));
}

test("the build writes the site and a second run changes no byte", () => {
  const dir = makeRepo();
  const out = path.join(dir, "_site");
  try {
    prepareInputs(dir);
    const first = runBuild(dir, out);
    assert.equal(first.code, 0, first.stderr);
    assert.deepEqual(filesUnder(out), ["ids/main.json", "index.html", "main/index.html", "site.js", "versions.json"]);
    const ids = JSON.parse(fs.readFileSync(path.join(out, "ids/main.json"), "utf8"));
    assert.deepEqual(Object.keys(ids.ids), ["SITE-001", "SITE-001.01"]);
    assert.deepEqual(Object.keys(ids.retired), ["FAC-001.02"]);
    const versions = JSON.parse(fs.readFileSync(path.join(out, "versions.json"), "utf8"));
    assert.deepEqual(versions.releases, []);
    assert.deepEqual(versions.main.links.map((l: { label: string }) => l.label), ["docs/a.md"]);
    assert.equal(
      versions.main.commit,
      execFileSync("git", ["rev-parse", "HEAD"], { cwd: dir, encoding: "utf8" }).trim(),
    );
    assert.equal(
      fs.readFileSync(path.join(out, "index.html"), "utf8"),
      fs.readFileSync(path.join(REPO, "site/index.html"), "utf8"),
    );
    assert.ok(fs.readFileSync(path.join(out, "site.js"), "utf8").length > 0);
    const before = snapshot(out);
    const second = runBuild(dir, out);
    assert.equal(second.code, 0, second.stderr);
    assert.deepEqual(snapshot(out), before);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
test("a build with a missing live target writes no file and names the identifier", () => {
  const dir = makeRepo();
  const out = path.join(dir, "_site");
  try {
    prepareInputs(dir);
    writeJson(dir, "tmp/spek.json", [{ id: "SITE-001", kind: "requirement", href: "#/r" }]);
    const run = runBuild(dir, out);
    assert.equal(run.code, 1);
    assert.match(run.stderr, /\[site\]/);
    assert.ok(run.stderr.includes("SITE-001.01"), run.stderr);
    assert.deepEqual(filesUnder(out), ["main/index.html"]);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
test("a build without the banner writes no file and names the page", () => {
  const dir = makeRepo();
  const out = path.join(dir, "_site");
  try {
    prepareInputs(dir);
    write(dir, "_site/main/index.html", "<html>no banner</html>");
    const run = runBuild(dir, out);
    assert.equal(run.code, 1);
    assert.match(run.stderr, /\[site\]/);
    assert.ok(run.stderr.includes("main/index.html"), run.stderr);
    assert.ok(run.stderr.includes("banner"), run.stderr);
    assert.deepEqual(filesUnder(out), ["main/index.html"]);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
