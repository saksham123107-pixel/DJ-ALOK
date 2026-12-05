import { MessageFlags, SlashCommandBuilder } from "discord.js";
import { e } from "../utils/emojis.js";
import { getPlayer } from "../utils/music.js";

export const data = new SlashCommandBuilder()
  .setName("shuffle")
  .setDescription("Shuffle the queued tracks");

export async function execute(interaction, client) {
  const player = getPlayer(client, interaction.guildId);

  if (!player?.queue.tracks.length) {
    return interaction.reply({ content: `${e("error")} There is nothing queued to shuffle.`, flags: MessageFlags.Ephemeral });
  }

  const count = await player.queue.shuffle();
  return interaction.reply(`${e("shuffle")} Shuffled **${count}** queued track(s).`);
}
