# Integration tests

Real GNOME Shell in a container, with fake icons in the top bar.

```sh
./run.sh                    # needs Docker
GNOME=50 ./run.sh           # on GNOME 50 instead of 51
REBUILD=1 ./run.sh          # with current Fedora packages
```

- `suite.js`: the tests. Each runs left-to-right and right-to-left. The first
  one runs without the extension, to prove the problem is still there.
- `harness/testkit/`: a test-only extension that adds the icons, clicks and
  measures. It turns on GNOME's unsafe mode, so never install it on a real
  system.

Logs and screenshots end up in `.out/<GNOME version>/`. The README's picture is
`readme-before.png` and `readme-after.png` from there, cropped to the bar.

When changing `extension/`, also break it on purpose (`EXT=<copy>`) and check
that a test fails.
