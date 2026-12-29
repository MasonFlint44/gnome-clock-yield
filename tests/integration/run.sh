#!/bin/bash
# run.sh   Runs suite.js in real GNOME Shell, in a container.
#   GNOME=n     GNOME Shell version to test (default 51)
#   REBUILD=1   rebuild the image with current packages
#   EXT=dir     test another copy of extension/
set -euo pipefail
cd "$(dirname "$0")"
gnome=${GNOME:-51}
fedora=$((gnome - 6))     # Fedora 44 has GNOME 50, 45 has 51
image=clock-yield-test:$gnome
ext=$(cd "${EXT:-../../extension}" && pwd)

if [ "${REBUILD:-0}" = 1 ]; then
    docker build -q --pull --no-cache --build-arg FEDORA=$fedora -t "$image" - < Dockerfile
elif ! docker image inspect "$image" >/dev/null 2>&1; then
    docker build -q --build-arg FEDORA=$fedora -t "$image" - < Dockerfile
fi
version=$(docker run --rm --entrypoint gnome-shell "$image" --version)
echo "$version"
[[ $version == "GNOME Shell $gnome."* ]] || { echo "expected GNOME $gnome" >&2; exit 1; }

out=$PWD/.out/$gnome
rm -rf "$out"; mkdir -p "$out"
timeout 180 docker run --rm --init --network none --shm-size=1g \
    -v "$ext:/ext:ro" -v "$PWD:/tests:ro" -v "$out:/out" -e LANG=C.UTF-8 "$image" ||
    { echo "FAILED (logs and screenshots: $out)"; exit 1; }
