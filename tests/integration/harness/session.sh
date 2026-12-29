#!/bin/bash
# As "tester", inside dbus-run-session: headless gnome-shell and the tests.
set -uo pipefail
exec >&3 2>&1 3>&-      # past the noise of the bus and its services
cd ~ || exit
export XDG_SESSION_TYPE=wayland
gnome-shell --headless --no-x11 --virtual-monitor 1280x800 > "$RUN/shell.log" 2>&1 &
shell=$!

gjs -m /tests/suite.js
rc=$?
kill "$shell" 2>/dev/null
if grep -A5 'JS ERROR' "$RUN/shell.log"; then
    echo "FAIL errors in the shell's log"; rc=1
fi
exit $rc
