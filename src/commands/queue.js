import { EmbedBuilder, MessageFlags, SlashCommandBuilder } from "discord.js";
import { e, eImage } from "../utils/emojis.js";
import { formatDuration, truncate } from "../utils/format.js";
import { getPlayer } from "../utils/music.js";

const PAGE_SIZE = 10;

export const data = new SlashCommandBuilder()
  .setName("queue")
  .setDescription("Show the current queue");

export async function execute(interaction, client) {
  const player = getPlayer(client, interaction.guildId);

  if (!player?.queue.current && !player?.queue.tracks.length) {
    return interaction.reply({ content: `${e("error")} The queue is empty.`, flags: MessageFlags.Ephemeral });
  }

  const current = player.queue.current;
  const tracks = player.queue.tracks;
  const totalDuration = tracks.reduce((sum, track) => sum + (track.info.duration ?? 0), 0);

  const lines = tracks
    .slice(0, PAGE_SIZE)
    .map(
      (track, index) =>
        `**${index + 1}.** ${truncate(track.info.title, 60)} \`${formatDuration(track.info.duration)}\``
    );

  const embed = new EmbedBuilder()
    .setColor(0x5865f2)
    .setAuthor({ name: "Queue", iconURL: eImage("queue") ?? undefined })
    .setDescription(
      (current
        ? `▶️ **Now playing:** ${truncate(current.info.title, 70)} \`${formatDuration(current.info.duration)}\`\n\n`
        : "") + (lines.length ? lines.join("\n") : "*Nothing else queued.*")
    )
    .setFooter({
      text:
        `${tracks.length} track(s) queued • ${formatDuration(totalDuration)} remaining` +
        (tracks.length > PAGE_SIZE ? ` • showing first ${PAGE_SIZE}` : ""),
      iconURL: eImage("clock") ?? undefined,
    });

  return interaction.reply({ embeds: [embed] });
}
