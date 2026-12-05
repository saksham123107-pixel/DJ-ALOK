import { EmbedBuilder, MessageFlags, SlashCommandBuilder } from "discord.js";
import { e, eImage } from "../utils/emojis.js";
import { formatDuration } from "../utils/format.js";
import { getHistory } from "../utils/history.js";

export const data = new SlashCommandBuilder()
  .setName("history")
  .setDescription("Show the tracks played recently in this server");

export async function execute(interaction) {
  const entries = getHistory(interaction.guildId);

  if (entries.length === 0) {
    return interaction.reply({
      content: `${e("info")} Nothing has been played yet.`,
      flags: MessageFlags.Ephemeral,
    });
  }

  const recent = entries.slice(-10).reverse();
  const lines = recent.map(
    (track, index) =>
      `**${index + 1}.** [${track.title}](${track.uri}) — ${track.author ?? "Unknown"} \`${formatDuration(track.duration ?? 0)}\``
  );

  const embed = new EmbedBuilder()
    .setColor(0x5865f2)
    .setAuthor({ name: "Recent tracks", iconURL: eImage("clock") ?? undefined })
    .setDescription(lines.join("\n"))
    .setFooter({
      text: `${entries.length} track(s) remembered • resets on restart`,
      iconURL: eImage("info") ?? undefined,
    });

  return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
}
