#!/usr/bin/env bash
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

# Verify, then compile to JavaScript and Python. Outputs go to formal/build/. See REPORT.md.
# Dafny comes from mise.toml. Set Z3 to the path of a Z3 build to pass --solver-path; unset, Dafny uses its default Z3.
set -euo pipefail
cd "$(dirname "$0")"
mkdir -p build
SOLVER=()
[ -n "${Z3:-}" ] && SOLVER=(--solver-path "$Z3")
# The character type is Unicode scalar values (#142). Do not depend on the Dafny default.
UNICODE=(--unicode-char=true)

# 1. Full verification of every file (included files are not verified by default).
( time { dafny verify "${UNICODE[@]}" ${SOLVER[@]+"${SOLVER[@]}"} --verify-included-files dafny/Api.dfy; dafny verify "${UNICODE[@]}" ${SOLVER[@]+"${SOLVER[@]}"} dafny/SpecProps.dfy; } ) 2>&1 | tee build/verify.log

# 2. Translate. The runtime is included so that each output stands alone.
rm -rf build/js build/py
mkdir -p build/js build/py
dafny translate js "${UNICODE[@]}" --no-verify --include-runtime -o build/js/formal dafny/Api.dfy
dafny translate py "${UNICODE[@]}" --no-verify --include-runtime -o build/py/formal dafny/Api.dfy

# 3. The JS output runs Main when loaded and exports nothing: cut the last line, export the modules.
sed '$d' build/js/formal.js > build/js/formal_lib.js
echo 'module.exports = { _dafny, Spec, Impl, Parser, Api };' >> build/js/formal_lib.js

# 4. JS runtime dependency, from package-lock.json, with install scripts off.
npm ci --ignore-scripts --no-audit --no-fund --silent
