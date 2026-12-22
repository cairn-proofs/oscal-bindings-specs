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
 * The page of the published site (site/index.html). It reads the query string, loads versions.json and
 * ids/main.json, and shows the release list, the links to the files on GitHub and the outcome of the lookup of
 * site/lookup.ts.
 *
 * 1. The page writes each value that comes from the query string or from a JSON file as text (`textContent`), so no
 *    value can add markup.
 * 2. A link `href` is set only for an `https:` URL or a relative URL that the page builds itself. A protocol-relative
 *    URL (`//host`) gets no link.
 * 3. When a JSON file cannot be read or has an unexpected shape, the page names the file and stops the lookup. The
 *    release list still shows when versions.json loaded.
 * 4. The page writes nothing to the console.
 */
import {
  MAIN,
  resolve,
  type IdIndex,
  type Link,
  type ReleaseEntry,
  type Result,
  type VersionsFile,
} from "./lookup.js";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isLinkList = (value: unknown): value is Link[] =>
  Array.isArray(value) && value.every((l) => isRecord(l) && typeof l.label === "string" && typeof l.url === "string");

function isVersionsFile(value: unknown): value is VersionsFile {
  if (!isRecord(value) || !isRecord(value.main) || !isLinkList(value.main.links) || !Array.isArray(value.releases)) {
    return false;
  }
  return value.releases.every(
    (r) =>
      isRecord(r) &&
      typeof r.version === "string" &&
      typeof r.tag === "string" &&
      typeof r.url === "string" &&
      typeof r.published === "string" &&
      isRecord(r.archive) &&
      typeof r.archive.name === "string" &&
      typeof r.archive.url === "string" &&
      typeof r.archive.sha256 === "string" &&
      isLinkList(r.links),
  );
}

function isIdIndex(value: unknown): value is IdIndex {
  if (!isRecord(value) || value.version !== MAIN || !isRecord(value.ids) || !isRecord(value.retired)) return false;
  return (
    Object.values(value.ids).every((e) => isRecord(e) && typeof e.href === "string" && e.href.startsWith("#")) &&
    Object.values(value.retired).every(
      (e) => isRecord(e) && typeof e.reason === "string" && (e.replacedBy === undefined || typeof e.replacedBy === "string"),
    )
  );
}

/** The parsed JSON of `file` next to the page, or undefined when the request fails or the text is not JSON. */
async function loadJson(file: string): Promise<unknown> {
  try {
    const response = await fetch(new URL(file, document.baseURI));
    return response.ok ? await response.json() : undefined;
  } catch {
    return undefined;
  }
}

function element<K extends keyof HTMLElementTagNameMap>(tag: K, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}

/** A link to `url`, which is an `https:` URL or a relative URL. Any other URL gives text with no link. */
function link(text: string, url: string): HTMLElement {
  if (url.startsWith("//") || (!url.startsWith("https://") && /^[a-z][a-z0-9+.-]*:/i.test(url))) return element("span", text);
  const a = element("a", text);
  a.href = url;
  return a;
}

function paragraph(...parts: Array<string | HTMLElement>): HTMLParagraphElement {
  const p = element("p");
  for (const part of parts) p.append(part);
  return p;
}

function section(heading: string): HTMLElement {
  const s = element("section");
  s.append(element("h2", heading));
  return s;
}

function linkList(links: Link[]): HTMLUListElement {
  const ul = element("ul");
  for (const l of links) {
    const li = element("li");
    li.append(link(l.label, l.url));
    ul.append(li);
  }
  return ul;
}

/** The sections of the release list and of the links to the files on GitHub. */
function showVersions(root: HTMLElement, versions: VersionsFile): void {
  const main = section("Main (unreleased)");
  main.append(
    paragraph(link("Specs of the main branch", "main/index.html"), ` (commit ${versions.main.commit.slice(0, 12)})`),
    linkList(versions.main.links),
  );
  const releases = section("Releases");
  if (versions.releases.length === 0) releases.append(paragraph("No release is published."));
  for (const release of versions.releases) releases.append(releaseItem(release));
  root.append(main, releases);
}

function releaseItem(release: ReleaseEntry): HTMLElement {
  const item = element("div");
  item.append(element("h3", release.tag));
  item.append(
    paragraph(link("Release page", release.url), " · ", link(release.archive.name, release.archive.url)),
    paragraph(`sha256 ${release.archive.sha256}`),
  );
  if (release.links.length > 0) item.append(linkList(release.links));
  return item;
}

/** The text and the links that state `result`. A `forward` result has no text here: the page leaves instead. */
function showResult(root: HTMLElement, result: Result): void {
  root.replaceChildren();
  switch (result.kind) {
    case "home":
      return;
    case "bad-id":
      root.append(paragraph("The value is not an identifier. An identifier looks like BMB-001 or BMB-001.02."));
      return;
    case "bad-version":
      root.append(paragraph("The value is not a version. Use main or a release version such as 0.13.0."));
      return;
    case "unknown-version":
      root.append(paragraph(`No release has the version ${result.version}. The releases are listed below.`));
      return;
    case "unknown-id":
      root.append(
        paragraph(`${result.id} names no requirement and no scenario.`),
        paragraph(link("Open the specs of main", "main/index.html")),
      );
      return;
    case "forward":
      root.append(paragraph(link(`Open ${result.id} in main (unreleased)`, `main/index.html${result.href}`)));
      return;
    case "retired": {
      const entry = result.retiredId === result.id ? result.id : `${result.id} (${result.retiredId})`;
      root.append(paragraph(`${entry} is retired.`), paragraph(result.reason));
      if (result.replacedBy !== undefined) {
        root.append(paragraph("Replaced by ", link(result.replacedBy, `?id=${encodeURIComponent(result.replacedBy)}`)));
      }
      return;
    }
    case "release-without-pages":
      root.append(
        paragraph(
          `The release ${result.release.tag} has no spec pages. `,
          link("Release page", result.release.url),
        ),
        paragraph(link(`${result.id} in main (unreleased)`, `main/index.html${result.href}`)),
      );
      return;
  }
}

async function main(): Promise<void> {
  const params = new URLSearchParams(location.search);
  const id = params.get("id");
  const version = params.get("v");
  const idInput = document.getElementById("id");
  const versionInput = document.getElementById("v");
  if (idInput instanceof HTMLInputElement && id !== null) idInput.value = id;
  if (versionInput instanceof HTMLInputElement && version !== null) versionInput.value = version;

  const resultRoot = document.getElementById("result");
  const listRoot = document.getElementById("releases");
  if (!resultRoot || !listRoot) return;

  const versions = await loadJson("versions.json");
  if (!isVersionsFile(versions)) {
    resultRoot.replaceChildren(paragraph("The page could not read versions.json."));
    return;
  }
  showVersions(listRoot, versions);

  if (id === null) return;
  const index = await loadJson("ids/main.json");
  if (!isIdIndex(index)) {
    resultRoot.replaceChildren(paragraph("The page could not read ids/main.json."));
    return;
  }
  const result = resolve(id, version, versions.releases, index);
  if (result.kind === "forward") {
    location.replace(new URL(`main/index.html${result.href}`, document.baseURI));
  }
  showResult(resultRoot, result);
}

void main();
