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
 * Checks the Go module of each published release (STO-114). A release whose archive holds `evaluator/go/go.mod` must
 * have the Git tag `evaluator/go/v<MAJOR.MINOR.PATCH>` on the commit of its release tag, and the module at that
 * version, as the Go command downloads and verifies it, must hold the files of `evaluator/go/` of the archive.
 *
 * For each release the check runs these steps:
 *
 * 1. It downloads the archive with `gh release download` and reads `evaluator/go/` and `LICENSE` from it. An archive
 *    with no `evaluator/go/go.mod` gets a notice, and the check goes on with the next release.
 * 2. It derives the module version, `v` and the `MAJOR.MINOR.PATCH` of the release tag, and fails when
 *    `evaluator/go/<version>` names no commit or another commit than the release tag. The check of the release stops
 *    there, because the module cannot be downloaded without the tag.
 * 3. It runs `go mod download -json <module>@<version>` in an empty scratch directory against the public Go module
 *    proxy and the Go checksum database, so the Go command verifies the download. It reads the `Dir` and `Sum` of the
 *    output.
 * 4. It compares the files of `Dir` with `evaluator/go/` of the archive, by name and bytes. Go adds the `LICENSE` of the
 *    repository to the module of a subdirectory that has none, so a `LICENSE` in the module that equals the `LICENSE`
 *    of the archive and has no counterpart in `evaluator/go/` is not a difference.
 *
 * A failure names the release tag and is printed as a GitHub `::error::` line. A failure of one release does not stop
 * the check of the next. The check prints the `Sum` of each module that matches. The exit code is 1 when a failure
 * exists, 2 on a usage error, and 0 otherwise. The clone must hold the release tags and the Go tags, and `GH_TOKEN`
 * must be set for `gh`. The tools are `git`, `gh`, `tar` and `go` (mise.toml). The check reads published releases and
 * the network, so it is not part of `npm run check`.
 *
 *   npm run go-module:check [-- tag...]   the named `v*` releases, or each published `v*` release
 *   npm run go-module:self-test           run the scenarios of STO-114 on in-memory inputs
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

import { readTree, type Files } from "./evaluator.js";

/** The repository whose releases are checked. `GITHUB_REPOSITORY` overrides it, as for scripts/verify-release.sh. */
const REPO = process.env.GITHUB_REPOSITORY ?? "cairn-proofs/oscal-bindings-specs";

/** The directory of the Go module in the archive, and the root of its keys in the archive files. */
const MODULE_DIR = "evaluator/go";

/** The usage text of the script. */
const USAGE = "usage: tsx scripts/check-go-module.ts --check [tag...] | --self-test";

/** The module that the Go command downloaded, with the `Sum` that it computed and verified. */
export interface Download {
  /** The files of the module, with `/` as separator and relative to the module root. */
  files: Files;
  /** The `h1:` hash of the module, as `go mod download -json` prints it. */
  sum: string;
}

/**
 * Where the check gets its inputs. The real source runs `gh`, `git`, `tar` and `go`. The self-test gives memory
 * instead, so the scenarios need no network.
 */
export interface Source {
  /** The tags of the published `v*` releases. */
  releases(): string[];
  /**
   * The files of the archive of a release that matter to the check: each file of `evaluator/go/` with its path from the
   * archive root (`evaluator/go/go.mod`), and `LICENSE`. The map is empty when the archive has no such file.
   * @throws Error when the archive cannot be downloaded or read.
   */
  archive(tag: string): Files;
  /** The commit that a ref names, or undefined when the clone has no such ref. */
  commit(ref: string): string | undefined;
  /**
   * The module `modulePath` at `version`, as the Go command downloads and verifies it.
   * @throws Error when `go` does not start, exits with another code than 0, or reports an error for the module.
   */
  download(modulePath: string, version: string): Download;
}

/** What the check found for one release. */
export interface Outcome {
  /** The failures, each starting with the release tag. Empty when the release passes. */
  failures: string[];
  /** The informational lines: a release with no module, and the `Sum` of a module that matches. */
  notices: string[];
}

/** A release tag: `v`, the three numbers of the version, and optional pre-release and build metadata. */
const RELEASE_TAG = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:[-+][0-9A-Za-z.+-]*)?$/;

/**
 * The module version of a release tag: `v` and the `MAJOR.MINOR.PATCH` of the tag, with no pre-release or build
 * metadata. Go resolves a tag with build metadata to a pseudo-version, so the Go tag cannot carry it. Gives
 * undefined when the tag has no such form.
 */
export function moduleVersion(tag: string): string | undefined {
  const m = RELEASE_TAG.exec(tag);
  return m === null ? undefined : `v${m[1]}.${m[2]}.${m[3]}`;
}

/** The module path in the `module` line of the text of a `go.mod`, with the quotes of a quoted path removed. */
function modulePathOf(goMod: string): string | undefined {
  return /^module\s+(\S+)\s*$/m.exec(goMod)?.[1]?.replace(/^(["`])(.*)\1$/, "$2");
}

/**
 * Checks the Go module of one release against its archive (STO-114). Never throws: each error of the source is a
 * failure of the release.
 */
export function checkRelease(tag: string, source: Source): Outcome {
  const out: Outcome = { failures: [], notices: [] };
  const fail = (message: string) => out.failures.push(`${tag}: ${message}`);
  const version = moduleVersion(tag);
  if (version === undefined) {
    fail("the tag is not a release tag of the form v<MAJOR>.<MINOR>.<PATCH>[+<metadata>].");
    return out;
  }

  let archive: Files;
  try {
    archive = source.archive(tag);
  } catch (error) {
    fail(`cannot read the archive: ${(error as Error).message}`);
    return out;
  }
  const goMod = archive.get(`${MODULE_DIR}/go.mod`);
  if (goMod === undefined) {
    out.notices.push(`${tag}: the archive holds no ${MODULE_DIR}/go.mod, so the release has no Go module to check.`);
    return out;
  }
  const modulePath = modulePathOf(goMod.toString("utf8"));
  if (modulePath === undefined) {
    fail(`${MODULE_DIR}/go.mod of the archive has no module line.`);
    return out;
  }

  const goTag = `${MODULE_DIR}/${version}`;
  const releaseCommit = source.commit(`refs/tags/${tag}`);
  const goCommit = source.commit(`refs/tags/${goTag}`);
  if (releaseCommit === undefined) {
    fail(`the clone has no tag ${tag}.`);
    return out;
  }
  if (goCommit === undefined) {
    fail(`the tag ${goTag} does not exist. Push it on the commit of ${tag}.`);
    return out;
  }
  if (goCommit !== releaseCommit) {
    fail(`the tag ${goTag} names commit ${goCommit}, and ${tag} names commit ${releaseCommit}. Both tags must name the same commit.`);
    return out;
  }

  let module: Download;
  try {
    module = source.download(modulePath, version);
  } catch (error) {
    fail(`go mod download of ${modulePath}@${version} failed: ${(error as Error).message}`);
    return out;
  }

  const expected: Files = new Map();
  for (const [name, content] of archive) if (name.startsWith(`${MODULE_DIR}/`)) expected.set(name.slice(MODULE_DIR.length + 1), content);
  const licence = archive.get("LICENSE");
  const before = out.failures.length;
  for (const [name, content] of expected) {
    const have = module.files.get(name);
    if (have === undefined) fail(`${name} of ${MODULE_DIR}/ is not in the module ${modulePath}@${version}.`);
    else if (!have.equals(content)) fail(`${name} of the module ${modulePath}@${version} differs from ${MODULE_DIR}/${name} of the archive.`);
  }
  for (const [name, content] of module.files) {
    if (expected.has(name)) continue;
    // Go adds the LICENSE of the repository root to the module of a subdirectory that has no LICENSE of its own.
    if (name === "LICENSE" && licence !== undefined && content.equals(licence)) continue;
    fail(`${name} is in the module ${modulePath}@${version}, and it is not in ${MODULE_DIR}/ of the archive.`);
  }
  if (out.failures.length === before) out.notices.push(`${tag}: the module ${modulePath}@${version} equals ${MODULE_DIR}/ of the archive. Sum: ${module.sum}`);
  return out;
}

/** The output of a command: its exit status, `stdout` and `stderr`. A command that does not start has status 127. */
interface Exec {
  status: number;
  stdout: string;
  stderr: string;
}

/** Runs a command in `cwd` with the environment `env` added to the process environment. */
function exec(command: string, args: string[], cwd?: string, env?: Record<string, string>): Exec {
  const r = spawnSync(command, args, { cwd, encoding: "utf8", maxBuffer: 1 << 28, env: { ...process.env, ...env } });
  if (r.error) return { status: 127, stdout: "", stderr: `${command}: ${r.error.message}` };
  return { status: r.status ?? 1, stdout: r.stdout, stderr: r.stderr };
}

/** Runs a command that must exit with 0 and gives its standard output. @throws Error with the standard error on another status. */
function must(command: string, args: string[], cwd?: string, env?: Record<string, string>): string {
  const r = exec(command, args, cwd, env);
  if (r.status !== 0) throw new Error(`${command} ${args.join(" ")} exited with ${r.status}: ${r.stderr.trim() || r.stdout.trim()}`);
  return r.stdout;
}

/**
 * The environment of `go mod download`: the public proxy and checksum database, a module cache in the scratch
 * directory, and no setting of the user that could change the source of the module. `GOENV=off` ignores the Go
 * environment file of the user.
 */
function downloadEnv(cache: string): Record<string, string> {
  return {
    GOMODCACHE: cache,
    GOFLAGS: "-modcacherw",
    GOTOOLCHAIN: "local",
    GOWORK: "off",
    GOENV: "off",
    GOPROXY: "https://proxy.golang.org",
    GOSUMDB: "sum.golang.org",
    GOPRIVATE: "",
    GONOPROXY: "",
    GONOSUMDB: "",
    GOINSECURE: "",
  };
}

/** The real source: `gh` for the releases, `git` for the tags, `tar` for the archive and `go` for the module. */
export const realSource: Source = {
  releases: () =>
    must("gh", ["release", "list", "--repo", REPO, "--exclude-drafts", "--limit", "1000", "--json", "tagName", "--jq", '.[].tagName | select(startswith("v"))'])
      .split("\n")
      .filter((t) => t !== ""),
  archive: (tag) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "go-module-archive-"));
    try {
      must("gh", ["release", "download", tag, "--repo", REPO, "--pattern", "*.tar.gz", "--dir", dir]);
      const archive = fs.readdirSync(dir).find((f) => f.endsWith(".tar.gz"));
      if (archive === undefined) throw new Error("the release has no .tar.gz asset");
      const root = path.join(dir, "root");
      fs.mkdirSync(root);
      must("tar", ["-xzf", path.join(dir, archive), "-C", root, "--strip-components=1"]);
      const files: Files = new Map();
      for (const [name, content] of readTree(path.join(root, MODULE_DIR))) files.set(`${MODULE_DIR}/${name}`, content);
      if (fs.existsSync(path.join(root, "LICENSE"))) files.set("LICENSE", fs.readFileSync(path.join(root, "LICENSE")));
      return files;
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  },
  commit: (ref) => {
    const r = exec("git", ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]);
    return r.status === 0 ? r.stdout.trim() : undefined;
  },
  download: (modulePath, version) => {
    const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "go-module-download-"));
    try {
      const r = exec("go", ["mod", "download", "-json", `${modulePath}@${version}`], scratch, downloadEnv(path.join(scratch, "cache")));
      let result: { Dir?: string; Sum?: string; Error?: string } = {};
      try {
        result = JSON.parse(r.stdout) as typeof result;
      } catch {
        // No JSON on standard output: the Go command did not start or failed before it printed. The status explains it.
      }
      if (r.status !== 0 || result.Error !== undefined) throw new Error(result.Error ?? (r.stderr.trim() || `exit status ${r.status}`));
      if (result.Dir === undefined || result.Sum === undefined) throw new Error("the output has no Dir or no Sum");
      return { files: readTree(result.Dir), sum: result.Sum };
    } finally {
      fs.rmSync(scratch, { recursive: true, force: true });
    }
  },
};

/**
 * Prints the outcome of each release and gives the exit code. Each failure is a GitHub `::error::` line, and each notice
 * a `::notice::` line.
 */
function report(outcomes: Outcome[]): number {
  for (const o of outcomes) {
    for (const n of o.notices) console.log(`::notice::${n}`);
    for (const f of o.failures) console.log(`::error::${f}`);
  }
  const failed = outcomes.reduce((n, o) => n + o.failures.length, 0);
  console.log(failed === 0 ? `go module: ${outcomes.length} release(s) checked` : `go module: ${failed} failure(s)`);
  return failed === 0 ? 0 : 1;
}

/**
 * Runs the check of the tags in `tags`, or of each published `v*` release when `tags` is empty, and gives the exit code.
 * A tag that is not a `v*` release tag is a failure of that tag.
 */
export function checkAll(tags: string[], source: Source): number {
  let list = tags;
  if (list.length === 0) {
    try {
      list = source.releases();
    } catch (error) {
      console.log(`::error::cannot list the releases: ${(error as Error).message}`);
      return 1;
    }
    if (list.length === 0) {
      console.log(`::error::no published v* releases found in ${REPO}`);
      return 1;
    }
  }
  return report(list.map((tag) => checkRelease(tag, source)));
}

// ---- the self-test ----------------------------------------------------------------------------------------

/** The in-memory inputs of one scenario: the archive, the module and the commits of the tags. */
interface Fixture {
  archive: Files;
  module: Files;
  commits: Record<string, string | undefined>;
  /** The error that `go mod download` gives instead of the module. */
  downloadError?: string;
}

/** The module path of the fixtures and the release that they check. */
const FIXTURE_MODULE = "example.com/store/evaluator/go";
const FIXTURE_TAG = "v0.14.0+oscal.1.2.3";
const FIXTURE_GO_TAG = "refs/tags/evaluator/go/v0.14.0";

/** A fixture of a release whose module equals its archive. `change` edits the fixture. */
function fixture(change: (f: Fixture) => void = () => {}): Fixture {
  const goFiles: Files = new Map([
    ["go.mod", Buffer.from(`module ${FIXTURE_MODULE}\n\ngo 1.27\n`)],
    ["Api/Api.go", Buffer.from("package Api\n")],
  ]);
  const f: Fixture = {
    archive: new Map([...[...goFiles].map(([n, c]): [string, Buffer] => [`${MODULE_DIR}/${n}`, c]), ["LICENSE", Buffer.from("licence text\n")]]),
    module: new Map(goFiles),
    commits: { [`refs/tags/${FIXTURE_TAG}`]: "a".repeat(40), [FIXTURE_GO_TAG]: "a".repeat(40) },
  };
  change(f);
  return f;
}

/** A source that answers from `f`. `calls` counts the calls of `download`. */
function memorySource(f: Fixture, calls: { download: number } = { download: 0 }): Source {
  return {
    releases: () => [FIXTURE_TAG],
    archive: () => f.archive,
    commit: (ref) => f.commits[ref],
    download: () => {
      calls.download++;
      if (f.downloadError !== undefined) throw new Error(f.downloadError);
      return { files: f.module, sum: "h1:fixture=" };
    },
  };
}

/** Runs the scenarios of STO-114 and prints one line per case. Returns the exit code of the process. */
function selfTest(): number {
  const check = (f: Fixture) => checkRelease(FIXTURE_TAG, memorySource(f));
  const only = (o: Outcome, needles: string[]) =>
    (o.failures.length >= 1 && needles.every((n) => o.failures.some((f) => f.startsWith(`${FIXTURE_TAG}: `) && f.includes(n)))) || JSON.stringify(o);
  /** Runs `realSource.download` with a fake `go` on PATH. The fake prints the given output and exits with the given status. */
  const downloadWith = (result: { status: number; stdout: string; stderr: string }): { ok: boolean; value?: Download; error?: string } => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "go-module-fake-"));
    const oldPath = process.env.PATH;
    try {
      const bin = path.join(dir, "bin");
      fs.mkdirSync(bin);
      const script = `const r = ${JSON.stringify(result)};\nprocess.stdout.write(r.stdout);\nprocess.stderr.write(r.stderr);\nprocess.exit(r.status);\n`;
      fs.writeFileSync(path.join(bin, "go"), `#!${process.execPath}\n${script}`, { mode: 0o755 });
      process.env.PATH = `${bin}${path.delimiter}${oldPath ?? ""}`;
      try {
        return { ok: true, value: realSource.download("example.com/store/evaluator/go", "v0.14.0") };
      } catch (error) {
        return { ok: false, error: (error as Error).message };
      }
    } finally {
      if (oldPath === undefined) delete process.env.PATH;
      else process.env.PATH = oldPath;
      fs.rmSync(dir, { recursive: true, force: true });
    }
  };
  const cases: Array<[string, () => boolean | string]> = [
    ["STO-114.01 a module equal to the archive passes and prints the sum", () => {
      const o = check(fixture());
      return (o.failures.length === 0 && o.notices.some((n) => n.includes("h1:fixture="))) || JSON.stringify(o);
    }],
    ["STO-114.02 a file that differs fails and names the file", () => only(check(fixture((f) => f.module.set("Api/Api.go", Buffer.from("package Other\n")))), ["Api/Api.go"])],
    ["STO-114.02 a file that the module lacks and a file that the archive lacks fail and name the file", () => {
      const missing = check(fixture((f) => f.module.delete("Api/Api.go")));
      const extra = check(fixture((f) => f.module.set("extra.go", Buffer.from("package x\n"))));
      return (only(missing, ["Api/Api.go"]) === true && only(extra, ["extra.go"]) === true) || JSON.stringify([missing, extra]);
    }],
    ["STO-114.03 a missing Go tag fails and names the tag", () => only(check(fixture((f) => delete f.commits[FIXTURE_GO_TAG])), ["evaluator/go/v0.14.0"])],
    ["STO-114.04 a Go tag on another commit fails and names the tag", () => only(check(fixture((f) => (f.commits[FIXTURE_GO_TAG] = "b".repeat(40)))), ["evaluator/go/v0.14.0", "b".repeat(40)])],
    ["STO-114.05 the LICENSE that Go adds passes", () => {
      const o = check(fixture((f) => f.module.set("LICENSE", Buffer.from("licence text\n"))));
      return o.failures.length === 0 || JSON.stringify(o);
    }],
    ["STO-114.05 a LICENSE that differs from the archive fails and names the file", () => only(check(fixture((f) => f.module.set("LICENSE", Buffer.from("other\n")))), ["LICENSE"])],
    ["STO-114.06 a release without the module gives a notice, and the check does not look for a module", () => {
      const calls = { download: 0 };
      const f = fixture((x) => {
        x.archive.delete(`${MODULE_DIR}/go.mod`);
        delete x.commits[FIXTURE_GO_TAG];
      });
      const o = checkRelease(FIXTURE_TAG, memorySource(f, calls));
      return (o.failures.length === 0 && o.notices.length === 1 && calls.download === 0) || JSON.stringify([o, calls]);
    }],
    ["a missing release tag fails and names the tag", () => {
      const f = fixture();
      delete f.commits[`refs/tags/${FIXTURE_TAG}`];
      return only(check(f), ["the clone has no tag", FIXTURE_TAG]);
    }],
    ["go mod download output gives the files and the sum", () => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), "go-module-files-"));
      try {
        fs.writeFileSync(path.join(dir, "go.mod"), "module example.com/store/evaluator/go\n");
        const got = downloadWith({ status: 0, stdout: `${JSON.stringify({ Dir: dir, Sum: "h1:fake=" })}\n`, stderr: "" });
        return (
          (got.ok === true && got.value?.sum === "h1:fake=" && got.value.files.get("go.mod")?.toString("utf8") === "module example.com/store/evaluator/go\n") ||
          JSON.stringify(got)
        );
      } finally {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    }],
    ["go mod download non-zero, an Error member, or no Dir or Sum fails", () => {
      const nonzero = downloadWith({ status: 1, stdout: "", stderr: "proxy unreachable\n" });
      const errorMember = downloadWith({ status: 0, stdout: JSON.stringify({ Error: "verifying module: checksum mismatch" }), stderr: "" });
      const noDir = downloadWith({ status: 0, stdout: "{}", stderr: "" });
      return (
        (nonzero.ok === false && nonzero.error === "proxy unreachable" &&
          errorMember.ok === false && errorMember.error === "verifying module: checksum mismatch" &&
          noDir.ok === false && noDir.error === "the output has no Dir or no Sum") ||
        JSON.stringify({ nonzero, errorMember, noDir })
      );
    }],
    ["an archive go.mod without a module line fails", () =>
      only(check(fixture((f) => f.archive.set(`${MODULE_DIR}/go.mod`, Buffer.from("go 1.27\n")))), ["has no module line"])],
    ["a failure of go mod download fails and names the tag", () => only(check(fixture((f) => (f.downloadError = "verifying module: checksum mismatch"))), ["checksum mismatch"])],
    ["an archive that cannot be read fails and names the tag", () => {
      const source = { ...memorySource(fixture()), archive: () => { throw new Error("gh: not found"); } };
      return only(checkRelease(FIXTURE_TAG, source), ["gh: not found"]);
    }],
    ["a tag that is not a release tag fails", () => {
      const o = checkRelease("main", memorySource(fixture()));
      return (o.failures.length === 1 && o.failures[0].startsWith("main: ")) || JSON.stringify(o);
    }],
    ["the module version of a tag keeps the three numbers and drops the build metadata", () => {
      return (moduleVersion("v0.14.0+oscal.1.2.3") === "v0.14.0" && moduleVersion("v1.2.3") === "v1.2.3" && moduleVersion("0.14.0") === undefined && moduleVersion("v1.2") === undefined) || "wrong version";
    }],
    ["the module version of a pre-release tag keeps the three numbers", () =>
      (moduleVersion("v1.2.3-rc.1") === "v1.2.3" && moduleVersion("v1.2.3-rc.1+build.5") === "v1.2.3") || "wrong version"],
    ["a release list that fails or is empty gives exit code 1", () => {
      const capture = (source: Source) => {
        const log = console.log;
        const lines: string[] = [];
        console.log = (line?: unknown) => void lines.push(String(line));
        let code: number;
        try {
          code = checkAll([], source);
        } finally {
          console.log = log;
        }
        return { code, lines };
      };
      const base = memorySource(fixture());
      const thrown = capture({ ...base, releases: () => { throw new Error("gh: not found"); } });
      const empty = capture({ ...base, releases: () => [] });
      return (
        (thrown.code === 1 && thrown.lines.some((l) => l.includes("cannot list the releases: gh: not found")) &&
          empty.code === 1 && empty.lines.some((l) => l.includes("no published v* releases"))) ||
        JSON.stringify({ thrown, empty })
      );
    }],
    ["a failure of one release does not stop the next, and the exit code is 1", () => {
      const bad = fixture((f) => {
        delete f.commits[FIXTURE_GO_TAG];
        f.commits["refs/tags/v0.15.0"] = "c".repeat(40);
      });
      const log = console.log;
      const lines: string[] = [];
      console.log = (line?: unknown) => void lines.push(String(line));
      let code: number;
      try {
        code = checkAll([FIXTURE_TAG, "v0.15.0"], memorySource(bad));
      } finally {
        console.log = log;
      }
      return (code === 1 && lines.some((l) => l.startsWith(`::error::${FIXTURE_TAG}: `)) && lines.some((l) => l.startsWith("::error::v0.15.0: "))) || `${code}: ${lines.join(" | ")}`;
    }],
  ];

  let failed = 0;
  for (const [name, fn] of cases) {
    let out: boolean | string;
    try {
      out = fn();
    } catch (error) {
      out = `threw ${(error as Error).message}`;
    }
    const ok = out === true;
    if (!ok) failed++;
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : `\n      ${out}`}`);
  }
  console.log(`\n${cases.length - failed}/${cases.length} passed`);
  return failed ? 1 : 0;
}

// ---- the commands -----------------------------------------------------------------------------------------

/** Runs the command in `argv` and gives the exit code of the process. */
function main(argv: string[]): number {
  if (argv.length === 1 && argv[0] === "--self-test") return selfTest();
  if (argv[0] === "--check") return checkAll(argv.slice(1), realSource);
  console.error(USAGE);
  return 2;
}

if (path.basename(process.argv[1] ?? "") === "check-go-module.ts") {
  process.exit(main(process.argv.slice(2)));
}
