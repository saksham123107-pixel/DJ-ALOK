import { MessageFlags, SlashCommandBuilder } from "discord.js";
import { e } from "../utils/emojis.js";
import { getPlayer } from "../utils/music.js";

export const data = new SlashCommandBuilder()
  .setName("pause")
  .setDescription("Pause the current track");

export async function execute(interaction, client) {
  const player = getPlayer(client, interaction.guildId);

  if (!player?.queue.current) {
    return interaction.reply({ content: `${e("error")} Nothing is playing.`, flags: MessageFlags.Ephemeral });
  }
  if (player.paused) {
    return interaction.reply({ content: `${e("pause")} Playback is already paused.`, flags: MessageFlags.Ephemeral });
  }

  await player.pause();
  return interaction.reply(`${e("pause")} Paused playback.`);
}
