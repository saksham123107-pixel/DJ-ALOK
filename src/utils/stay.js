// 24/7 mode: the bot stays connected to one voice channel per guild, rejoins
// after a disconnect, and resumes the last track after a restart.
//
// State is a tiny JSON file instead of a database so it survives pm2 restarts
// without adding a dependency. Writes only happen when something changes.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, "..", "..", "data");
const STATE_FILE = join(DATA_DIR, "stay.json");

const stay = new Map();

function load() {
  try {
    if (!existsSync(STATE_FILE)) return;
    const raw = JSON.parse(readFileSync(STATE_FILE, "utf8"));
    for (const [guildId, entry] of Object.entries(raw)) {
      if (!entry?.voiceChannelId) continue;
      stay.set(guildId, {
        voiceChannelId: entry.voiceChannelId,
        textChannelId: entry.textChannelId ?? null,
        lastQuery: entry.lastQuery ?? null,
      });
    }
  } catch (error) {
    console.warn(`[247] Could not read state: ${error?.message ?? error}`);
  }
}

function save() {
  try {
    mkdirSync(DATA_DIR, { recursive: true });
    writeFileSync(STATE_FILE, JSON.stringify(Object.fromEntries(stay), null, 2));
  } catch (error) {
    console.warn(`[247] Could not save state: ${error?.message ?? error}`);
  }
}

load();

export function isStay(guildId) {
  return stay.has(guildId);
}

export function getStay(guildId) {
  return stay.get(guildId) ?? null;
}

export function allStay() {
  return [...stay.entries()];
}

export function enableStay(guildId, voiceChannelId, textChannelId) {
  const current = stay.get(guildId);
  const entry = {
    voiceChannelId,
    textChannelId: textChannelId ?? current?.textChannelId ?? null,
    lastQuery: current?.lastQuery ?? null,
  };
  stay.set(guildId, entry);
  save();
  return entry;
}

export function disableStay(guildId) {
  const removed = stay.delete(guildId);
  if (removed) save();
  return removed;
}

export function setStayTextChannel(guildId, textChannelId) {
  const entry = stay.get(guildId);
  if (!entry || !textChannelId || entry.textChannelId === textChannelId) return;
  entry.textChannelId = textChannelId;
  save();
}

export function setStayVoiceChannel(guildId, voiceChannelId) {
  const entry = stay.get(guildId);
  if (!entry || !voiceChannelId || entry.voiceChannelId === voiceChannelId) return;
  entry.voiceChannelId = voiceChannelId;
  save();
}

/** Remember what to replay after a restart, without storing the whole queue. */
export function rememberStayTrack(guildId, track) {
  const entry = stay.get(guildId);
  if (!entry) return;

  const info = track?.info;
  const query =
    info?.uri ??
    (info?.title ? `${info.author ?? ""} ${info.title}`.trim() : null);
  if (!query || query === entry.lastQuery) return;

  entry.lastQuery = query;
  save();
}
