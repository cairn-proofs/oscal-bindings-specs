#!/bin/sh
# Installs the binding templates of the OSCAL bindings spec store in a binding repository, from templates/binding/
# of the spec artifact that the binding pins. Run it in the root directory of the binding, at the first install and
# on each pin move:
#
#   first install:   sh install.sh --archive <spec artifact .tar.gz> --sha256 <hex> [--record <path>] [--hooks-dir <dir>]
#   pin move:        sh install.sh --archive <spec artifact .tar.gz> [--record <path>] [--hooks-dir <dir>]
#   format 1 record: sh install.sh --archive <spec artifact .tar.gz> --sha256 <hex> [--record <path>] [--hooks-dir <dir>]
#
# The archive file can be at any path. --archive gives it. When there is no --archive, the script reads the path from
# the environment variable OSCAL_SPECS_ARCHIVE. --archive has precedence. No record member holds the path.
#
# 1. It reads the pin from the record. When the record does not exist, it takes --sha256, and writes a record with
#    that pin. When the record exists, it takes no --sha256: edit `pin.sha256` in the record. A record of format 1
#    has no pin. The script takes --sha256 for it, and moves it to format 2: it keeps `operations`, and adds the pin,
#    an empty `requirements` and `badge`.
# 2. It verifies the archive by its sha256. On a different hash, it fails and changes no file.
# 3. It writes openspec/config.yaml, and <hooks-dir>/pre-commit with the path of the record.
# 4. It writes openspec/spec-ids.yaml only when it does not exist.
# 5. It writes AGENTS.md from the template, and keeps the section "Binding notes" of an existing AGENTS.md. An
#    existing AGENTS.md without that section goes into the section.
# 6. It sets core.hooksPath to <hooks-dir> when core.hooksPath is not set. It does not change another value.
# 7. It writes `pin.archive` on each run: the URL of the release asset for VERSION of the archive. It does not
#    download the archive.
# 8. It runs the binding checker of the archive with --write, so that `badge` holds VERSION of the archive.
#
# The default record is openspec/traceability.json, and the default hooks directory is .githooks.

set -eu

usage() {
  echo "usage: sh install.sh [--archive <spec artifact .tar.gz>] [--sha256 <hex>] [--record <path>] [--hooks-dir <dir>]" >&2
  echo "       The archive is the file of --archive, or the file that OSCAL_SPECS_ARCHIVE names. --archive has precedence." >&2
  echo "       --sha256 is for the first install, and for a record of format 1, which has no pin." >&2
  exit 2
}
fail() {
  echo "install: $*" >&2
  exit 1
}

archive=${OSCAL_SPECS_ARCHIVE:-}
sha256=""
record="openspec/traceability.json"
hooks_dir=".githooks"
while [ $# -gt 0 ]; do
  case $1 in
    --archive) [ $# -ge 2 ] || usage; archive=$2; shift 2 ;;
    --sha256) [ $# -ge 2 ] || usage; sha256=$2; shift 2 ;;
    --record) [ $# -ge 2 ] || usage; record=$2; shift 2 ;;
    --hooks-dir) [ $# -ge 2 ] || usage; hooks_dir=$2; shift 2 ;;
    *) usage ;;
  esac
done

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
for f in openspec/config.yaml openspec/spec-ids.yaml openspec/traceability.json AGENTS.md hooks/pre-commit; do
  [ -f "$src/$f" ] || fail "the archive $archive has no templates/binding/$f. No file changed."
done
[ -f "${1%/}/VERSION" ] || fail "the archive $archive has no VERSION. No file changed."
version=$(tr -d '[:space:]' < "${1%/}/VERSION")
# The URL of the release asset for this version. The tag and the file name hold the version with each + written as %2B.
version_url=$(printf '%s' "$version" | sed 's/+/%2B/g')
archive_url="https://github.com/cairn-proofs/oscal-bindings-specs/releases/download/v$version_url/oscal-bindings-specs-$version_url.tar.gz"

# 2. The template config and the hook.
mkdir -p openspec "$hooks_dir"
cp "$src/openspec/config.yaml" openspec/config.yaml
echo "wrote openspec/config.yaml"
awk -v record="$record" '
  function note() { return index($0, "#") ? "  " substr($0, index($0, "#")) : "" }
  /^RECORD="/ { print "RECORD=\"${OSCAL_SPECS_RECORD:-" record "}\"" note(); next }
  { print }
' "$src/hooks/pre-commit" > "$hooks_dir/pre-commit"
chmod +x "$hooks_dir/pre-commit"
echo "wrote $hooks_dir/pre-commit"

# 3. The ledger, and the record with the pin, only when they do not exist.
if [ -e openspec/spec-ids.yaml ]; then
  echo "kept openspec/spec-ids.yaml"
else
  cp "$src/openspec/spec-ids.yaml" openspec/spec-ids.yaml
  echo "wrote openspec/spec-ids.yaml"
fi
# The record goes to a file in the work directory first, so a failure leaves no partial record.
# A new record, or a record of format 1, gets the pin. The pin.archive member of each record gets the URL of the archive.
mkdir -p "$(dirname "$record")"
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
if [ "$status" -eq 3 ]; then
  echo "kept $record"
elif [ "$status" -ne 0 ]; then
  fail "the script cannot write the record $record."
else
  cp "$work/record.json" "$record"
  if [ -n "$migrate" ]; then echo "moved $record to format 2"; elif [ -n "${kind:-}" ]; then echo "wrote pin.archive in $record"; else echo "wrote $record"; fi
fi

# 4. The agent guide, with the section "Binding notes" of the binding.
notes="## Binding notes"
if [ -f AGENTS.md ]; then
  if grep -qx "$notes" AGENTS.md; then
    awk -v h="$notes" 'f { print } $0 == h { f = 1 }' AGENTS.md > "$work/notes"
  else
    { echo; cat AGENTS.md; } > "$work/notes"
    echo "moved the text of the existing AGENTS.md into its section \"Binding notes\""
  fi
  awk -v h="$notes" '{ print } $0 == h { exit }' "$src/AGENTS.md" > "$work/AGENTS.md"
  cat "$work/notes" >> "$work/AGENTS.md"
  cp "$work/AGENTS.md" AGENTS.md
else
  cp "$src/AGENTS.md" AGENTS.md
fi
echo "wrote AGENTS.md"

# 5. Activate the hook.
current=$(git config --get core.hooksPath || true)
if [ -z "$current" ]; then
  git config core.hooksPath "$hooks_dir"
  echo "set core.hooksPath to $hooks_dir"
elif [ "$current" != "$hooks_dir" ]; then
  echo "core.hooksPath is $current, so the hook in $hooks_dir is not active. Call it from $current/pre-commit."
fi

# 6. The badge of the record holds VERSION of the archive. The checker can still report failures, such as a missing status.
# It reads the ledger and the specs of the binding, so it runs after the files above.
store="${1%/}"
node "$store/templates/binding/bin/check-binding.mjs" --contract-store "$store" --record "$record" --write || \
  echo "The binding checker reported failures. Fix them before the first commit."

echo
# The command that refreshes badge after the statuses change: this script, with the same archive, record and hooks directory.
again="sh install.sh --archive <file>"
[ "$record" = "openspec/traceability.json" ] || again="$again --record $record"
[ "$hooks_dir" = ".githooks" ] || again="$again --hooks-dir $hooks_dir"
echo "Next: add the prefixes of the binding to openspec/spec-ids.yaml, give a status to each requirement in $record,"
echo "and fill the section \"Binding notes\" of AGENTS.md. A status changes the implemented share, so then run the"
echo "script again to refresh badge, and commit: $again"
echo "The script reads the archive from OSCAL_SPECS_ARCHIVE when there is no --archive."
echo "The hook runs the binding checker before each commit."
echo "To plan against this release, check out its tag in the contract store clone that OpenSpec reads:"
echo "  git -C <clone> checkout v$version"
