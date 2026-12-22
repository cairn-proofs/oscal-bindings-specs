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
 * Tests of the browser page `site/site.ts`, using the fake DOM of `site-page-harness.ts`.
 * They run with `node --import tsx --test scripts/site-page.test.ts`.
 */
import assert from "node:assert/strict";
import { test } from "node:test";

import { loadPage } from "./site-page-harness.js";

const release = {
  version: "0.13.0",
  tag: "v0.13.0+oscal.1.2.3",
  url: "https://example.test/release",
  published: "2026-01-01T00:00:00Z",
  archive: {
    name: "oscal-bindings-specs-0.13.0+oscal.1.2.3.tar.gz",
    url: "https://example.test/archive",
    sha256: "a".repeat(64),
  },
  links: [{ label: "manifest/1.2.3/names.json", url: "https://example.test/names" }],
};

const versions = {
  main: {
    commit: "0123456789abcdef",
    links: [{ label: "docs/a.md", url: "https://example.test/a" }],
  },
  releases: [release],
};

const index = {
  version: "main",
  ids: {
    "BMB-001": { href: "#/specs/bmb#requirement-bmb-001" },
    "BMB-001.02": { href: "#/specs/bmb#scenario-bmb-001-02" },
  },
  retired: {
    "YML-011": { reason: "Replaced by the profile rules.", replacedBy: "PRS-010" },
    "FAC-001.02": { reason: "Removed." },
  },
};

test("the page shows releases, writes query and JSON values as text, and writes no console output", async (t) => {
  const hostile = {
    ...versions,
    releases: [
      {
        ...release,
        tag: "<img src=x onerror=alert(1)>",
        archive: { ...release.archive, name: "<script>alert(1)</script>" },
      },
    ],
  };
  const page = await loadPage({
    search: "?id=%3Cimg%3E&v=%3Cscript%3E",
    versions: { ok: true, value: hostile },
    ids: { ok: true, value: index },
  });
  t.after(() => page.restore());
  assert.equal(page.idInput.value, "<img>");
  assert.equal(page.versionInput.value, "<script>");
  assert.ok(page.releases.textContent.includes("<img src=x onerror=alert(1)>"));
  assert.ok(page.releases.textContent.includes("<script>alert(1)</script>"));
  assert.equal(page.releases.elements().filter((e) => e.tag === "img" || e.tag === "script").length, 0);
  assert.deepEqual(page.consoleCalls, []);
});
test("the page turns a non-https link URL from JSON into text without a link", async (t) => {
  const hostile = {
    main: {
      commit: "0123456789abcdef",
      links: [
        { label: "javascript link", url: "javascript:alert(1)" },
        { label: "http link", url: "http://example.test/x" },
      ],
    },
    releases: [
      {
        ...release,
        url: "data:text/html,x",
        archive: { ...release.archive, url: "javascript:alert(2)" },
        links: [{ label: "vbscript link", url: "vbscript:msgbox(1)" }],
      },
    ],
  };
  const page = await loadPage({ versions: { ok: true, value: hostile }, ids: { ok: true, value: index } });
  t.after(() => page.restore());
  const anchors = page.releases.elements().filter((e) => e.tag === "a");
  assert.deepEqual(anchors.map((a) => a.href), ["main/index.html"]);
  for (const label of ["javascript link", "http link", "Release page", "vbscript link"]) {
    assert.ok(page.releases.textContent.includes(label), `missing text ${label}`);
  }
});
test("the page names versions.json when it cannot be read and stops the lookup", async () => {
  for (const answer of [{ ok: false }, { ok: true, invalid: true }] as const) {
    const page = await loadPage({ search: "?id=BMB-001", versions: answer });
    try {
      assert.equal(page.result.textContent, "The page could not read versions.json.");
      assert.equal(page.releases.textContent, "");
      assert.deepEqual(page.fetched, ["versions.json"]);
    } finally {
      page.restore();
    }
  }
});
test("the page keeps the release list when ids/main.json cannot be read or has a bad shape", async () => {
  const answers = [
    { ok: false },
    { ok: true, invalid: true },
    { ok: true, value: { ...index, version: "release" } },
    { ok: true, value: { ...index, ids: { "BMB-001": { href: "no-fragment" } } } },
    { ok: true, value: { ...index, retired: { "YML-011": { reason: 5 } } } },
  ] as const;
  for (const answer of answers) {
    const page = await loadPage({
      search: "?id=BMB-001",
      versions: { ok: true, value: versions },
      ids: answer,
    });
    try {
      assert.equal(page.result.textContent, "The page could not read ids/main.json.");
      assert.ok(page.releases.textContent.includes(release.tag));
      assert.deepEqual(page.replaced, []);
    } finally {
      page.restore();
    }
  }
});
test("the page forwards a live identifier to its heading under main", async (t) => {
  const page = await loadPage({
    search: "?id=bmb-1.2",
    versions: { ok: true, value: versions },
    ids: { ok: true, value: index },
  });
  t.after(() => page.restore());
  assert.deepEqual(page.replaced, [
    "https://cairn-proofs.github.io/oscal-bindings-specs/main/index.html#/specs/bmb#scenario-bmb-001-02",
  ]);
  assert.equal(page.idInput.value, "bmb-1.2");
  assert.ok(page.result.textContent.includes("Open BMB-001.02 in main (unreleased)"));
});
test("the page shows a retired reason and a safe replacement link", async () => {
  const withReplacement = await loadPage({
    search: "?id=YML-011",
    versions: { ok: true, value: versions },
    ids: { ok: true, value: index },
  });
  try {
    assert.ok(withReplacement.result.textContent.includes("YML-011 is retired."));
    assert.ok(withReplacement.result.textContent.includes("Replaced by the profile rules."));
    const anchors = withReplacement.result.elements().filter((e) => e.tag === "a");
    assert.deepEqual(anchors.map((a) => [a.textContent, a.href]), [["PRS-010", "?id=PRS-010"]]);
    assert.deepEqual(withReplacement.replaced, []);
  } finally {
    withReplacement.restore();
  }

  const withoutReplacement = await loadPage({
    search: "?id=FAC-001.02",
    versions: { ok: true, value: versions },
    ids: { ok: true, value: index },
  });
  try {
    assert.ok(withoutReplacement.result.textContent.includes("FAC-001.02"));
    assert.ok(withoutReplacement.result.textContent.includes("is retired."));
    assert.ok(withoutReplacement.result.textContent.includes("Removed."));
    assert.equal(withoutReplacement.result.elements().filter((e) => e.tag === "a").length, 0);
  } finally {
    withoutReplacement.restore();
  }
});
