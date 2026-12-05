import { EmbedBuilder, MessageFlags, SlashCommandBuilder } from "discord.js";
import { e } from "../utils/emojis.js";
import { truncate } from "../utils/format.js";
import { getPlayer } from "../utils/music.js";

const SEARCH_URL = "https://lrclib.net/api/search";
const MAX_LENGTH = 3900;

/** Strip "(Official Video)", "[HD]", "feat. ..." noise so LRCLIB can match. */
function cleanTitle(value) {
  return String(value ?? "")
    .replace(/\((?:[^)]*)\)|\[[^\]]*\]/g, " ")
    .replace(
      /\b(official|video|audio|lyrics?|hd|hq|4k|8k|remaster(?:ed)?|visuali[sz]er|music video|explicit)\b/gi,
      " "
    )
    .replace(/\s+/g, " ")
    .trim();
}

function stripTimestamps(value) {
  return String(value ?? "").replace(/^\[\d{1,2}:\d{2}(?:\.\d{1,3})?\]\s*/gm, "");
}

function pickResult(results, title, artist) {
  const wantedTitle = title.toLowerCase();
  const wantedArtist = artist.toLowerCase();

  return (
    results.find(
      (entry) =>
        entry.trackName?.toLowerCase() === wantedTitle &&
        (!wantedArtist || entry.artistName?.toLowerCase().includes(wantedArtist))
    ) ??
    results.find((entry) => entry.trackName?.toLowerCase() === wantedTitle) ??
    results[0]
  );
}

export const data = new SlashCommandBuilder()
  .setName("lyrics")
  .setDescription("Show lyrics for the current track or a search term")
  .addStringOption((option) =>
    option
      .setName("query")
      .setDescription("Song name (defaults to the current track)")
      .setMaxLength(200)
  );

export async function execute(interaction, client) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const query = interaction.options.getString("query")?.trim();
  const player = getPlayer(client, interaction.guildId);
  const track = player?.queue?.current;

  const title = query ?? cleanTitle(track?.info?.title);
  const artist = query ? "" : String(track?.info?.author ?? "").replace(/\s*-\s*Topic$/i, "");

  if (!title) {
    return interaction.editReply(
      `${e("error")} Nothing is playing. Pass a song name: \`/lyrics query:...\``
    );
  }

  const search = [artist, title].filter(Boolean).join(" ");

  let results;
  try {
    const response = await fetch(`${SEARCH_URL}?q=${encodeURIComponent(search)}`, {
      headers: {
        Accept: "application/json",
        "User-Agent": "PRIME-MUSIC/1.0 (https://github.com/saksham123107-pixel/PRIME-MUSIC)",
      },
      signal: AbortSignal.timeout(8_000),
    });

    if (!response.ok) throw new Error(`LRCLIB responded ${response.status}`);
    results = await response.json();
  } catch (error) {
    return interaction.editReply(
      `${e("error")} Lyrics service unavailable: ${error?.message ?? error}`
    );
  }

  const entry = Array.isArray(results) && results.length ? pickResult(results, title, artist) : null;
  if (!entry) {
    return interaction.editReply(`${e("error")} No lyrics found for **${truncate(title, 80)}**.`);
  }

  const name = `${entry.trackName ?? title} — ${entry.artistName ?? "Unknown artist"}`;

  if (entry.instrumental) {
    return interaction.editReply(`${e("info")} **${truncate(name, 90)}** is instrumental.`);
  }

  const raw = entry.plainLyrics || stripTimestamps(entry.syncedLyrics);
  if (!raw) {
    return interaction.editReply(`${e("error")} No lyrics text available for **${truncate(name, 90)}**.`);
  }

  const description = raw.length > MAX_LENGTH ? `${raw.slice(0, MAX_LENGTH)}…` : raw;

  const embed = new EmbedBuilder()
    .setColor(0x5865f2)
    .setTitle(truncate(name, 100))
    .setURL(`https://lrclib.net/search?q=${encodeURIComponent(`${entry.artistName} ${entry.trackName}`)}`)
    .setDescription(description)
    .setFooter({ text: "Lyrics from LRCLIB" });

  return interaction.editReply({ embeds: [embed] });
}
