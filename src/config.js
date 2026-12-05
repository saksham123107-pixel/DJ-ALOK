import "dotenv/config";

const token = process.env.DISCORD_TOKEN?.trim();

if (!token) {
  console.error(
    "\n[config] DISCORD_TOKEN is missing.\n" +
      "         Copy .env.example to .env and paste your bot token.\n"
  );
  process.exit(1);
}

/**
 * The first segment of a Discord bot token is the base64 encoded client id.
 * This lets the bot work without CLIENT_ID being set explicitly.
 */
function clientIdFromToken(value) {
  try {
    const decoded = Buffer.from(value.split(".")[0], "base64").toString("utf8");
    return /^\d{17,20}$/.test(decoded) ? decoded : null;
  } catch {
    return null;
  }
}

const clientId = process.env.CLIENT_ID?.trim() || clientIdFromToken(token);

if (!clientId) {
  console.error(
    "\n[config] CLIENT_ID is missing and could not be derived from the token.\n" +
      "         Set CLIENT_ID in your .env file.\n"
  );
  process.exit(1);
}

function numberFromEnv(name, fallback, { min, max } = {}) {
  const parsed = Number(process.env[name]);
  let value = Number.isFinite(parsed) ? parsed : fallback;
  if (typeof min === "number") value = Math.max(min, value);
  if (typeof max === "number") value = Math.min(max, value);
  return value;
}

export const config = {
  token,
  clientId,
  guildId: process.env.GUILD_ID?.trim() || null,
  lavalink: {
    host: process.env.LAVALINK_HOST?.trim() || "127.0.0.1",
    port: numberFromEnv("LAVALINK_PORT", 2333, { min: 1, max: 65535 }),
    password: process.env.LAVALINK_PASSWORD || "youshallnotpass",
    secure: process.env.LAVALINK_SECURE === "true",
  },
  searchPlatform: process.env.DEFAULT_SEARCH_PLATFORM?.trim() || "ytsearch",
  // 100 is unity gain. Values above 100 amplify digitally and clip, which is
  // why "more volume" used to sound distorted (see README, Audio quality).
  defaultVolume: numberFromEnv("DEFAULT_VOLUME", 100, { min: 1, max: 100 }),
  maxVolume: numberFromEnv("MAX_VOLUME", 100, { min: 1, max: 100 }),
};
