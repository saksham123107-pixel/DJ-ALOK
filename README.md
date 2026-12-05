# DJ ALOK — Discord Music Bot (Node.js + Lavalink v4)

A complete, ready-to-run Discord music bot using **discord.js v14** and
**Lavalink 4.2.2** with the **YouTube plugin snapshot `e41dd95f`**. Slash
commands only, no prefix, no database required.

Everything is already wired up: the YouTube plugin, the Lavalink config, the bot
source, and launcher scripts. You only download the Lavalink jar itself (step 4).

## Requirements

- **Node.js 20+** (tested on 26)
- **Java 17+** (tested on 25) — only for Lavalink
- **~2 GB RAM** (Lavalink uses a 1–2 GB heap)
- A Discord application/bot token

## 1. Create the Discord bot

1. Open <https://discord.com/developers/applications> → **New Application**.
2. **Bot** tab → **Reset Token** → copy the token.
3. Under **Privileged Gateway Intents**, no extra intents are required.
4. Invite the bot with the `bot` and `applications.commands` scopes and at least
   these permissions:
   - View Channels
   - Send Messages
   - Embed Links
   - Connect
   - Speak
   - Use Application Commands

   Quick invite template (replace `YOUR_CLIENT_ID`):

   ```
   https://discord.com/oauth2/authorize?client_id=YOUR_CLIENT_ID&permissions=3148800&scope=bot%20applications.commands
   ```

## 2. Configure

Copy `.env.example` to `.env` and fill in:

```env
DISCORD_TOKEN=your_bot_token
CLIENT_ID=your_application_id
GUILD_ID=your_test_server_id   # optional, makes commands appear instantly
```

`CLIENT_ID` can be left empty — it is decoded from the token automatically.
`GUILD_ID` is optional; with it, slash commands register instantly in that
server. Without it, they register globally (up to 1 hour to propagate).

## 3. Install and register commands

```bash
npm install
npm run deploy
```

## 4. Start

Download Lavalink 4 into the `lavalink/` folder (the jar is not committed to Git
because it is ~96 MB):

```bash
# macOS / Linux
curl -L -o lavalink/Lavalink.jar https://github.com/lavalink-devs/Lavalink/releases/latest/download/Lavalink.jar
```

```powershell
# Windows PowerShell
Invoke-WebRequest -Uri "https://github.com/lavalink-devs/Lavalink/releases/latest/download/Lavalink.jar" -OutFile "lavalink\Lavalink.jar"
```

Then start Lavalink and the bot together:

- **Windows:** double-click `start-bot.bat`
- **macOS/Linux:** `chmod +x start-bot.sh && ./start-bot.sh`

Or run them in two terminals:

```bash
npm run lavalink   # terminal 1
npm start          # terminal 2
```

Lavalink listens on `127.0.0.1:2333`, so the bot and Lavalink must run on the same
machine with the default config. See **Remote Lavalink** below if they do not.

## Hosting on a VPS

A small Ubuntu/Debian VPS with **2 GB RAM** is enough. The bot only makes
outbound connections, so you do not need to open any inbound ports. Oracle
Cloud's Always Free ARM instance also works.

```bash
sudo apt update
sudo apt install -y openjdk-21-jre-headless git
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt install -y nodejs

git clone https://github.com/saksham123107-pixel/PRIME-MUSIC.git
cd PRIME-MUSIC
npm install
cp .env.example .env
nano .env                # set DISCORD_TOKEN, CLIENT_ID, GUILD_ID

curl -L -o lavalink/Lavalink.jar \
  https://github.com/lavalink-devs/Lavalink/releases/latest/download/Lavalink.jar
npm run deploy
```

Keep both processes alive with pm2:

```bash
sudo npm install -g pm2
pm2 start scripts/run-lavalink.js --name lavalink
pm2 start src/index.js --name music-bot
pm2 save
pm2 startup              # run the command it prints
```

Useful commands: `pm2 logs music-bot`, `pm2 restart music-bot`,
`pm2 status`.

A Windows PC works too: keep it awake, run `start-bot.bat`, and allow Java and
Node through the firewall. A VPS is more reliable because your PC can sleep or
lose connection.

## Commands

| Command | Description |
| --- | --- |
| `/play <query>` | Play a song, URL, or playlist |
| `/autoplay <enabled>` | Toggle related-track autoplay (on by default) |
| `/pause` | Pause playback |
| `/resume` | Resume playback |
| `/skip` | Skip the current track |
| `/stop` | Stop playback and clear the queue |
| `/queue` | Show the queue (first 10 tracks) |
| `/nowplaying` | Show the current track with a progress bar |
| `/volume <1-100>` | Set the volume (100 = unity gain) |
| `/loop <off/track/queue>` | Set repeat mode |
| `/shuffle` | Shuffle the queued tracks |
| `/seek <seconds>` | Jump inside the current track |
| `/remove <position>` | Remove one queued track |
| `/clear` | Remove every queued track |
| `/leave` | Disconnect and destroy the player |
| `/247 [action]` | Keep the bot in the voice channel 24/7 (enable, disable, status) |
| `/lyrics [query]` | Lyrics for the current track or a search term (LRCLIB) |
| `/invite` | Invite link to add the bot to another server |
| `/filter <preset>` | Apply a Yukihana-style EQ preset, or `off` to reset |
| `/history` | Show the tracks played recently in this server |
| `/previous` | Play the track before the current one |
| `/stats` | Servers, players, uptime, and Lavalink node health |
| `/ping` | Gateway, round-trip, and Lavalink latency |
| `/help` | List commands |

## Search

Plain text queries use YouTube's regular search (`DEFAULT_SEARCH_PLATFORM=ytsearch`
in `.env`). It matches the exact song, remix, or phonk edit the user typed more
reliably than YouTube Music, which can return an unrelated mix. URLs are always
loaded exactly as given. Set `DEFAULT_SEARCH_PLATFORM=ytmsearch` if you prefer the
YouTube Music catalog.

## How it works

```
discord-music-bot/
├─ src/
│  ├─ index.js              # entry point: installs missing deps, then loads bot.js
│  ├─ bot.js                # client, Lavalink manager, event wiring
│  ├─ config.js             # env parsing and validation
│  ├─ deploy-commands.js    # registers slash commands
│  ├─ commands/             # one file per slash command
│  └─ utils/                # formatting, embeds, player helpers
├─ lavalink/
│  ├─ Lavalink.jar          # download it, see step 4 (not in Git)
│  ├─ application.yml       # server, sources, filters, plugins
│  └─ plugins/
│     └─ youtube-plugin-e41dd95f8bd134b51e75080fb28cc805fecb431a.jar
├─ assets/emojis/           # icons uploaded as bot-owned application emojis
├─ scripts/
│  ├─ run-lavalink.js       # starts the jar with the right working dir
│  └─ upload-emojis.js      # uploads assets/emojis to the application
├─ start-bot.bat / .sh      # starts Lavalink + bot together
└─ .env.example
```

- The bot creates one Lavalink player per guild and forwards Discord voice
  gateway packets to Lavalink via `sendRawData`.
- Audio is streamed by Lavalink; the bot process stays lightweight.
- When the queue ends, autoplay (if enabled) queues related tracks. If it adds
  nothing, the player is destroyed after 60 seconds.

## Custom emojis

The bot ships with 28 grey icons in `assets/emojis/`. They are uploaded as
**application emojis** (owned by the bot), so they do not use any of the
server's 50 emoji slots and render in every server the bot is in.

Upload or update them after adding files:

```bash
npm run emojis
```

`src/utils/emojis.js` maps short names (`play`, `pause`, `queue`, `error`, ...)
to the uploaded emojis and falls back to normal unicode emojis if an upload is
missing, so commands never break.

Discord does **not** render custom emojis inside embed author or footer text.
Where an icon is wanted there, the bot uses the emoji's image URL as the embed
author/footer icon (`eImage()`), which always renders. Plain message replies use
the real `<:name:id>` emojis.

## Autoplay

Autoplay is **on by default**. About 20 seconds before a track ends, the bot
prefetches up to 3 related tracks from its YouTube Mix (`list=RD<videoId>`), so
the next song is already queued when the current one finishes: no search gap
between tracks. If the prefetch fails, the queue-end hook queues up to 10
related tracks as a fallback. For non-YouTube sources both paths fall back to a
YouTube Music search by artist and title. `/autoplay enabled:false` turns it off
for that server; `/stop` also stops autoplay for the current session. State
resets to on when the bot restarts (there is no database).

## Player panel (Components V2)

The player panel is the now-playing message: it appears automatically when
`/play` starts a track. It is built with Discord's Components V2 (container,
section, text display, separators, and action rows) and shows the artwork,
title, author, progress, volume, loop mode, autoplay state, queue length,
remaining time, and who requested the track.

The buttons control playback: previous, pause/resume, skip, stop, loop, shuffle,
volume down/up, and autoplay. The panel edits itself when the track changes,
about every 20 seconds while playing, when a button is pressed, and after
state-changing slash commands.

There is one panel per server. It is posted in the text channel where `/play`
was used and follows the command if you switch channels. `/leave` deletes it.
If the panel is deleted, the next track posts a fresh one. After a bot restart
the next track replaces the old panel with a fresh one at the bottom of the
channel instead of editing a buried message. The server name is shown at the
bottom of the panel so panels from different servers are easy to tell apart.

## Multi-server

The bot is public and can play in several servers at the same time. Every
server gets its own Lavalink player, queue, history, autoplay flag, panel, and
24/7 entry; nothing is shared between servers except the Lavalink node and the
global slash-command list.

- `/play` in a second server creates a second player and posts a panel in that
  server's channel. It never edits or clears the first server's panel.
- The `/play` confirmation names the voice channel and shows the queue position
  in that server.
- When the bot is added to a new server it sends a short welcome with the quick
  start and useful commands. Restarts do not resend it.
- Global commands work in every server; new or updated commands can take up to
  an hour to propagate.

The Lavalink node hosts all players in one session. Voice routing is per guild,
so each server has an independent voice connection and can be paused, skipped,
or filtered without affecting the others.

## 24/7 mode

`/247` keeps the bot in a voice channel indefinitely:

- It stays connected after the queue ends instead of leaving.
- If it is disconnected, kicked, or the voice gateway drops, it rejoins the
  same channel within a few seconds.
- If someone drags it to another channel, it follows and remembers the new one.
- Autoplay keeps the queue fed; if autoplay is off or finds nothing, the last
  track is replayed so the channel never goes silent.
- After a bot restart it rejoins and resumes the last track.
- `/247 disable` (or `/leave`) turns it off. `/stop` stops playback but keeps
  the bot in the channel.

State is stored in `data/stay.json` (git-ignored). This is not a database: one
small JSON object per guild, rewritten only when the channel or last track
changes.

## Audio quality

`lavalink/application.yml` uses `resamplingQuality: HIGH`, which resamples
44.1 kHz sources to 48 kHz more cleanly than the default `LOW` at a small CPU
cost. `opusEncodingQuality` is already at the maximum (10), and
`frameBufferDurationMs: 10000` keeps 10 seconds of decoded audio buffered per
player so a slow YouTube response does not stutter mid-song.

`scripts/run-lavalink.js` starts Java with a tuned JVM: a fixed 1–2 GB heap, G1
with Lavalink's recommended flags, and a pre-touched heap, so garbage collection
does not interrupt the audio stream. It also raises the Lavalink process to
above-normal priority so the audio thread wins against background work.

The voice channel bitrate is the other half of the quality. Discord allows
**96 kbps** on an unboosted server (the `MUSIC` channel is set to it); Level 1+ 
boosts raise the cap to 128, 256 and 384 kbps. Changing the bitrate takes effect
for members after they rejoin the channel.

Volume is capped at **100%**, which is unity gain: samples pass through
unchanged. Values above 100% amplify the signal digitally and clip, which is
what made louder volumes sound distorted. If you need more level, raise the
device volume or the channel bitrate.

## Remote Lavalink (optional)

If Lavalink runs on another machine:

1. In `lavalink/application.yml` change `address` to `0.0.0.0` and set a strong
   `password`.
2. Open the Lavalink port in your firewall (default `2333`) — ideally only to the
   bot host's IP.
3. In `.env` set `LAVALINK_HOST`, `LAVALINK_PORT`, `LAVALINK_PASSWORD`, and
   `LAVALINK_SECURE=true` if you put TLS in front of it.

Never expose Lavalink to the public internet with the default
`youshallnotpass` password.

## Troubleshooting

**Lavalink will not start**
- Run `java -version`; it must be 17 or newer.
- Check `lavalink/logs/latest.log` for the real error.

**Bot says Lavalink is not connected**
- Start Lavalink first (`npm run lavalink`) and wait for
  `Lavalink is ready to accept connections`.
- Verify host/port/password in `.env` match `application.yml`.

**No sound but the bot joins**
- Give the bot **Connect** and **Speak** in that voice channel.
- Check the channel's user limit / region.
- Run `/nowplaying`: if the position does not advance, Lavalink failed to load
  the stream. Check `lavalink/logs/spring.log` for the error (see the YouTube
  entries below).

**YouTube tracks fail with 403 / "Something went wrong"**
- YouTube changes its clients often. Update the plugin:
  1. Set the newest version in `lavalink/application.yml` under
     `lavalink.plugins[0].dependency`. Snapshot versions need
     `snapshot: true` under the same entry:
     `https://maven.lavalink.dev/snapshots/dev/lavalink/youtube/youtube-plugin/maven-metadata.xml`
  2. Delete `lavalink/plugins/youtube-plugin-*.jar`.
  3. Restart Lavalink; it re-downloads the plugin.

**YouTube fails with `ScriptExtractionException: Must find sig function` / `AllClientsFailedException`**
- YouTube rotated its player JavaScript. The plugin cannot decode stream URLs
  locally, so Lavalink is configured to use a remote cipher server
  (`plugins.youtube.remoteCipher` in `lavalink/application.yml`).
- The default is the public `https://cipher.kikkia.dev/`. It only receives
  YouTube player scripts, never your bot token or Discord data. To avoid the
  third party, self-host <https://github.com/kikkia/yt-cipher> and point
  `remoteCipher.url` at it.
- If the cipher server is down, set `remoteCipher.url` to `""` (or remove the
  block) and update the plugin; some tracks may fail until YouTube changes back.
- This is a YouTube-side block, not a Discord voice issue: the bot joins, shows
  "Now playing", and then the track ends immediately. Check
  `lavalink/logs/spring.log` for the exact error.

**Slash commands do not appear**
- Run `npm run deploy` again after adding/changing commands.
- Global commands can take up to an hour; set `GUILD_ID` for instant testing.
- Make sure the invite included the `applications.commands` scope.

**Java prints "restricted method" warnings on Java 24+**
- Harmless. Lavalink still runs normally.
