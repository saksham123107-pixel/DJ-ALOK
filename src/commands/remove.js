import { MessageFlags, SlashCommandBuilder } from "discord.js";
import { e } from "../utils/emojis.js";
import { truncate } from "../utils/format.js";
import { getPlayer } from "../utils/music.js";

export const data = new SlashCommandBuilder()
  .setName("remove")
  .setDescription("Remove a track from the queue")
  .addIntegerOption((option) =>
    option
      .setName("position")
      .setDescription("Queue position (1 = next track)")
      .setRequired(true)
      .setMinValue(1)
  );

export async function execute(interaction, client) {
  const player = getPlayer(client, interaction.guildId);

  if (!player?.queue.tracks.length) {
    return interaction.reply({ content: `${e("error")} The queue is empty.`, flags: MessageFlags.Ephemeral });
  }

  const position = interaction.options.getInteger("position", true);
  if (position > player.queue.tracks.length) {
    return interaction.reply({
      content: `${e("error")} There are only **${player.queue.tracks.length}** track(s) in the queue.`,
      flags: MessageFlags.Ephemeral,
    });
  }

  const removed = await player.queue.splice(position - 1, 1);
  const track = Array.isArray(removed) ? removed[0] : removed;

  return interaction.reply(`${e("delete")} Removed **${truncate(track?.info?.title ?? "track", 80)}** from the queue.`);
}
