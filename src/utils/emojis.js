// Custom emojis are uploaded to the Discord application itself (bot-owned), so
// they render in every server without using the server's 50 emoji slots.
// Run `npm run emojis` once to upload them (see scripts/upload-emojis.js).
// Until then, or if the upload failed, unicode fallbacks are used.

const FALLBACKS = {
  play: "▶️",
  pause: "⏸️",
  stop: "⏹️",
  skip: "⏭️",
  previous: "⏮️",
  queue: "📋",
  volume: "🔊",
  nowplaying: "🎧",
  loop: "🔁",
  shuffle: "🔀",
  search: "🔍",
  success: "✅",
  error: "❌",
  warning: "⚠️",
  info: "ℹ️",
  loading: "⏳",
  clock: "⏱️",
  delete: "🗑️",
  clear: "🧹",
  leave: "👋",
  join: "➕",
  plus: "➕",
  bot: "🤖",
  youtube: "▶️",
  fire: "🔥",
  star: "⭐",
  heart: "❤️",
  settings: "⚙️",
};

let cache = new Map();
let images = new Map();

export async function initEmojis(client) {
  try {
    const emojis = await client.application.emojis.fetch();
    cache = new Map();
    images = new Map();
    for (const emoji of emojis.values()) {
      cache.set(emoji.name, emoji.toString());
      images.set(emoji.name, emoji.imageURL());
    }
    console.log(`[emojis] Loaded ${cache.size} application emojis.`);
  } catch (error) {
    console.warn(`[emojis] Application emojis unavailable: ${error?.message ?? error}`);
  }
  return cache.size;
}

export function e(key) {
  return cache.get(key) ?? FALLBACKS[key] ?? "";
}

/**
 * Discord does not render custom emojis inside embed author or footer text.
 * Use the emoji's image URL as an embed icon instead.
 */
export function eImage(key) {
  return images.get(key) ?? null;
}
