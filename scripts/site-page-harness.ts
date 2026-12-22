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
 * A minimal fake DOM and fake browser globals for the page tests of `site/site.ts`. It is test
 * support, not a browser. It implements only the operations that the page uses, and throws when
 * the page uses `innerHTML`.
 */

/** A DOM element. A string in `children` is a text node. */
export class FakeElement {
  readonly tag: string;
  readonly attributes = new Map<string, string>();
  readonly children: Array<FakeElement | string> = [];
  value = "";

  constructor(tag: string) {
    this.tag = tag;
  }

  set textContent(value: string) {
    this.children.splice(0, this.children.length, value);
  }

  get textContent(): string {
    return this.children.map((child) => (typeof child === "string" ? child : child.textContent)).join("");
  }

  set innerHTML(_value: string) {
    throw new Error("the page used innerHTML");
  }

  set href(value: string) {
    this.attributes.set("href", value);
  }

  get href(): string | undefined {
    return this.attributes.get("href");
  }

  append(...items: Array<FakeElement | string>): void {
    this.children.push(...items);
  }

  replaceChildren(...items: Array<FakeElement | string>): void {
    this.children.splice(0, this.children.length, ...items);
  }

  /** Each element in this subtree, including this one. */
  elements(): FakeElement[] {
    return [this, ...this.children.flatMap((child) => (typeof child === "string" ? [] : child.elements()))];
  }
}

/** The input element that `site/site.ts` checks with `instanceof HTMLInputElement`. */
export class FakeInput extends FakeElement {}

/** One loaded page. `restore` puts the Node globals back. */
export interface Page {
  result: FakeElement;
  releases: FakeElement;
  idInput: FakeInput;
  versionInput: FakeInput;
  /** The URLs that the page passed to `location.replace`, in order. */
  replaced: string[];
  /** The files that the page requested, in order. */
  fetched: string[];
  /** The console calls that the page made while it loaded. */
  consoleCalls: string[];
  restore(): void;
}

/** The JSON answer of one file. `value` is the parsed JSON, or `invalid` for a JSON parse failure. */
type Answer = { ok: true; value: unknown } | { ok: false } | { ok: true; invalid: true };

export interface PageOptions {
  search?: string;
  versions?: Answer;
  ids?: Answer;
}

let instance = 0;

/**
 * Loads `site/site.ts` with the fake DOM. Each call uses a new module instance, so `main()` runs
 * again. `versions` and `ids` answer the two fetches; a missing answer gives HTTP 404.
 */
export async function loadPage(options: PageOptions = {}): Promise<Page> {
  const byId = new Map<string, FakeElement>([
    ["id", new FakeInput("input")],
    ["v", new FakeInput("input")],
    ["result", new FakeElement("div")],
    ["releases", new FakeElement("div")],
  ]);
  const replaced: string[] = [];
  const fetched: string[] = [];
  const consoleCalls: string[] = [];

  const answer = (a: Answer | undefined): { ok: boolean; json: () => Promise<unknown> } => {
    if (a === undefined || !a.ok) return { ok: false, json: async () => undefined };
    return {
      ok: true,
      json: async () => {
        if ("invalid" in a) throw new SyntaxError("the response is not JSON");
        return a.value;
      },
    };
  };
  const fetchFake = async (url: URL): Promise<{ ok: boolean; json: () => Promise<unknown> }> => {
    const file = url.pathname.split("/").pop() ?? "";
    fetched.push(file);
    if (file === "versions.json") return answer(options.versions);
    if (file === "main.json") return answer(options.ids);
    return { ok: false, json: async () => undefined };
  };

  const globals = globalThis as Record<string, unknown>;
  const saved = {
    document: globals.document,
    location: globals.location,
    fetch: globals.fetch,
    HTMLInputElement: globals.HTMLInputElement,
    console: globalThis.console,
  };
  const quiet = {
    log: (...args: unknown[]) => consoleCalls.push(`log ${args.join(" ")}`),
    info: (...args: unknown[]) => consoleCalls.push(`info ${args.join(" ")}`),
    warn: (...args: unknown[]) => consoleCalls.push(`warn ${args.join(" ")}`),
    error: (...args: unknown[]) => consoleCalls.push(`error ${args.join(" ")}`),
    debug: (...args: unknown[]) => consoleCalls.push(`debug ${args.join(" ")}`),
  };
  globals.document = {
    baseURI: "https://cairn-proofs.github.io/oscal-bindings-specs/",
    createElement: (tag: string) => new FakeElement(tag),
    getElementById: (id: string) => byId.get(id) ?? null,
  };
  globals.location = {
    search: options.search ?? "",
    replace: (url: URL) => replaced.push(url.href),
  };
  globals.fetch = fetchFake;
  globals.HTMLInputElement = FakeInput;
  globalThis.console = { ...globalThis.console, ...quiet } as Console;

  const restore = () => {
    globals.document = saved.document;
    globals.location = saved.location;
    globals.fetch = saved.fetch;
    globals.HTMLInputElement = saved.HTMLInputElement;
    globalThis.console = saved.console;
  };

  try {
    instance++;
    await import(`../site/site.ts?page=${instance}`);
    // main() awaits two fetches. One macrotask runs all of their microtasks.
    await new Promise((resolve) => setImmediate(resolve));
  } catch (error) {
    restore();
    throw error;
  }
  return {
    result: byId.get("result") as FakeElement,
    releases: byId.get("releases") as FakeElement,
    idInput: byId.get("id") as FakeInput,
    versionInput: byId.get("v") as FakeInput,
    replaced,
    fetched,
    consoleCalls,
    restore,
  };
}
