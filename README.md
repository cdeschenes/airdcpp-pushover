# airdcpp-pushover

An [AirDC++ Web Client](https://airdcpp-web.github.io/) extension that sends [Pushover](https://pushover.net/) notifications when interesting things happen — private messages, mentions in main chat, finished/failed downloads, hub disconnects, and system errors.

The point: stop having to keep a browser tab open just to know when someone PMs you, and let your phone tell you when a long download finishes.

## Features

- **Private messages** — every PM, or only when no web UI session is connected
- **Hub (main) chat** — mentions of your nick only, all messages, or idle-only modes
- **Bundle status** — notify on finished and/or failed downloads
- **Hub state** — disconnect / reconnect notifications
- **System events** — warnings + errors from the AirDC++ event log

Built-in:

- **Active-session suppression** — skip notifications while you're already looking at the web UI
- **Coalescing** — multi-line bursts from the same source collapse into one notification
- **Quiet hours** — downgrade to silent priority during configured times (high-priority alerts still ring through)
- **Per-category Pushover priorities** — bundle finished is silent, mentions are normal, errors and disconnects are high
- **Token-bucket rate limiting** — a runaway loop can't blow your Pushover monthly quota
- **Self-message suppression** — your own messages don't notify you

## Requirements

- AirDC++ Web Client 2.12+ (uses `apiVersion: 1`, minimum API feature level 4)
- Node.js 18+ (only at build time; the running extension uses whichever Node ships with your AirDC++ host)
- A free Pushover account, an [application token](https://pushover.net/apps/build), and your user/group key

## Installation

This extension is not yet on npm, so install it from source.

### 1. Build

```bash
git clone https://github.com/<your-username>/airdcpp-pushover.git
cd airdcpp-pushover
npm install
npm run build
```

This produces `dist/main.cjs` (a self-contained bundle with the `airdcpp-*` packages externalized).

### 2. Stage into your AirDC++ extensions directory

AirDC++ scans `<settings>/extensions/<package-name>/` on startup. The contents must live inside a `package/` subdirectory — this matches the npm tarball layout that AirDC++'s built-in installer uses.

```bash
# adjust EXT_DIR to wherever your AirDC++ keeps its settings
EXT_DIR=/path/to/airdcpp/extensions/airdcpp-pushover

mkdir -p "$EXT_DIR/package"
cp package.json "$EXT_DIR/package/"
cp -r dist "$EXT_DIR/package/"

# install runtime deps (airdcpp-apisocket, airdcpp-extension, airdcpp-extension-settings)
(cd "$EXT_DIR/package" && npm install --omit=dev)
```

### 3. Fix permissions (Docker users)

If AirDC++ runs in a container under a different UID, the simplest reliable approach is to put the extension dir in the container's group and make it group-writable:

```bash
chgrp -R <container-gid> "$EXT_DIR"
chmod -R g+rwX "$EXT_DIR"
```

For the [gangefors/airdcpp-webclient](https://hub.docker.com/r/gangefors/airdcpp-webclient) image with the typical compose setup, that's `chgrp -R 990` if your host user is also in group 990.

### 4. Restart AirDC++

```bash
# Docker compose:
docker compose restart airdcpp

# Or kill and relaunch airdcppd
```

You should see `1 extensions were loaded` (or `2`, `3`...) in the system log, and a fresh `<EXT_DIR>/logs/output.log` with `airdcpp-pushover settings loaded` at the bottom.

### 5. Configure

Open the AirDC++ web UI, go to **Settings → Extensions → airdcpp-pushover**, and fill in:

| Setting | Required | Default |
|---|---|---|
| Pushover application token | yes | — |
| Pushover user/group key | yes | — |
| Private messages | | Notify on every PM |
| Main (hub) chat | | Mentions of my nick only |
| Bundle (download) notifications | | Finished + failed |
| System events | | Warnings + errors |
| Notify on hub disconnect/reconnect | | On |
| Quiet hours start / end (HH:MM) | | disabled |
| Coalesce window (seconds) | | 30 |
| Web UI base URL (deep links) | | — |
| Send a test notification on next save | | off |

Toggle **Send a test notification** and click Save — your phone should buzz within a few seconds. The toggle auto-resets so you can use it like a button.

## How it works

The extension subscribes to five Web API listeners, all non-blocking (it never delays message delivery):

| Listener | Purpose |
|---|---|
| `private_chat/private_chat_message` | Incoming PMs |
| `hubs/hub_message` | Main chat across all hubs |
| `queue/queue_bundle_status` | Download status transitions |
| `hubs/hub_updated` | Connection state changes |
| `events/event_message` | System log entries (errors, warnings, info) |

Each handler consults its mode setting, optionally checks for an active web session, applies quiet-hours, and either sends immediately or buffers into the per-source coalescer.

Pushover delivery uses Node's built-in `https` module (no extra dependencies). Failures are logged to the AirDC++ Events panel and dropped — no retry queue, because a backlog of stale notifications is worse than missed ones.

## Troubleshooting

- **`Failed to load the extension: ... package/package.json`** — the contents must live inside a `package/` subdirectory, not the extension-dir root.
- **`Failed to load the extension: ... key 'author' not found`** — `package.json` must contain an `author` field.
- **`Pushover token/user not configured`** in the extension log — fill in both fields in the Settings panel.
- **`Pushover HTTP 400` with `application token is invalid`** — double-check your application token (the long one from the app page, not your user key).
- **No notifications fire** — open the web UI Events panel for any errors, then check `<EXT_DIR>/logs/error.log`. If it's empty, verify your container has outbound HTTPS to `api.pushover.net`.

## Development

```bash
npm install
npm run build       # production build → dist/main.cjs
npx tsc --noEmit    # typecheck without emitting
```

The Vite config externalizes the AirDC++ npm packages (`airdcpp-apisocket`, `airdcpp-extension`, `airdcpp-extension-settings`) so the bundle stays small (~10 KB) and the host's installed versions are used.

## Credits

Structurally modeled on [maksis/airdcpp-message-emailer](https://github.com/maksis/airdcpp-message-emailer) (by the lead AirDC++ author) — same lifecycle pattern, same per-session caching idea, with the SMTP transport replaced by Pushover and the message-collector simplified for per-event delivery.

Listener and hook names verified against the [AirDC++ Web API specification](https://github.com/airdcpp-web/airdcpp-apidocs).

## License

MIT — see [LICENSE](LICENSE).
