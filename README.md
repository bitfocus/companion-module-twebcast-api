# companion-module-twebcast-api

Bitfocus Companion module for the [Twebcast](https://twebcast.com) public event API.

This is the first working version (**First Light**) for **Companion 5.1+** (module API 2.2). It is a clean JavaScript ESM rebuild of the 2024 Companion 3.x stub.

User-facing setup is documented in [companion/HELP.md](./companion/HELP.md).

## Requirements

- Companion **5.1.4+**
- Node.js **22.22+** (Companion 5.1 uses Node 22 for modules)
- Yarn 4 (`corepack enable`)

## Local development (macOS Apple Silicon + Stream Deck)

1. Install Companion 5.1.4 or later (macOS arm64) from [https://bitfocus.io/companion](https://bitfocus.io/companion).
2. **Quit the Elgato Stream Deck app.** Companion talks to the hardware directly; both apps cannot own the deck at the same time.
3. Clone this repository next to any other developer modules, for example:

   ```bash
   mkdir -p ~/companion-dev
   git clone https://github.com/twebcast/companion-module-twebcast-api.git ~/companion-dev/companion-module-twebcast-api
   cd ~/companion-dev/companion-module-twebcast-api
   corepack enable
   yarn install
   ```

4. Open the Companion launcher → **Settings** → set **Developer modules path** to the _parent_ folder (`~/companion-dev`) and enable **Developer modules**.
5. Start Companion. Add a **Twebcast** connection, or import a template from `templates/` (see below).
6. Set Environment **Stage** (`https://stage.twebcast.com`) for testing, plus Event ID and API key from Advanced settings → API Explorer.
7. Drag presets onto the Stream Deck.

The connection stays **Connecting** until the first successful poll of `get-tracks` and `action/get-all`.

## Import a Stream Deck template

The module ships with two Companion 5.1 import files that use **position-indexed** actions (no hardcoded track or slot UUIDs). Import one config, fill in the Event ID and API key on the `twebcast` connection, and every page updates from the connected event.

| File                                                                                                           | Deck                                   |
| -------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| [`templates/twebcast-streamdeck-xl.companionconfig`](./templates/twebcast-streamdeck-xl.companionconfig)       | Stream Deck XL (4×8, 5 pages)          |
| [`templates/twebcast-streamdeck-small.companionconfig`](./templates/twebcast-streamdeck-small.companionconfig) | Stream Deck / Mini-style 3×5 (6 pages) |

In Companion: **Import / Export → Import**, choose the `.companionconfig` file, import the **Twebcast** connection plus pages, then paste your Event ID and API key.

After import, unused slots and unconfigured action/toggle buttons dim, the current slot highlights **green**, SCREEN MODE flips black/blue with attach state, configured toggles show green when ON, and configured actions flash green for 1.5s after a successful trigger.

Regenerate the files after layout changes with `yarn generate:templates`.

## Releases (Step 1 distribution)

Each GitHub Release ships the compiled Companion module (`.tgz`) plus the XL and Small Stream Deck templates. This is the Step 1 install path (not the Bitfocus module store).

### Cut a release

1. Set `version` in `package.json` to the new version (for example `1.0.0` or `1.0.0-beta.1`).
2. Commit and merge that change.
3. Tag the merged commit `vX.Y.Z` — the tag **must** be `v` plus the same `package.json` version — and push the tag:

   ```bash
   git tag v1.0.0
   git push origin v1.0.0
   ```

4. The **Release** workflow (`.github/workflows/release.yml`) runs on `v*` tags: it installs with Yarn 4, checks that the tag matches `package.json`, then runs `yarn test`, `yarn check`, and `yarn package`. It publishes a GitHub Release with:
   - `twebcast-api-X.Y.Z.tgz` (Companion module package from `companion-module-build`)
   - `twebcast-streamdeck-xl.companionconfig`
   - `twebcast-streamdeck-small.companionconfig`

Tags that contain a hyphen (for example `v1.0.0-beta.1`) are published as **pre-releases**. A tag that does not match `package.json` fails the workflow so a mismatched `.tgz` is never shipped.

### Install the module (end users)

1. Open the [GitHub Releases](https://github.com/twebcast/companion-module-twebcast-api/releases) page and download the `.tgz` for the version you want.
2. In Companion go to **Modules → Import module package** and choose that `.tgz`.
3. Add a **Twebcast** connection, or import a Stream Deck template from the same Release (**Import / Export → Import**) and then set Event ID and API key.

## Scripts

```bash
yarn test                 # node --test
yarn check                # companion-module-check (manifest / package validation)
yarn package              # companion-module-build (writes pkg/ and a .tgz; do not commit those)
yarn generate:templates   # rewrite templates/*.companionconfig
yarn format               # prettier
```

## Layout

| Path                                                        | Role                                                                       |
| ----------------------------------------------------------- | -------------------------------------------------------------------------- |
| `src/main.js`                                               | Companion 5.1 ESM entrypoint (`export default class` + `UpgradeScripts`)   |
| `src/api.js`                                                | Public REST client (`Authorization: Bearer`, error mapping)                |
| `src/state.js`                                              | Track / action parsing (main participant track, slot names, UUID-safe IDs) |
| `src/actions.js` `feedbacks.js` `variables.js` `presets.js` | Dynamic Companion surface                                                  |
| `src/config.js`                                             | Environment, Event ID, secret API key, poll interval                       |
| `scripts/generate-templates.js`                             | Builds the XL and Small `.companionconfig` files                           |
| `scripts/release-assets.js`                                 | Tag/version check and `.tgz` + template lookup for GitHub Releases         |
| `.github/workflows/release.yml`                             | Tag-triggered build that publishes the `.tgz` and Stream Deck templates    |
| `templates/`                                                | Ready-to-import Stream Deck layouts                                        |
| `test/`                                                     | Unit tests (`node --test`)                                                 |

## v1 scope

Included: next/previous/goto slot, action 1–3, toggle 1–3, e-meeting, screen play/pause, attach (with live attached/detached feedback), move up, and move down, **selectable current screen track** (`< TRACK` / `TRACK >`) for events with more than one screen, reloads, refresh now, boolean feedbacks, variables, sectioned presets, **dynamic position-indexed main-track controls**, and ready-to-import XL/Small Stream Deck templates.

Not included: `reset-event` (destructive), screen playing/connected feedbacks, Bitfocus module store publishing.

## License

MIT. See [LICENSE](./LICENSE).
