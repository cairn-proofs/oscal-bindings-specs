#!/bin/sh
# Copyright 2026 Always August, LLC
# SPDX-License-Identifier: Apache-2.0
#
# Licensed under the Apache License, Version 2.0 (the "License");
# you may not use this file except in compliance with the License.
# You may obtain a copy of the License at
#
#     http://www.apache.org/licenses/LICENSE-2.0
#
# Unless required by applicable law or agreed to in writing, software
# distributed under the License is distributed on an "AS IS" BASIS,
# WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
# See the License for the specific language governing permissions and
# limitations under the License.

# Installs the binding templates of the OSCAL bindings spec store in a binding repository, from templates/binding/
# of the spec artifact that the binding pins. Run it in the root directory of the binding, at the first install and
# on each pin move:
#
#   first install:   sh install.sh --archive <spec artifact .tar.gz> --sha256 <hex> [--record <path>] [--hooks-dir <dir>]
#                    [--openspec [--store-dir <dir>]]
#   pin move:        sh install.sh --archive <spec artifact .tar.gz> [--record <path>] [--hooks-dir <dir>]
#                    [--openspec [--store-dir <dir>]]
#   format 1 record: sh install.sh --archive <spec artifact .tar.gz> --sha256 <hex> [--record <path>] [--hooks-dir <dir>]
#
# The script stores no option. A pin move gives --record, --hooks-dir and --openspec again. A store directory holds the
# store of one release, so a pin move gives --store-dir another directory.
#
# The archive file can be at any path. --archive gives it. When there is no --archive, the script reads the path from
# the environment variable OSCAL_SPECS_ARCHIVE. --archive has precedence. No record member holds the path.
#
# 1. It reads the pin from the record. When the record does not exist, it takes --sha256, and writes a record with
#    that pin. When the record exists, it takes no --sha256: edit `pin.sha256` in the record. A record of format 1
#    has no pin. The script takes --sha256 for it, and moves it to format 2: it keeps `operations`, and adds the pin,
#    an empty `requirements` and `badge`.
# 2. It verifies the archive by its sha256. On a different hash, it fails and changes no file.
# 3. It checks the contract store block of AGENTS.md. With --openspec, it also checks the store id, the store directory
#    and the OpenSpec registry. A failure up to this point changes no file.
# 4. With --openspec, it extracts the archive to the store directory, writes `schema: spec-driven` to
#    openspec/config.yaml of that directory, and registers the directory as an OpenSpec store. The store id is
#    `oscal-bindings-specs-` and VERSION of the archive, with each run of characters that are not letters or digits
#    written as one `-`. The store directory is --store-dir, or else $HOME/openspec/<store id>. When the registration
#    fails, the script removes a directory that it created, and changes no file of the binding.
# 5. It writes <hooks-dir>/pre-commit with the path of the record. With --openspec, it also writes openspec/spec-ids.yaml
#    and a scaffold openspec/config.yaml, each only when it does not exist. The config holds one `references` entry
#    with the store id. Without --openspec, the script writes neither file. It never changes a config of the binding.
#    OpenSpec also reads openspec/config.yml when there is no config.yaml, so that file counts as the config.
# 6. It writes the contract store block of AGENTS.md, and keeps each line outside the block. The block is the text from
#    the line `<!-- BEGIN oscal-bindings-specs -->` to the line `<!-- END oscal-bindings-specs -->`:
#    1. No AGENTS.md: the file is the block.
#    2. One start line above one end line: the new block replaces the old block.
#    3. No marker line, and a line `## Binding notes`: the block replaces the text above that line.
#    4. No marker line and no such line: the block goes at the end of the file.
#    5. Any other marker lines: the script fails and changes no file.
# 7. It sets core.hooksPath to <hooks-dir> when core.hooksPath is not set. It does not change another value.
# 8. It writes `pin.archive` on each run: the URL of the release asset for VERSION of the archive. It does not
#    download the archive.
# 9. It runs the binding checker of the archive with --write, so that `badge` holds VERSION of the archive. The checker
#    also writes the conformance report, docs/conformance.md or the path in `report` of the record. The binding commits
#    the report.
# 10. With --openspec, when the config of the binding existed before the run and no `references` entry names the store
#     id, it prints the store id. The script still exits with 0.
#
# The default record is openspec/traceability.json, and the default hooks directory is .githooks.

set -eu

usage() {
  echo "usage: sh install.sh [--archive <spec artifact .tar.gz>] [--sha256 <hex>] [--record <path>] [--hooks-dir <dir>]" >&2
  echo "                    [--openspec [--store-dir <dir>]]" >&2
  echo "       The archive is the file of --archive, or the file that OSCAL_SPECS_ARCHIVE names. --archive has precedence." >&2
  echo "       --sha256 is for the first install, and for a record of format 1, which has no pin." >&2
  echo "       --openspec also writes openspec/spec-ids.yaml and openspec/config.yaml when they do not exist, and registers" >&2
  echo "       the archive as an OpenSpec store in --store-dir. The default is ~/openspec/<store id>. --store-dir needs --openspec." >&2
  echo "       Write the notes of the binding in AGENTS.md outside the contract store block." >&2
  exit 2
}
fail() {
  echo "install: $*" >&2
  exit 1
}
# quoted prints $1 as one word of a command that the user can copy.
quoted() {
  case $1 in
    *[!A-Za-z0-9_./+=,:@%-]*) printf "'%s'" "$(printf '%s' "$1" | sed "s/'/'\\\\''/g")" ;;
    *) printf '%s' "$1" ;;
  esac
}

archive=${OSCAL_SPECS_ARCHIVE:-}
sha256=""
record="openspec/traceability.json"
hooks_dir=".githooks"
openspec=""
store_dir=""
while [ $# -gt 0 ]; do
  case $1 in
    --archive) [ $# -ge 2 ] || usage; archive=$2; shift 2 ;;
    --sha256) [ $# -ge 2 ] || usage; sha256=$2; shift 2 ;;
    --record) [ $# -ge 2 ] || usage; record=$2; shift 2 ;;
    --hooks-dir) [ $# -ge 2 ] || usage; hooks_dir=$2; shift 2 ;;
    --openspec) openspec=1; shift ;;
    --store-dir) [ $# -ge 2 ] || usage; store_dir=$2; shift 2 ;;
    *) usage ;;
  esac
done
[ -z "$store_dir" ] || [ -n "$openspec" ] || usage
# The directory that the caller gave, for the command of the closing message.
store_dir_arg=$store_dir

command -v node >/dev/null 2>&1 || fail "node is not on the PATH."
top=$(git rev-parse --show-toplevel 2>/dev/null) || fail "run it in a git repository."
[ "$(pwd -P)" = "$(cd "$top" && pwd -P)" ] || fail "run it in the root directory of the repository, $top."

# The pin is in the record. --sha256 gives the hash only when the record does not exist, or has format 1.
# record_kind prints "pin" for a record with a pin, "format1" for a record of format 1, and fails for another file.
record_kind() {
  node -e '
    let record;
    try { record = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")); } catch { process.exit(1); }
    if (record === null || typeof record !== "object") process.exit(1);
    if (record.pin !== undefined) process.stdout.write("pin");
    else if (record.format === 1) process.stdout.write("format1");
    else process.exit(1);
  ' "$1"
}
migrate=""
if [ -e "$record" ]; then
  kind=$(record_kind "$record") || fail "the record $record is not a traceability record of format 1 or 2. Fix it, or remove it for a first install."
fi
if [ -e "$record" ] && [ "$kind" = "format1" ]; then
  [ -n "$sha256" ] || fail "the record $record has format 1, so it has no pin. Run the script once with --archive and --sha256 to move it to format 2."
  migrate=1
elif [ -e "$record" ]; then
  [ -z "$sha256" ] || fail "the record $record exists, so it holds the pin. Edit pin.sha256 in the record, and run the script without --sha256."
  sha256=$(node -e '
    const pin = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")).pin;
    const value = pin && pin.sha256;
    if (typeof value !== "string" || value === "") process.exit(1);
    process.stdout.write(value);
  ' "$record") || fail "the record $record has no pin.sha256."
else
  [ -n "$sha256" ] || usage
fi
[ -n "$archive" ] || fail "there is no archive file. Give --archive <file>, or set OSCAL_SPECS_ARCHIVE to the file."
[ -f "$archive" ] || fail "the archive $archive does not exist."

# 1. Verify the archive before any file changes.
if command -v sha256sum >/dev/null 2>&1; then
  actual=$(sha256sum "$archive" | cut -d ' ' -f 1)
elif command -v shasum >/dev/null 2>&1; then
  actual=$(shasum -a 256 "$archive" | cut -d ' ' -f 1)
else
  fail "there is no sha256sum and no shasum to verify the archive."
fi
[ "$actual" = "$sha256" ] || fail "the sha256 of $archive is $actual, not $sha256. No file changed."

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
trap 'exit 1' HUP INT TERM
tar -xzf "$archive" -C "$work"
set -- "$work"/*/
[ $# -eq 1 ] && [ -d "$1" ] || fail "the archive $archive does not hold one top directory. No file changed."
src="${1%/}/templates/binding"
for f in openspec/spec-ids.yaml openspec/traceability.json AGENTS.md hooks/pre-commit; do
  [ -f "$src/$f" ] || fail "the archive $archive has no templates/binding/$f. No file changed."
done
[ -f "${1%/}/VERSION" ] || fail "the archive $archive has no VERSION. No file changed."
version=$(tr -d '[:space:]' < "${1%/}/VERSION")
# The URL of the release asset for this version. The tag and the file name hold the version with each + written as %2B.
version_url=$(printf '%s' "$version" | sed 's/+/%2B/g')
archive_url="https://github.com/cairn-proofs/oscal-bindings-specs/releases/download/v$version_url/oscal-bindings-specs-$version_url.tar.gz"

# 2. The contract store block of AGENTS.md. The new file goes to the work directory, so that a failure changes no file.
# A line is a marker when it equals the marker text after the removal of one trailing carriage return.
begin="<!-- BEGIN oscal-bindings-specs -->"
end="<!-- END oscal-bindings-specs -->"
notes="## Binding notes"
# marker_counts prints the number of start lines, the number of end lines, and the line numbers of the first start line,
# the first end line and the first line "## Binding notes" in the file $1, with 0 for a line that does not exist.
marker_counts() {
  awk -v begin="$begin" -v end="$end" -v notes="$notes" '
    { line = $0; sub(/\r$/, "", line) }
    line == begin { starts++; if (!at_start) at_start = NR; next }
    line == end { ends++; if (!at_end) at_end = NR; next }
    line == notes && !at_notes { at_notes = NR }
    END { print starts + 0, ends + 0, at_start + 0, at_end + 0, at_notes + 0 }
  ' "$1"
}
# The template is the block: one start line first, and one end line last.
counts=$(marker_counts "$src/AGENTS.md")
set -- $counts
t_starts=$1 t_ends=$2 t_start=$3 t_end=$4
t_lines=$(awk 'END { print NR }' "$src/AGENTS.md")
{ [ "$t_starts" -eq 1 ] && [ "$t_ends" -eq 1 ] && [ "$t_start" -eq 1 ] && [ "$t_end" -eq "$t_lines" ]; } || \
  fail "the archive has a damaged templates/binding/AGENTS.md. No file changed."
agents_note=""
if [ ! -s AGENTS.md ]; then
  cp "$src/AGENTS.md" "$work/AGENTS.md"
else
  counts=$(marker_counts AGENTS.md)
  set -- $counts
  starts=$1 ends=$2 at_start=$3 at_end=$4 at_notes=$5
  if [ "$starts" -eq 1 ] && [ "$ends" -eq 1 ] && [ "$at_start" -lt "$at_end" ]; then
    { awk -v n="$at_start" 'NR < n' AGENTS.md; cat "$src/AGENTS.md"; awk -v n="$at_end" 'NR > n' AGENTS.md; } > "$work/AGENTS.md"
  elif [ "$starts" -ne 0 ] || [ "$ends" -ne 0 ]; then
    fail "AGENTS.md holds $starts start lines and $ends end lines of the contract store block. Make it hold one start line above one end line, or no marker line. No file changed."
  elif [ "$at_notes" -gt 0 ]; then
    { cat "$src/AGENTS.md"; echo; tail -n "+$at_notes" AGENTS.md; } > "$work/AGENTS.md"
    agents_note="replaced the text of AGENTS.md above the line \"$notes\" with the contract store block"
  else
    { cat AGENTS.md; [ -z "$(tail -c 1 AGENTS.md)" ] || echo; echo; cat "$src/AGENTS.md"; } > "$work/AGENTS.md"
    agents_note="added the contract store block at the end of AGENTS.md"
  fi
fi
# The positional parameters hold the top directory of the archive again.
set -- "$work"/*/

# The record goes to a file in the work directory first, so a failure leaves no partial record.
# A new record, or a record of format 1, gets the pin. The pin.archive member of each record gets the URL of the archive.
node -e '
  const fs = require("fs");
  const [template, file, archive, sha256, migrate, exists] = process.argv.slice(1);
  let record;
  if (exists === "" || migrate !== "") {
    record = JSON.parse(fs.readFileSync(template, "utf8"));
    record.pin = { archive, sha256 };
    if (migrate !== "") record.operations = JSON.parse(fs.readFileSync(file, "utf8")).operations ?? [];
  } else {
    record = JSON.parse(fs.readFileSync(file, "utf8"));
    if (record.pin.archive === archive) process.exit(3);
    record.pin = { ...record.pin, archive };
  }
  process.stdout.write(JSON.stringify(record, null, 2) + "\n");
' "$src/openspec/traceability.json" "$record" "$archive_url" "$sha256" "$migrate" "${kind:+exists}" > "$work/record.json" && status=0 || status=$?
[ "$status" -eq 0 ] || [ "$status" -eq 3 ] || fail "the script cannot write the record $record. No file changed."

# With --openspec: the store id, the store directory, and the OpenSpec registry. Each failure here changes no file.
if [ -n "$openspec" ]; then
  command -v openspec >/dev/null 2>&1 || fail "openspec is not on the PATH. The option --openspec registers the archive as an OpenSpec store. No file changed."
  store_id=$(printf '%s' "oscal-bindings-specs-$version" | sed 's/[^A-Za-z0-9][^A-Za-z0-9]*/-/g')
  printf '%s' "$store_id" | grep -Eq '^[a-z0-9]+(-[a-z0-9]+)*$' || fail "VERSION $version of the archive gives no valid store id. No file changed."
  if [ -z "$store_dir" ]; then
    [ -n "${HOME:-}" ] || fail "HOME is not set. Give --store-dir <dir>."
    store_dir="$HOME/openspec/$store_id"
  fi
  # A directory that exists must be the store of this id: store.yaml holds the line "version: 1" and the line "id: <id>".
  store_dir_existed=""
  # A symbolic link with no target exists too, so that a failure below never removes it.
  if [ -e "$store_dir" ] || [ -L "$store_dir" ]; then
    store_dir_existed=1
    store_yaml="$store_dir/.openspec-store/store.yaml"
    { [ -f "$store_yaml" ] && tr -d '\r' < "$store_yaml" | grep -qx "version: 1" && tr -d '\r' < "$store_yaml" | grep -qx "id: $store_id"; } || \
      fail "the store directory $store_dir exists and is not the store $store_id. Give another --store-dir, or remove $store_dir."
  fi
  # The registry check compares the registered root of the store id with the store directory. A path is made absolute,
  # and the real path of its nearest existing ancestor replaces that ancestor, so a symbolic link and a directory that
  # does not exist yet compare by their real location.
  listing=$(openspec store list --json 2>"$work/list.err") || fail "openspec store list failed: $listing$(cat "$work/list.err")"
  registered=$(printf '%s' "$listing" | node -e '
    const fs = require("fs");
    const path = require("path");
    const [dir, id] = process.argv.slice(1);
    const real = (p) => {
      let at = path.resolve(p);
      const rest = [];
      while (!fs.existsSync(at) && path.dirname(at) !== at) {
        rest.unshift(path.basename(at));
        at = path.dirname(at);
      }
      return path.join(fs.realpathSync(at), ...rest);
    };
    let data;
    try { data = JSON.parse(fs.readFileSync(0, "utf8")); } catch { process.exit(1); }
    if (data === null || typeof data !== "object" || !Array.isArray(data.stores)) process.exit(1);
    const entry = data.stores.find((s) => s && s.id === id);
    if (!entry) process.stdout.write("none");
    else if (typeof entry.root === "string" && real(entry.root) === real(dir)) process.stdout.write("same");
    else process.stdout.write("other " + entry.root);
  ' "$store_dir" "$store_id") || fail "openspec store list failed: $listing$(cat "$work/list.err")"
  case $registered in
    other\ *) fail "the store id $store_id is registered at ${registered#other }. Give --store-dir $(quoted "${registered#other }"), or run openspec store unregister $store_id." ;;
  esac

  # Write the store directory, then register it. A failure removes a directory that this run created.
  store_failed() {
    [ -n "$store_dir_existed" ] || rm -rf "$store_dir"
    fail "$* No file of the binding changed."
  }
  mkdir -p "$store_dir" || store_failed "the script cannot create the store directory $store_dir."
  cp -R "${1%/}/." "$store_dir/" || store_failed "the script cannot copy the archive to $store_dir."
  mkdir -p "$store_dir/openspec" && printf 'schema: spec-driven\n' > "$store_dir/openspec/config.yaml" || \
    store_failed "the script cannot write openspec/config.yaml in $store_dir."
  # A registered store with a directory that was valid before this run needs no new registration.
  if [ "$registered" != "same" ] || [ -z "$store_dir_existed" ]; then
    register_out=$(openspec store register "$store_dir" --id "$store_id" --yes 2>&1) || store_failed "openspec store register failed: $register_out."
  fi
  echo "the OpenSpec store $store_id is registered at $store_dir"
fi

# 3. The hook, the record and AGENTS.md. Each failure before this point changed no file.
mkdir -p "$hooks_dir"
awk -v record="$record" '
  function note() { return index($0, "#") ? "  " substr($0, index($0, "#")) : "" }
  /^RECORD="/ { print "RECORD=\"${OSCAL_SPECS_RECORD:-" record "}\"" note(); next }
  { print }
' "$src/hooks/pre-commit" > "$hooks_dir/pre-commit"
chmod +x "$hooks_dir/pre-commit"
echo "wrote $hooks_dir/pre-commit"
mkdir -p "$(dirname "$record")"
if [ "$status" -eq 3 ]; then
  echo "kept $record"
else
  cp "$work/record.json" "$record"
  if [ -n "$migrate" ]; then echo "moved $record to format 2"; elif [ -n "${kind:-}" ]; then echo "wrote pin.archive in $record"; else echo "wrote $record"; fi
fi
cp "$work/AGENTS.md" AGENTS.md
[ -z "$agents_note" ] || echo "$agents_note"
echo "wrote AGENTS.md"
config_written=""
if [ -n "$openspec" ]; then
  mkdir -p openspec
  if [ -e openspec/spec-ids.yaml ]; then
    echo "kept openspec/spec-ids.yaml"
  else
    cp "$src/openspec/spec-ids.yaml" openspec/spec-ids.yaml
    echo "wrote openspec/spec-ids.yaml"
  fi
  # OpenSpec reads config.yaml, or else config.yml. A new config.yaml would hide a config.yml of the binding.
  config=openspec/config.yaml
  [ -e "$config" ] || [ ! -e openspec/config.yml ] || config=openspec/config.yml
  if [ -e "$config" ]; then
    echo "kept $config"
  else
    cat > openspec/config.yaml <<CONFIG
# OpenSpec config of this binding. The install script wrote it once and does not change it.
# The id names the OpenSpec store of the pinned spec artifact.
# After a pin move, set it to the id that the install script prints.
references:
  - id: $store_id
CONFIG
    config_written=1
    echo "wrote openspec/config.yaml"
  fi
fi

# 4. Activate the hook.
current=$(git config --get core.hooksPath || true)
if [ -z "$current" ]; then
  git config core.hooksPath "$hooks_dir"
  echo "set core.hooksPath to $hooks_dir"
elif [ "$current" != "$hooks_dir" ]; then
  echo "core.hooksPath is $current, so the hook in $hooks_dir is not active. Call it from $current/pre-commit."
fi

# 5. The badge of the record holds VERSION of the archive, and the conformance report restates the record. The binding
# commits the report. The checker can still report failures, such as a missing status.
# It reads the ledger and the specs of the binding, so it runs after the files above.
store="${1%/}"
node "$store/templates/binding/bin/check-binding.mjs" --contract-store "$store" --record "$record" --write || \
  echo "The binding checker reported failures. Fix them before the first commit."

# With --openspec, the references entry of a config that the binding owns must name the store id. The checker of the
# archive parses the config as YAML. A comment line, an unrelated `id:` key and a file that is not YAML name no store.
if [ -n "$openspec" ] && [ -z "$config_written" ]; then
  named=$(CHECKER="$store/templates/binding/bin/check-binding.mjs" CONFIG_FILE="$config" node --input-type=module -e '
    import fs from "node:fs";
    import { pathToFileURL } from "node:url";
    const { referenceIds } = await import(pathToFileURL(process.env.CHECKER).href);
    process.stdout.write(referenceIds(fs.readFileSync(process.env.CONFIG_FILE, "utf8")).join("\n"));
  ' 2>/dev/null || true)
  printf '%s\n' "$named" | grep -qx "$store_id" || \
    echo "$config names no store $store_id. Set the id of its references entry to $store_id."
fi

echo
# The command that refreshes badge after the statuses change: this script, with the same archive, record and hooks directory.
again="sh install.sh --archive <file>"
[ "$record" = "openspec/traceability.json" ] || again="$again --record $(quoted "$record")"
[ "$hooks_dir" = ".githooks" ] || again="$again --hooks-dir $(quoted "$hooks_dir")"
[ -z "$openspec" ] || again="$again --openspec"
[ -z "$store_dir_arg" ] || again="$again --store-dir $(quoted "$store_dir_arg")"
echo "Next: give a status to each requirement in $record. Add the facts of the binding to AGENTS.md outside the contract"
echo "store block, which the script rewrites on each run. A status changes the implemented share and the conformance"
echo "report, so then run the script again to refresh badge and to write the report. Commit the record and the report,"
echo "docs/conformance.md by default: $again"
echo "The script reads the archive from OSCAL_SPECS_ARCHIVE when there is no --archive."
echo "The hook runs the binding checker before each commit."
