# spec-site Specification

## Purpose
Defines the site that the contract store publishes on GitHub Pages: the specs that a reader can
open without a clone, and the identifier URL that opens a requirement or a scenario by its
identifier. A requirement in this capability applies to the contract store. It does not apply to a
binding.

## Requirements

### Requirement: SITE-001 The contract store publishes the specs of main on one site

The contract store SHALL publish the specs of the `main` branch under
`https://cairn-proofs.github.io/oscal-bindings-specs/main/`. Each page under `main/` MUST state
that it shows unreleased content. The site root is `https://cairn-proofs.github.io/oscal-bindings-specs/`.

#### Scenario: SITE-001.01 A page of main states that its content is unreleased

- **WHEN** a reader opens a page under `main/`
- **THEN** the page states that it shows the `main` branch and not a release

### Requirement: SITE-002 The identifier URL opens the heading of a live identifier

The site root with the query `?id=<ID>` SHALL open the heading of the live requirement or scenario
`<ID>` under `main/`. The site MUST accept `<ID>` in any letter case, and with or without the
leading zeros of its numbers.

#### Scenario: SITE-002.01 A requirement identifier opens its heading

- **WHEN** a reader opens `?id=BMB-001`
- **THEN** the site opens the heading of `BMB-001` under `main/`

#### Scenario: SITE-002.02 A scenario identifier opens its heading

- **WHEN** a reader opens `?id=BMB-001.02`
- **THEN** the site opens the heading of the scenario `BMB-001.02` under `main/`

#### Scenario: SITE-002.03 Letter case and leading zeros do not matter

- **WHEN** a reader opens `?id=bmb-1.2`
- **THEN** the site opens the heading of the scenario `BMB-001.02`

#### Scenario: SITE-002.04 An identifier that is neither live nor retired

- **WHEN** a reader opens `?id=BMB-999`, and no heading and no retired entry has `BMB-999`
- **THEN** the site states that the identifier names no requirement and no scenario, and links the
  specs under `main/`

#### Scenario: SITE-002.05 A value that is not an identifier

- **WHEN** a reader opens `?id=BMB`
- **THEN** the site states that the value is not an identifier, and opens no heading

### Requirement: SITE-003 The site build checks that each live identifier has a target

The site build MUST fail when a live requirement or scenario identifier of `openspec/specs/` has
no heading in the site. It MUST also fail when the site has a heading target for an identifier
that is not live. The failure names each such identifier, and the contract store publishes no
site from the failed build.

#### Scenario: SITE-003.01 A live identifier without a target fails

- **WHEN** the specs have the scenario `BMB-001.02`, and the site has no heading for it
- **THEN** the site build fails and names `BMB-001.02`

#### Scenario: SITE-003.02 A target for an identifier that is not live fails

- **WHEN** the site has a heading target for `BMB-999`, and no spec has `BMB-999`
- **THEN** the site build fails and names `BMB-999`

### Requirement: SITE-004 The version parameter names main or one release

The query `?id=<ID>&v=<version>` SHALL name the version that the site opens. The value is `main`,
or the version of a release without its leading `v` and without its build metadata, for example
`0.13.0`. The site MUST also accept the full version of the release, with `+` or a space before
the build metadata. For a release that has no spec pages, the site SHALL name the release, link
its release page, and link the heading under `main/` as unreleased.

#### Scenario: SITE-004.01 The version main

- **WHEN** a reader opens `?id=BMB-001&v=main`
- **THEN** the site opens the heading of `BMB-001` under `main/`

#### Scenario: SITE-004.02 A release that has no spec pages

- **WHEN** a reader opens `?id=BMB-001&v=0.13.0`, and the release `v0.13.0+oscal.1.2.3` has no
  spec pages
- **THEN** the site names the release `v0.13.0+oscal.1.2.3`, links its release page, and links the
  heading of `BMB-001` under `main/` as unreleased

#### Scenario: SITE-004.03 The full version with a space for the plus sign

- **WHEN** a reader opens `?id=BMB-001&v=0.13.0+oscal.1.2.3`, which the query string reads as
  `0.13.0 oscal.1.2.3`
- **THEN** the site gives the same result as for `v=0.13.0`

#### Scenario: SITE-004.04 A version that names no release

- **WHEN** a reader opens `?id=BMB-001&v=9.9.9`, and no release has the version `9.9.9`
- **THEN** the site states that no release has the version, and shows the list of releases

#### Scenario: SITE-004.05 A retired identifier with a release version

- **WHEN** a reader opens `?id=YML-011&v=0.13.0`, and the ledger retires `YML-011`
- **THEN** the site gives the result of SITE-005.01, not the result for a release without spec pages

### Requirement: SITE-005 A retired identifier shows its reason and its replacement

For a retired identifier of `openspec/spec-ids.yaml`, the identifier URL SHALL show the reason of
the retired entry. When the entry names a replacement, the site MUST also link the identifier URL
of the replacement. A scenario of a retired requirement is retired, and the site shows the entry of
its requirement.

#### Scenario: SITE-005.01 A retired identifier with a replacement

- **WHEN** a reader opens `?id=YML-011`, and the ledger retires `YML-011` with the replacement
  `PRS-010`
- **THEN** the site shows the reason of the entry and links `?id=PRS-010`

#### Scenario: SITE-005.02 A retired identifier without a replacement

- **WHEN** a reader opens `?id=FAC-001.02`, and the ledger retires `FAC-001.02` with no replacement
- **THEN** the site shows the reason of the entry, and links no replacement

#### Scenario: SITE-005.03 A scenario of a retired requirement

- **WHEN** a reader opens `?id=MDL-004.01`, and the ledger retires `MDL-004` and has no entry for
  `MDL-004.01`
- **THEN** the site shows the reason of the entry of `MDL-004` and links its replacement
