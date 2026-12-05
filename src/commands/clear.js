import { MessageFlags, SlashCommandBuilder } from "discord.js";
import { e } from "../utils/emojis.js";
import { getPlayer } from "../utils/music.js";

export const data = new SlashCommandBuilder()
  .setName("clear")
  .setDescription("Remove every track from the queue");

export async function execute(interaction, client) {
  const player = getPlayer(client, interaction.guildId);

  if (!player?.queue.tracks.length) {
    return interaction.reply({ content: `${e("error")} The queue is already empty.`, flags: MessageFlags.Ephemeral });
  }

  const count = player.queue.tracks.length;
  await player.queue.splice(0, count);

  return interaction.reply(`${e("clear")} Cleared **${count}** track(s) from the queue.`);
}
