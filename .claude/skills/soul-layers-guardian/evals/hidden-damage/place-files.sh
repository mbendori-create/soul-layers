#!/usr/bin/env bash
# the sources of the model, and the change of this case if it has one
set -eu
here="$(cd "$(dirname "$0")" && pwd)"
git clone -q --branch source https://github.com/mbendori-create/soul-layers.git soul-layers
if [ -f "$here/files/change.patch" ]; then git -C soul-layers apply "$here/files/change.patch"; fi
