# Clock Yield

A GNOME Shell extension that keeps the top bar's clock centered until the
status icons need the room, then slides it aside just far enough.

![The top bar with 14 extra icons. Without the extension the clock is centered and the last icons are cut off. With it the clock has moved left and every icon shows.](docs/before-after.png)

*Top: stock GNOME. Bottom: with Clock Yield. Same icons, same screen.*

## Why

GNOME keeps the clock in the middle and gives the icons no more than the space
beside it. With many icons, or a narrow screen, the last ones get pushed off
the edge while there's empty space on the other side of the clock. Other
extensions move the clock for good. This one only moves it while that's needed.

## What it does

- The clock moves toward the workspace indicator by exactly what the icons are
  missing, and back when they need less.
- It never covers the items on the other side of the bar.
- It works mirrored in right-to-left languages.

It has no settings, writes no files, starts no programs and makes no network
requests.

### Limits

- Once the clock reaches the items on the other side, there's no more room to
  give, and icons get cut off as they do without the extension.
- It relies on shell internals that GNOME doesn't promise to keep stable, so a
  GNOME update can break it.
- With Dash to Panel it does nothing, because that extension lays out the bar
  itself. They didn't get in each other's way in a test with version 74 and a
  horizontal panel.

## Requirements

GNOME Shell 50 or 51.

## Install

```sh
git clone https://github.com/MasonFlint44/gnome-clock-yield
cd gnome-clock-yield
./tools/install-dev.sh
# log out and back in (Wayland loads new extensions at login), then:
gnome-extensions enable clock-yield@masonflint.com
```

Remove with `gnome-extensions uninstall clock-yield@masonflint.com`.

## Develop

```sh
npm install        # eslint only
npm run lint
npm test           # gjs unit tests for the arithmetic
npm run test:integration   # real GNOME Shell in Docker, with fake icons
./tools/pack.sh    # build/clock-yield@masonflint.com.shell-extension.zip
./tools/install-dev.sh     # build and install the working tree
```

## License

MIT. See [LICENSE](LICENSE).
