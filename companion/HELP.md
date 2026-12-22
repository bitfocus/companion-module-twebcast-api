# Twebcast

Control a live Twebcast event from Bitfocus Companion and a Stream Deck using the Twebcast public REST API.

This module is built for **Companion 5.1+**. It polls the connected event and exposes navigation, event buttons, screen controls, variables, feedbacks, and presets from the event’s actual tracks and configured actions.

## Setup

1. In Twebcast, open the event dashboard → **Advanced settings** → **API Explorer**.
2. Copy the **Event ID** and the organisation **API key**.
3. In Companion, add a connection and choose **Twebcast**.
4. Select the environment:
   - **Live** — `https://live.twebcast.com`
   - **Custom URL** — for other or custom Twebcast servers (shown only when Custom is selected)
5. Paste the Event ID and API key.
6. Leave the poll interval at `1000` ms unless you need a slower or faster refresh (`500`–`10000` ms).
7. Drag presets from **Show control**, **Event buttons**, **Screen controls**, **Dynamic templates**, and **Maintenance** onto your Stream Deck, **or import a ready-made layout** from the [`templates/`](https://github.com/bitfocus/companion-module-twebcast-api/tree/main/templates) folder in the GitHub repository (see below).

The connection status becomes **OK** only after the first successful poll.

## Import a Stream Deck template

Use these when you want every button on the deck to follow whatever event is connected, with **no hardcoded track or slot UUIDs**.

The `templates/` folder is **not** included in the packaged module `.tgz`. Download the files from the GitHub repository: [https://github.com/bitfocus/companion-module-twebcast-api/tree/main/templates](https://github.com/bitfocus/companion-module-twebcast-api/tree/main/templates).

1. In Companion open **Import / Export → Import**.
2. Choose one of:
   - `twebcast-streamdeck-xl.companionconfig` — Stream Deck XL (4×8, 5 pages)
   - `twebcast-streamdeck-small.companionconfig` — 3×5 layout (6 pages)
3. Import the **twebcast** connection and the pages.
4. Open the connection and set **Event ID** and **API key** only.

After the first poll:

- Unused slots dim; the **current** participant/screen slot highlights **green**.
- **SCREEN MODE** is black with light-blue text when detached, and light-blue with black text when attached (`GET .../attached`, updated instantly from `attach-toggle`).
- Configured toggles (from `GET /action/get-all`) turn **green** when ON; unused action/toggle buttons stay blank and dimmed.
- Configured actions flash **green** for 1.5 seconds after HTTP 200 `{ success: true }`.

## API key

The API key covers the **whole organisation (group)**. The same key can be used for every event that belongs to that group.

The key is stored as a Companion secret (`secret-text`). It is kept separate from the exported connection config. Do not paste it into logs, screenshots, or shared configs.

## What this module controls

All requests use:

`{base}/api/public/event/{eventId}/...`

with `Authorization: Bearer <apiKey>`.

### Navigation (participant and screen tracks)

- Next slot
- Previous slot
- Go to slot (1-based)

Track dropdowns are filled from `GET /navigation/get-tracks`. The default track is the **main participant track** (`type === "participant"` and `isMain`). Both screen and participant tracks can have `isMain: true`; this module still prefers the main _participant_ track.

### Event buttons

- Run action 1–3
- Toggle button 1–3
- Toggle e-meeting

Which actions and toggles exist, and the live ON/OFF of each configured toggle, come only from `GET /action/get-all`. Buttons for indexes that are not in `eventAction` / `eventToggle` stay blank, dim, and do nothing.

### Screen controls (screen tracks only)

- Play/pause toggle
- Attach toggle (live attached/detached from `GET /navigation/track/:trackId/attached`; a missing screen client does not fail the poll)
- Move up (`PUT /navigation/track/:trackId/move-up`)
- Move down (`PUT /navigation/track/:trackId/move-down`)

These actions use a **screen-track** dropdown. They never target participant tracks.

Events with more than one screen track can step the **current screen track** (`< TRACK` / `TRACK >`). All indexed screen buttons (slots, play/pause, attach, move) then target that selected screen. With one screen track, the step buttons stay blank and dimmed.

### Dynamic main-track controls (for imported templates)

These resolve the **main participant** track (`type === "participant"` and `isMain`, else the first participant) and the **current screen** track (the selected screen, defaulting to `type === "screen"` and `isMain`, else the first screen). They never store UUIDs in the button config.

- Main participant: jump to slot #N, next/previous
- Main screen: jump to slot #N, next/previous, move up/down, play/pause, attach
- Current screen track: previous / next (non-wrapping)
- Event action #N, event toggle #N (toggle / set on / set off)
- Refresh event data

If the track or index does not exist, the action logs a warning and does nothing.

### Maintenance

- Reload participants
- Reload screens
- Reload all
- Refresh state now / Refresh event data

`reset-event` is **not** included. It shuts the event down.

## Feedbacks

- Track is on slot N
- Toggle 1–3 is on
- Action 1–3 is configured in the event
- E-meeting is running
- Last command succeeded
- Last command failed
- Main participant / screen slot #N is active (green)
- Main participant / screen slot #N exists
- Event action #N exists
- Event action #N succeeded (1.5s green flash)
- Event toggle #N exists / is on (green when ON)
- Main screen is attached (light-blue / black)
- Screen is attached (per screen-track dropdown)
- Previous / next screen track exists
- A screen track exists

## Variables

Use the connection shortname `twebcast`, for example `$(twebcast:main_slot)`.

| Variable                                        | Meaning                                                            |
| ----------------------------------------------- | ------------------------------------------------------------------ |
| `main_slot`                                     | Current slot on the main participant track (1-based)               |
| `main_slot_name`                                | Name of that slot                                                  |
| `main_slot_count`                               | Number of slots on the main participant track                      |
| `main_next_slot_name`                           | Name of the next slot                                              |
| `track_<id>_name`                               | Track name (`<id>` is the track UUID with hyphens replaced by `_`) |
| `track_<id>_slot`                               | Current slot on that track                                         |
| `track_<id>_slot_name`                          | Current slot name on that track                                    |
| `toggle1` `toggle2` `toggle3`                   | `true` / `false`                                                   |
| `event_id`                                      | Configured Event ID                                                |
| `main_participant_track_name`                   | Main participant track name                                        |
| `main_participant_current_slot` / `_slot_count` | Current slot and count                                             |
| `main_screen_track_name`                        | Main screen track name                                             |
| `main_screen_current_slot` / `_slot_count`      | Current slot and count                                             |
| `main_screen_attached`                          | `attached` / `detached` / `""`                                     |
| `selected_screen_track_index`                   | 1-based index of the current screen track, or `""`                 |
| `selected_screen_track_count`                   | Number of screen tracks                                            |
| `selected_screen_track_name`                    | Name of the current screen track                                   |
| `selected_screen_track_label`                   | `Track N` plus name, for the display button                        |
| `screen_track_prev_label`                       | `< TRACK` when a previous screen exists, else `""`                 |
| `screen_track_next_label`                       | `TRACK >` when a next screen exists, else `""`                     |
| `participant_slot_1_name` … `_26_name`          | Slot names on the main participant track (empty if unused)         |
| `screen_slot_1_name` … `_26_name`               | Slot names on the main screen track (empty if unused)              |
| `action_1_name` … `action_7_name`               | Event action labels (empty if that action is not in `get-all`)     |
| `toggle_1_name` / `toggle_1_state` … `_7_`      | `Toggle N` and `ON`/`OFF`/`""` (empty if not in `get-all`)         |
| `emeeting_running`                              | `true` / `false`                                                   |
| `last_result`                                   | `ok` or `failed`                                                   |
| `connection`                                    | Companion connection status                                        |

## Connection status

| Situation                                  | Status                                                           |
| ------------------------------------------ | ---------------------------------------------------------------- |
| First successful poll                      | OK                                                               |
| HTTP 403 (or 401)                          | Authentication failure                                           |
| HTTP 404 or 410                            | Bad config (unknown or closed event)                             |
| Network / timeout                          | Connection failure                                               |
| HTTP 200 with `{}` or `{ success: false }` | Command/poll treated as failure; connection is **not** marked OK |

Known server-side issue: events with fewer than 2 tracks can make `get-tracks` fail. That is tracked in twebcast/twebcast#6972.

## Presets

- **Show control:** Previous, Next, and a current-slot display (`$(twebcast:main_slot)/$(twebcast:main_slot_count)` plus the slot name).
- **Event buttons:** Action 1–3, Toggle 1–3 (with on/off feedback), E-meeting.
- **Screen controls:** Play/pause, attach (black/blue live feedback), move up, and move down (default screen track).
- **Dynamic templates:** Main-track next/prev, screen play/attach/move, indexed slot 1 (green when active), action 1 (green flash), toggle 1 (green when ON), refresh.
- **Maintenance:** Reload participants / screens / all.
