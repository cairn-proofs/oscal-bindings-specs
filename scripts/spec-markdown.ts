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
 * Helpers that read spec Markdown, shared by scripts/check-spec-ids.ts, scripts/spec-ids.ts, and
 * scripts/requirements.ts.
 */
import fs from "node:fs";
import path from "node:path";

import GithubSlugger from "github-slugger";

/** Repository-relative path -> file text. */
export type Files = Record<string, string>;

export const SPEC_PATH = /^openspec\/specs\/([^/]+)\/spec\.md$/;
export const REQUIREMENT = /^### Requirement:\s*(.*)$/;
export const SCENARIO = /^#### Scenario:\s*(.*)$/;
export const LINK = /\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;

/** Lines outside fenced code blocks, with their line numbers. */
export function proseLines(text: string): Array<[number, string]> {
  const out: Array<[number, string]> = [];
  let fenced = false;
  text.split("\n").forEach((line, index) => {
    if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
    else if (!fenced) out.push([index + 1, line]);
  });
  return out;
}

export const withoutCode = (line: string) => line.replace(/`[^`]*`/g, "");

/** github-slugger anchors of every heading in a Markdown file. */
export function anchors(text: string): Set<string> {
  const slugger = new GithubSlugger();
  const out = new Set<string>();
  for (const [, line] of proseLines(text)) {
    const m = /^#{1,6}\s+(.*?)\s*#*\s*$/.exec(line);
    if (m) out.add(slugger.slug(m[1].replace(/`/g, "")));
  }
  return out;
}

/** The text of `file` when it is a regular file, and `undefined` when it is not one or has no target. Another read failure throws. */
function readRegularFile(file: string): string | undefined {
  try {
    if (!fs.statSync(file).isFile()) return undefined;
    return fs.readFileSync(file, "utf8");
  } catch (error) {
    // A symbolic link whose target is missing or loops, or a file that vanished during the scan. Any other failure, such as
    // EACCES or EIO, stops the check: a spec that cannot be read must not drop out of it.
    const code = (error as NodeJS.ErrnoException).code;
    if (code === "ENOENT" || code === "ELOOP" || code === "ENOTDIR") return undefined;
    throw error;
  }
}

/** Every readable Markdown file under openspec/ and docs/, plus each of `extra` that exists. */
export function readRepository(root: string, extra: string[] = []): Files {
  const files: Files = {};
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(path.join(root, dir), { withFileTypes: true })) {
      const rel = path.posix.join(dir, entry.name);
      if (entry.isDirectory()) walk(rel);
      else if (rel.endsWith(".md")) {
        const text = readRegularFile(path.join(root, rel));
        if (text !== undefined) files[rel] = text;
      }
    }
  };
  for (const dir of ["openspec", "docs"]) if (fs.existsSync(path.join(root, dir))) walk(dir);
  for (const rel of extra) {
    if (fs.existsSync(path.join(root, rel))) files[rel] = fs.readFileSync(path.join(root, rel), "utf8");
  }
  return files;
}
