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
 * Checks that each source file this repository owns starts with the license header, and inserts the header where it is
 * missing. The module reads only `git ls-files` output and file contents, and makes no network call.
 *
 * 1. The files are the paths that `git ls-files -z` lists. Untracked and git-ignored files are never read.
 * 2. `classify` sorts each path. A path under THIRD_PARTY_PATHS is third-party content, and it must not hold the owner
 *    line. A path under EXCLUDED_PATHS is ignored. A path with the extension `.ts`, `.js`, `.mjs`, `.cjs`, `.go` or
 *    `.dfy` is owned and takes `//` comments. A path with `.py` or `.sh`, or with no extension and a `#!` first line,
 *    is owned and takes `#` comments. Any other path is out of scope. THIRD_PARTY_PATHS wins over EXCLUDED_PATHS.
 * 3. An owned file passes when, after an optional `#!` line, it starts with the rendered header, and the header is
 *    followed by the end of the file or by an empty line.
 * 4. `--fix` inserts the rendered header after the `#!` line into each owned file that has no header marker. A marker is
 *    one of the two words that the header opens with, in any case, within the first 1000 bytes. A file that has a
 *    marker but does not pass is left alone and named as altered, because a person must reconcile it. `--fix` never
 *    writes a second header, and never writes a file under THIRD_PARTY_PATHS or EXCLUDED_PATHS.
 * 5. When `.git-blame-ignore-revs` exists, each line must be empty, a comment that starts with `#`, or 40 lowercase
 *    hexadecimal characters.
 * 6. On failure, the output names each failing file or line, then prints the rendered header once for each comment
 *    style that a failing file uses, and the exit code is 1. A failing `git ls-files` or an unreadable file also gives 1.
 *
 * Files are read and written as latin1, so the bytes of a file that the script does not change stay as they are.
 *
 *   npm run headers:check       check the tracked files
 *   npm run headers:fix         insert the missing headers (`tsx scripts/headers.ts --fix`)
 *   npm run headers:self-test   run the self-test
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export type Style = "slash" | "hash";

/** The header text of a public repository, one entry for each line. Empty entries are empty lines. */
export const HEADER_TEXT: readonly string[] = [
  "Copyright 2026 Always August, LLC",
  "SPDX-License-Identifier: Apache-2.0",
  "",
  'Licensed under the Apache License, Version 2.0 (the "License");',
  "you may not use this file except in compliance with the License.",
  "You may obtain a copy of the License at",
  "",
  "    http://www.apache.org/licenses/LICENSE-2.0",
  "",
  "Unless required by applicable law or agreed to in writing, software",
  'distributed under the License is distributed on an "AS IS" BASIS,',
  "WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.",
  "See the License for the specific language governing permissions and",
  "limitations under the License.",
];

/** The owner line. A file under THIRD_PARTY_PATHS must not hold it. */
export const COPYRIGHT_LINE = "Copyright 2026 Always August, LLC";

/** The extensions of the files that take `//` comments. */
export const SLASH_EXT: readonly string[] = [".ts", ".js", ".mjs", ".cjs", ".go", ".dfy"];

/** The extensions of the files that take `#` comments. */
export const HASH_EXT: readonly string[] = [".py", ".sh"];

/** The prefixes of the paths that tools outside the repository write. `evaluator/` holds Dafny compiler output. */
export const EXCLUDED_PATHS: readonly string[] = [".claude/", ".kiro/", ".agents/", ".mise/", "evaluator/"];

/** The prefixes of the paths with content that Always August does not own. */
export const THIRD_PARTY_PATHS: readonly string[] = [
  "schemas/",
  "metaschema/",
  "corpus/",
  "evaluator/go/dafny/",
  "evaluator/python/_dafny/",
  "evaluator/javascript/bignumber.js",
  "evaluator/javascript/LICENCE.md",
];

/** The file that lists the commits that `git blame` skips. */
export const IGNORE_REVS_FILE = ".git-blame-ignore-revs";

export type Classification = { kind: "third-party" } | { kind: "excluded" } | { kind: "owned"; style: Style } | { kind: "out-of-scope" };

const MARKER: Record<Style, string> = { slash: "//", hash: "#" };

/** The header in one comment style: each non-empty line after the marker and one space, each empty line as the marker alone. Each line ends with a line feed. */
export function render(style: Style): string {
  return HEADER_TEXT.map((line) => (line === "" ? MARKER[style] : `${MARKER[style]} ${line}`) + "\n").join("");
}

/**
 * Splits off a `#!` first line. The shebang keeps its line feed, and gets one when the file ends on that line. It is
 * the empty string when the content does not start with `#!`.
 */
export function splitShebang(content: string): [shebang: string, rest: string] {
  if (!content.startsWith("#!")) return ["", content];
  const end = content.indexOf("\n");
  return end === -1 ? [`${content}\n`, ""] : [content.slice(0, end + 1), content.slice(end + 1)];
}

/**
 * Whether the first 1000 bytes of the content hold the word `copyright` or `spdx-license-identifier`, in any case.
 * `run` reads files as latin1, so one character of the content is one byte.
 */
export function hasMarker(content: string): boolean {
  const head = content.slice(0, 1000).toLowerCase();
  return head.includes("copyright") || head.includes("spdx-license-identifier");
}

/** Whether the content, after an optional `#!` line, starts with the header and the header ends the file or is followed by an empty line. */
export function check(content: string, style: Style): boolean {
  const [, rest] = splitShebang(content);
  const header = render(style);
  if (!rest.startsWith(header)) return false;
  const tail = rest.slice(header.length);
  return tail === "" || tail.startsWith("\n");
}

export type FixStatus = "unchanged" | "inserted" | "altered";

/** Inserts the header after the `#!` line when the content has no marker. Leaves content that has a marker and fails the check alone. */
export function fix(content: string, style: Style): { content: string; status: FixStatus } {
  if (check(content, style)) return { content, status: "unchanged" };
  if (hasMarker(content)) return { content, status: "altered" };
  const [shebang, rest] = splitShebang(content);
  return { content: shebang + render(style) + (rest === "" ? "" : `\n${rest}`), status: "inserted" };
}

/** Sorts a repository path. `firstLine` is the first line of the file, and only an extension-less path uses it. */
export function classify(file: string, firstLine: string): Classification {
  if (THIRD_PARTY_PATHS.some((prefix) => file.startsWith(prefix))) return { kind: "third-party" };
  if (EXCLUDED_PATHS.some((prefix) => file.startsWith(prefix))) return { kind: "excluded" };
  const ext = path.posix.extname(file);
  if (SLASH_EXT.includes(ext)) return { kind: "owned", style: "slash" };
  if (HASH_EXT.includes(ext)) return { kind: "owned", style: "hash" };
  if (ext === "" && firstLine.startsWith("#!")) return { kind: "owned", style: "hash" };
  return { kind: "out-of-scope" };
}

/** Where `run` writes. The default is the console. */
export interface Output {
  log(message: string): void;
  error(message: string): void;
}

const SHA = /^[0-9a-f]{40}$/;

/** The lines of the text of an ignore-revs file that are not empty, not a `#` comment and not a 40-character lowercase SHA. */
export function badRevLines(text: string): Array<{ line: number; text: string }> {
  const bad: Array<{ line: number; text: string }> = [];
  text.split("\n").forEach((line, i) => {
    if (line !== "" && !line.startsWith("#") && !SHA.test(line)) bad.push({ line: i + 1, text: line });
  });
  return bad;
}

/** The tracked paths of the repository. Throws with the git error text when git fails. */
function trackedFiles(root: string): string[] {
  try {
    const out = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1 << 28 });
    return out.split("\0").filter((file) => file !== "");
  } catch (error) {
    const stderr = (error as { stderr?: Buffer | string }).stderr?.toString().trim();
    throw new Error(`git ls-files failed${stderr ? `: ${stderr}` : `: ${(error as Error).message}`}`);
  }
}

/** The first line of the file, without its line feed. */
const firstLineOf = (content: string): string => content.split("\n", 1)[0];

/**
 * Checks (or, with `fixMode`, fixes) the tracked files of the repository at `root`. Gives the exit code: 0 when every
 * file passes (and, in fix mode, every file now has its header), 1 otherwise.
 */
export function run(root: string, fixMode: boolean, out: Output = console): number {
  let files: string[];
  try {
    files = trackedFiles(root);
  } catch (error) {
    out.error((error as Error).message);
    return 1;
  }
  const failing: string[] = [];
  const styles = new Set<Style>();
  const unreadable: string[] = [];
  let inserted = 0;
  const fail = (message: string, style?: Style) => {
    failing.push(message);
    if (style !== undefined) styles.add(style);
  };
  for (const file of files) {
    const full = path.join(root, file);
    let scope = classify(file, "");
    if (scope.kind === "excluded" || (scope.kind === "out-of-scope" && path.posix.extname(file) !== "")) continue;
    let content: string;
    try {
      // A symbolic link, a submodule or a directory is no file with a header.
      if (!fs.lstatSync(full).isFile()) continue;
      content = fs.readFileSync(full, "latin1");
    } catch {
      unreadable.push(file);
      continue;
    }
    if (scope.kind === "out-of-scope") scope = classify(file, firstLineOf(content));
    if (scope.kind === "third-party") {
      if (content.includes(COPYRIGHT_LINE)) fail(`${file}: third-party content holds the line "${COPYRIGHT_LINE}"`);
    } else if (scope.kind === "owned") {
      if (!fixMode) {
        if (!check(content, scope.style)) fail(`${file}: ${hasMarker(content) ? "the header differs from the expected header" : "no header"}`, scope.style);
        continue;
      }
      const result = fix(content, scope.style);
      if (result.status === "inserted") {
        fs.writeFileSync(full, result.content, "latin1");
        inserted++;
      } else if (result.status === "altered") {
        fail(`${file}: altered header, left unchanged`, scope.style);
      }
    }
  }
  const revs = path.join(root, IGNORE_REVS_FILE);
  if (fs.existsSync(revs)) {
    for (const { line, text } of badRevLines(fs.readFileSync(revs, "utf8"))) fail(`${IGNORE_REVS_FILE}:${line}: ${JSON.stringify(text)} is not empty, a "#" comment or a 40-character lowercase SHA`);
  }
  for (const file of unreadable) fail(`${file}: cannot be read`);
  if (fixMode) out.log(`headers: inserted the header into ${inserted} file${inserted === 1 ? "" : "s"}`);
  if (failing.length === 0) {
    if (!fixMode) out.log("headers: ok");
    return 0;
  }
  out.error(`headers: ${failing.length} problem${failing.length === 1 ? "" : "s"}`);
  for (const message of failing) out.error(message);
  for (const style of ["slash", "hash"] as const) {
    if (styles.has(style)) out.error(`\nThe header for ${style === "slash" ? "//" : "#"} comments:\n${render(style)}`);
  }
  return 1;
}

/** Runs the self-test cases and prints one line per case. Returns the process exit code. */
function selfTest(): number {
  const capture = () => {
    const lines: string[] = [];
    return { lines, io: { log: (m: string) => lines.push(m), error: (m: string) => lines.push(m) } };
  };
  /** Writes the files into a new temporary git repository, stages the `tracked` ones, calls `fn`, and removes the repository. */
  const withRepo = <T>(files: Record<string, string>, tracked: string[], fn: (dir: string) => T): T => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "headers-"));
    try {
      for (const [file, text] of Object.entries(files)) {
        fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
        fs.writeFileSync(path.join(dir, file), text, "latin1");
      }
      execFileSync("git", ["init", "-q"], { cwd: dir });
      if (tracked.length > 0) execFileSync("git", ["add", "--", ...tracked], { cwd: dir });
      return fn(dir);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  };
  /** The files that failure lines of `run` name, in output order. */
  const namedFiles = (lines: string[]): string[] =>
    lines.flatMap((line) => {
      const match = /^(.+?): (no header|the header differs|altered header|third-party content|cannot be read)/.exec(line);
      return match ? [match[1]] : [];
    });
  /** Header-less files of every class, and the ones among them that the check must name (the owned ones). */
  const classificationTree = () => {
    const files: Record<string, string> = {};
    const owned: string[] = [];
    for (const ext of [...SLASH_EXT, ...HASH_EXT]) {
      files[`src/f${ext}`] = "x\n";
      owned.push(`src/f${ext}`);
    }
    files["bin/tool"] = "#!/bin/sh\necho hi\n";
    owned.push("bin/tool");
    Object.assign(files, {
      "tools/plain": "echo hi\n",
      "README.md": "text\n",
      "data.json": "{}\n",
      ".kiro/k.ts": "x\n",
      ".claude/c.py": "x\n",
      "evaluator/x.go": "package x\n",
      "schemas/s.ts": "x\n",
      "corpus/c.py": "x\n",
      "evaluator/go/dafny/d.go": "package d\n",
    });
    return { files, owned };
  };
  const cases: Array<[string, () => boolean | string]> = [
    ["the rendered header has 14 lines, and each empty line is the marker alone", () => {
      const lines = render("slash").split("\n");
      return (lines.length === 15 && lines[14] === "" && lines[2] === "//" && lines[7] === "//     http://www.apache.org/licenses/LICENSE-2.0" && render("hash").startsWith(`# ${COPYRIGHT_LINE}\n#`)) || JSON.stringify(lines);
    }],
    ["a header at the top, with an optional shebang, passes only when the end of the file or an empty line follows", () => {
      const h = render("hash");
      return check(h, "hash") && check(`${h}\nx\n`, "hash") && check(`#!/bin/sh\n${h}\nx\n`, "hash") && !check(`${h}x\n`, "hash") && !check(`x\n${h}`, "hash") && !check(`#!/bin/sh\n\n${h}`, "hash");
    }],
    ["fix puts the header after the shebang, and keeps the rest byte for byte", () => {
      const r = fix("#!/bin/sh\necho hi\n", "hash");
      return (r.status === "inserted" && r.content === `#!/bin/sh\n${render("hash")}\necho hi\n` && fix("", "slash").content === render("slash")) || JSON.stringify(r);
    }],
    ["fix leaves a passing file and a file with another header alone", () => {
      const ok = `${render("slash")}\nx\n`;
      const other = `// Copyright 2025 Someone\nx\n`;
      const a = fix(ok, "slash");
      const b = fix(other, "slash");
      return (a.status === "unchanged" && a.content === ok && b.status === "altered" && b.content === other) || JSON.stringify([a, b]);
    }],
    ["classify follows the extension table, the shebang rule and the path lists", () => {
      const kind = (file: string, line = "") => JSON.stringify(classify(file, line));
      const owned = (style: Style) => JSON.stringify({ kind: "owned", style });
      return (
        [".ts", ".js", ".mjs", ".cjs", ".go", ".dfy"].every((ext) => kind(`a/b${ext}`) === owned("slash")) &&
        [".py", ".sh"].every((ext) => kind(`a/b${ext}`) === owned("hash")) &&
        kind("hooks/pre-commit", "#!/bin/sh") === owned("hash") &&
        classify("hooks/pre-commit", "echo").kind === "out-of-scope" &&
        classify("README.md", "").kind === "out-of-scope" &&
        classify(".kiro/x.ts", "").kind === "excluded" &&
        classify("evaluator/go/Api/Api.go", "").kind === "excluded" &&
        classify("evaluator/go/dafny/dafny.go", "").kind === "third-party" &&
        classify("schemas/1.2.3/x.json", "").kind === "third-party" &&
        classify("evaluator/javascript/bignumber.js", "").kind === "third-party"
      );
    }],
    ["only an empty line, a # comment and a 40-character lowercase SHA are valid lines of the ignore-revs file", () => {
      const sha = "0123456789abcdef0123456789abcdef01234567";
      const good = `# Insert the license headers (#1)\n${sha}\n\n`;
      const bad = badRevLines(`${sha.slice(1)}\n${sha.toUpperCase()}\nword\n${sha} \n${sha}\n`);
      return (badRevLines(good).length === 0 && bad.map((b) => b.line).join() === "1,2,3,4") || JSON.stringify(bad);
    }],
    ["run on a git repository: check fails and prints the header, fix inserts, then check passes", () => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), "headers-"));
      try {
        const write = (file: string, text: string) => {
          fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
          fs.writeFileSync(path.join(dir, file), text);
        };
        write("a.ts", "export {};\n");
        write("bin/tool", "#!/bin/sh\necho hi\n");
        write("schemas/s.json", "{}\n");
        write("schemas/t.ts", "// x\n");
        write("evaluator/x.go", "package x\n");
        write("untracked.py", "print(1)\n");
        execFileSync("git", ["init", "-q"], { cwd: dir });
        execFileSync("git", ["add", "a.ts", "bin/tool", "schemas", "evaluator"], { cwd: dir });
        const capture = () => {
          const lines: string[] = [];
          return { lines, io: { log: (m: string) => lines.push(m), error: (m: string) => lines.push(m) } };
        };
        const before = capture();
        const first = run(dir, false, before.io);
        const text = before.lines.join("\n");
        const named = text.includes("a.ts: no header") && text.includes("bin/tool: no header") && !text.includes("untracked.py") && text.includes(render("slash")) && text.includes(render("hash"));
        const fixed = run(dir, true, capture().io);
        const after = run(dir, false, capture().io);
        const same = fs.readFileSync(path.join(dir, "schemas/t.ts"), "utf8") === "// x\n" && fs.readFileSync(path.join(dir, "evaluator/x.go"), "utf8") === "package x\n" && fs.readFileSync(path.join(dir, "untracked.py"), "utf8") === "print(1)\n";
        const tool = fs.readFileSync(path.join(dir, "bin/tool"), "utf8") === `#!/bin/sh\n${render("hash")}\necho hi\n`;
        return (first === 1 && named && fixed === 0 && after === 0 && same && tool) || JSON.stringify({ first, named, fixed, after, same, tool, text });
      } finally {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    }],
    ["run outside a git repository fails", () => {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), "headers-"));
      try {
        const lines: string[] = [];
        const code = run(dir, false, { log: (m) => lines.push(m), error: (m) => lines.push(m) });
        return (code === 1 && lines.join("\n").includes("git ls-files failed")) || lines.join("\n");
      } finally {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    }],
    ["this file has no header marker before its own header is inserted, so --fix inserts and does not report it as altered", () => {
      const source = fs.readFileSync(new URL(import.meta.url), "latin1");
      return fix(source, "slash").status !== "altered";
    }],
    ["run: a non-empty line directly after the header fails and names the file; an empty line or the end of the file passes", () => {
      const slash = render("slash");
      const files = { "after.ts": `${slash}x\n`, "empty.ts": `${slash}\nx\n`, "end.ts": slash, "bin/tool": `#!/bin/sh\n${render("hash")}echo hi\n` };
      return withRepo(files, Object.keys(files), (dir) => {
        const { lines, io } = capture();
        const code = run(dir, false, io);
        const named = namedFiles(lines);
        return (code === 1 && named.join() === "after.ts,bin/tool" && lines.some((l) => l.startsWith("after.ts: the header differs"))) || JSON.stringify({ code, named });
      });
    }],
    ["run: the failure output names each file and prints the header only for the styles in use", () => {
      const files = { "a.go": "package a\n", "b.ts": `${render("slash")}\n` };
      return withRepo(files, Object.keys(files), (dir) => {
        const { lines, io } = capture();
        const code = run(dir, false, io);
        const text = lines.join("\n");
        return (code === 1 && namedFiles(lines).join() === "a.go" && text.includes(render("slash")) && !text.includes(render("hash"))) || text;
      });
    }],
    ["run: each extension, the shebang rule, Excluded_Paths and Third_Party_Paths decide which files the check names", () => {
      const tree = classificationTree();
      return withRepo(tree.files, Object.keys(tree.files), (dir) => {
        const { lines, io } = capture();
        const code = run(dir, false, io);
        const named = namedFiles(lines).sort();
        const text = lines.join("\n");
        const styles = text.includes(render("slash")) && text.includes(render("hash"));
        return (code === 1 && named.join() === [...tree.owned].sort().join() && styles) || JSON.stringify({ code, named, expected: tree.owned });
      });
    }],
    ["run: a Third_Party_Path file that holds the owner line fails and is not edited by --fix", () => {
      const files = { "schemas/s.ts": `// ${COPYRIGHT_LINE}\n`, "schemas/t.json": "{}\n", "corpus/c.py": "print(1)\n" };
      return withRepo(files, Object.keys(files), (dir) => {
        const before = fs.readFileSync(path.join(dir, "schemas/s.ts"));
        const { lines, io } = capture();
        const code = run(dir, false, io);
        const fixLines = capture();
        const fixCode = run(dir, true, fixLines.io);
        const unchanged = Object.keys(files).every((file) => fs.readFileSync(path.join(dir, file), "latin1") === files[file as keyof typeof files]);
        const named = lines.filter((l) => l.startsWith("schemas/s.ts: third-party content holds the line"));
        return (code === 1 && fixCode === 1 && named.length === 1 && namedFiles(lines).join() === "schemas/s.ts" && unchanged && before.equals(fs.readFileSync(path.join(dir, "schemas/s.ts")))) || JSON.stringify({ code, fixCode, lines, unchanged });
      });
    }],
    ["run --fix on a fixture tree inserts into owned files byte for byte and leaves Excluded_Path and Third_Party_Path files identical", () => {
      const tree = classificationTree();
      const bytes: Record<string, Buffer> = {};
      for (const [file, text] of Object.entries(tree.files)) bytes[file] = Buffer.from(text, "latin1");
      // Bytes above 0x7f and CRLF line ends must survive the insertion.
      bytes["crlf.go"] = Buffer.from("package a\r\n// caf\xe9\r\n", "latin1");
      bytes["empty.py"] = Buffer.alloc(0);
      tree.owned.push("crlf.go", "empty.py");
      return withRepo({}, [], (dir) => {
        for (const [file, buf] of Object.entries(bytes)) {
          fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
          fs.writeFileSync(path.join(dir, file), buf);
        }
        execFileSync("git", ["add", "."], { cwd: dir });
        const { lines, io } = capture();
        const code = run(dir, true, io);
        const after = capture();
        const recheck = run(dir, false, after.io);
        const problems: string[] = [];
        for (const [file, buf] of Object.entries(bytes)) {
          const now = fs.readFileSync(path.join(dir, file));
          const owned = tree.owned.includes(file);
          const style = classify(file, buf.toString("latin1").split("\n", 1)[0]);
          let expected = buf;
          if (owned && style.kind === "owned") {
            const text = buf.toString("latin1");
            const [shebang, rest] = splitShebang(text);
            expected = Buffer.from(shebang + render(style.style) + (rest === "" ? "" : `\n${rest}`), "latin1");
          }
          if (!now.equals(expected)) problems.push(file);
        }
        return (code === 0 && recheck === 0 && problems.length === 0 && lines.some((l) => l === `headers: inserted the header into ${tree.owned.length} files`)) || JSON.stringify({ code, recheck, problems, lines });
      });
    }],
    ["run: an untracked file and a git-ignored file without a header do not change the result", () => {
      const base = { "a.ts": `${render("slash")}\n`, "b.py": "print(1)\n" };
      const extra = { ".gitignore": "d.sh\n", "c.py": "print(2)\n", "d.sh": "echo 3\n" };
      const result = (withExtras: boolean, fixMode: boolean) => {
        const files = withExtras ? { ...base, ...extra } : base;
        return withRepo(files, [...Object.keys(base), ...(withExtras ? [".gitignore"] : [])], (dir) => {
          const { lines, io } = capture();
          const code = run(dir, fixMode, io);
          const untouched = !withExtras || (fs.readFileSync(path.join(dir, "c.py"), "utf8") === extra["c.py"] && fs.readFileSync(path.join(dir, "d.sh"), "utf8") === extra["d.sh"]);
          return { code, lines, untouched };
        });
      };
      const check = [result(false, false), result(true, false)];
      const fixed = [result(false, true), result(true, true)];
      const same = (pair: ReturnType<typeof result>[]) => pair[0].code === pair[1].code && JSON.stringify(pair[0].lines) === JSON.stringify(pair[1].lines);
      return (check[0].code === 1 && same(check) && same(fixed) && fixed[1].code === 0 && fixed[1].untouched && check[1].untouched) || JSON.stringify({ check, fixed });
    }],
    ["run: an ignore-revs file with a short SHA, an uppercase SHA or a stray word fails; comments, empty lines and full SHAs pass", () => {
      const sha = "0123456789abcdef0123456789abcdef01234567";
      const attempt = (text: string) =>
        withRepo({ "a.ts": `${render("slash")}\n`, [IGNORE_REVS_FILE]: text }, ["a.ts", IGNORE_REVS_FILE], (dir) => {
          const { lines, io } = capture();
          return { code: run(dir, false, io), lines };
        });
      const fails = (text: string, line: number) => {
        const r = attempt(text);
        return r.code === 1 && r.lines.some((l) => l.startsWith(`${IGNORE_REVS_FILE}:${line}: `));
      };
      const pass = attempt(`# Insert the license headers (#1)\n${sha}\n\n# another\n${sha.replace(/0/g, "f")}\n`);
      return (
        (fails(`# c\n${sha.slice(1)}\n`, 2) && fails(`${sha.toUpperCase()}\n`, 1) && fails(`${sha}\nword\n`, 2) && pass.code === 0) || JSON.stringify({ pass })
      );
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
    console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || out === false ? "" : `\n      ${out}`}`);
  }
  console.log(`\n${cases.length - failed}/${cases.length} passed`);
  return failed ? 1 : 0;
}

if (process.argv[1] !== undefined && path.basename(process.argv[1]) === "headers.ts") {
  const args = process.argv.slice(2);
  const unknown = args.filter((arg) => arg !== "--fix" && arg !== "--self-test");
  if (unknown.length > 0) {
    console.error(`Unknown argument ${unknown.join(", ")}. Use --fix or --self-test.`);
    process.exit(1);
  }
  process.exit(args.includes("--self-test") ? selfTest() : run(process.cwd(), args.includes("--fix")));
}
