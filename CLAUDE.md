# Clock Yield: notes for working on this repo

GNOME Shell 50-51 extension: the top bar's clock gives way to status icons that
would otherwise be cut off. README.md explains the why.

## Commands

```sh
npm run lint     # eslint (PATH needs node: ~/.nvm/versions/node/*/bin)
npm test         # gjs -m tests/layout.test.js
npm run test:integration   # Docker, GNOME 51; GNOME=50 for 50. See its README
./tools/pack.sh  # build/…shell-extension.zip (only extension/ goes in)
```

## How it works

- `Panel.vfunc_allocate` (ui/panel.js) allocates the left box, the center box,
  then the right box. Each side gets at most half of what the clock leaves.
- The extension leaves those allocations alone. It swaps the layout managers of
  `_centerBox` and `_rightBox` for ones that place the children outside the
  box they were given. Clicks still land, since Clutter picks the children.
- When only the icons change, GNOME skips the center box because its own
  allocation is the same. `EndLayout` notices and asks for a relayout from an
  idle callback, since that can't be done during a layout pass.

## Rules

- `extension/lib/layout.js` stays pure (no GI imports) and does the arithmetic.
  New behavior gets a test in `tests/layout.test.js` and one in
  `tests/integration/suite.js`, which runs every test in both directions.
- Everything replaced in `enable()` is put back in `disable()`.
- Add a `shell-version` only after testing it, and to the matrix in ci.yml.
- Follow the extensions.gnome.org review guidelines
  (https://gjs.guide/extensions/review-guidelines/review-guidelines.html).

## Releasing

1. Rename `## [Unreleased]` in CHANGELOG.md to `## [x.y.z] - YYYY-MM-DD`.
2. Set `version-name` in `extension/metadata.json` to `x.y.z`. Don't set
   `version`: extensions.gnome.org manages it.
3. Commit and push, then
   `git tag -a vx.y.z -m 'Clock Yield x.y.z' && git push origin vx.y.z`.
4. `release.yml` checks that they agree, runs CI and publishes the zip.
