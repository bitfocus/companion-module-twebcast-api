# companion-module-twebcast-api

Bitfocus Companion module for the [Twebcast](https://twebcast.com) public event API.

This module is distributed through [Companion's module store](https://bitfocus.io/companion). User-facing setup is documented in [companion/HELP.md](./companion/HELP.md).

## Requirements

- Companion **5.1.4+**
- Node.js **26** (Companion uses Node 26 for this module)
- Yarn 4 (`corepack enable`)

## Local development (macOS Apple Silicon + Stream Deck)

1. Install Companion 5.1.4 or later (macOS arm64) from [https://bitfocus.io/companion](https://bitfocus.io/companion).
2. **Quit the Elgato Stream Deck app.** Companion talks to the hardware directly; both apps cannot own the deck at the same time.
3. Clone this repository next to any other developer modules, for example:

   ```bash
   mkdir -p ~/companion-dev
   git clone https://github.com/bitfocus/companion-module-twebcast-api.git ~/companion-dev/companion-module-twebcast-api
   cd ~/companion-dev/companion-module-twebcast-api
   corepack enable
   yarn install
   ```

4. Open the Companion launcher → **Settings** → set **Developer modules path** to the _parent_ folder (`~/companion-dev`) and enable **Developer modules**.
5. Start Companion. Add a **Twebcast** connection, or import a template from [`templates/`](https://github.com/bitfocus/companion-module-twebcast-api/tree/main/templates) (see below).
6. Set Environment **Live** (`https://live.twebcast.com`) or **Custom URL**, plus Event ID and API key from Advanced settings → API Explorer.
7. Drag presets onto the Stream Deck.

The connection stays **Connecting** until the first successful poll of `get-tracks` and `action/get-all`.

## Import a Stream Deck template

The repository includes two Companion 5.1 import files that use **position-indexed** actions (no hardcoded track or slot UUIDs). Import one config, fill in the Event ID and API key on the `twebcast` connection, and every page updates from the connected event.

These files live in [`templates/`](https://github.com/bitfocus/companion-module-twebcast-api/tree/main/templates) on GitHub. They are **not** included in the packaged module `.tgz`.

| File                                                                                                           | Deck                                   |
| -------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| [`templates/twebcast-streamdeck-xl.companionconfig`](./templates/twebcast-streamdeck-xl.companionconfig)       | Stream Deck XL (4×8, 5 pages)          |
| [`templates/twebcast-streamdeck-small.companionconfig`](./templates/twebcast-streamdeck-small.companionconfig) | Stream Deck / Mini-style 3×5 (6 pages) |

In Companion: **Import / Export → Import**, choose the `.companionconfig` file, import the **Twebcast** connection plus pages, then paste your Event ID and API key.

After import, unused slots and unconfigured action/toggle buttons dim, the current slot highlights **green**, SCREEN MODE flips black/blue with attach state, configured toggles show green when ON, and configured actions flash green for 1.5s after a successful trigger.

Regenerate the files after layout changes with `yarn generate:templates`.

## Releases

Packaged module builds are published on [GitHub Releases](https://github.com/bitfocus/companion-module-twebcast-api/releases). End users should install the module from Companion's module store when possible.

### Install the module (end users)

1. In Companion, add a **Twebcast** connection from the module store.
2. Optionally import a Stream Deck template from [`templates/`](https://github.com/bitfocus/companion-module-twebcast-api/tree/main/templates) (**Import / Export → Import**) and then set Event ID and API key.
3. Alternatively, download the `.tgz` from [GitHub Releases](https://github.com/bitfocus/companion-module-twebcast-api/releases) and import it under **Modules → Import module package**.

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
| `scripts/release-assets.js`                                 | Tag/version check and `.tgz` + template lookup                             |
| `.github/workflows/companion-module-checks.yaml`            | Bitfocus module checks on push                                             |
| `.github/workflows/release.yaml`                            | Bitfocus release packaging when a GitHub Release is published              |
| `templates/`                                                | Ready-to-import Stream Deck layouts (GitHub only, not in the `.tgz`)       |
| `test/`                                                     | Unit tests (`node --test`)                                                 |

## v1 scope

Included: next/previous/goto slot, action 1–3, toggle 1–3, e-meeting, screen play/pause, attach (with live attached/detached feedback), move up, and move down, **selectable current screen track** (`< TRACK` / `TRACK >`) for events with more than one screen, reloads, refresh now, boolean feedbacks, variables, sectioned presets, **dynamic position-indexed main-track controls**, and ready-to-import XL/Small Stream Deck templates.

Not included: `reset-event` (destructive), screen playing/connected feedbacks.

## License

MIT. See [LICENSE](./LICENSE).
