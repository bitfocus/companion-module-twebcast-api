# Twebcast

Control a live Twebcast event from Bitfocus Companion and a Stream Deck using the Twebcast public REST API.

This module is built for **Companion 5.1+**. It polls the connected event and exposes navigation, event buttons, screen controls, variables, feedbacks, and presets from the event’s actual tracks and configured actions.

## Setup

1. In Twebcast, open the event dashboard → **Advanced settings** → **API Explorer**.
2. Copy the **Event ID** and the organisation **API key**.
3. In Companion, add a connection and choose **Twebcast**.
4. Select the environment:
   - **Live** — `https://live.twebcast.com`
   - **Stage** — `https://stage.twebcast.com`
   - **Custom URL** — shown only when Custom is selected
5. Paste the Event ID and API key.
6. Leave the poll interval at `1000` ms unless you need a slower or faster refresh (`500`–`10000` ms).
7. Drag presets from **Show control**, **Event buttons**, **Screen controls**, and **Maintenance** onto your Stream Deck.

The connection status becomes **OK** only after the first successful poll.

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

Configured actions/toggles come from `GET /action/get-all`.

### Screen controls (screen tracks only)

- Play/pause toggle
- Attach toggle
- Move up (`PUT /navigation/track/:trackId/move-up`)
- Move down (`PUT /navigation/track/:trackId/move-down`)

These actions use a **screen-track** dropdown. They never target participant tracks.

### Maintenance

- Reload participants
- Reload screens
- Reload all
- Refresh state now

`reset-event` is **not** included. It shuts the event down.

## Feedbacks

- Track is on slot N
- Toggle 1–3 is on
- Action 1–3 is configured in the event
- E-meeting is running
- Last command succeeded
- Last command failed

## Variables

Use the connection shortname `twebcast`, for example `$(twebcast:main_slot)`.

| Variable                      | Meaning                                                            |
| ----------------------------- | ------------------------------------------------------------------ |
| `main_slot`                   | Current slot on the main participant track (1-based)               |
| `main_slot_name`              | Name of that slot                                                  |
| `main_slot_count`             | Number of slots on the main participant track                      |
| `main_next_slot_name`         | Name of the next slot                                              |
| `track_<id>_name`             | Track name (`<id>` is the track UUID with hyphens replaced by `_`) |
| `track_<id>_slot`             | Current slot on that track                                         |
| `track_<id>_slot_name`        | Current slot name on that track                                    |
| `toggle1` `toggle2` `toggle3` | `true` / `false`                                                   |
| `emeeting_running`            | `true` / `false`                                                   |
| `last_result`                 | `ok` or `failed`                                                   |
| `connection`                  | Companion connection status                                        |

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
- **Screen controls:** Play/pause, attach, move up, and move down (default screen track).
- **Maintenance:** Reload participants / screens / all.
