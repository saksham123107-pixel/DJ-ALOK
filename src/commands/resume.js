import { MessageFlags, SlashCommandBuilder } from "discord.js";
import { e } from "../utils/emojis.js";
import { getPlayer } from "../utils/music.js";

export const data = new SlashCommandBuilder()
  .setName("resume")
  .setDescription("Resume playback");

export async function execute(interaction, client) {
  const player = getPlayer(client, interaction.guildId);

  if (!player?.queue.current) {
    return interaction.reply({ content: `${e("error")} Nothing is playing.`, flags: MessageFlags.Ephemeral });
  }
  if (!player.paused) {
    return interaction.reply({ content: `${e("play")} Playback is already running.`, flags: MessageFlags.Ephemeral });
  }

  await player.resume();
  return interaction.reply(`${e("play")} Resumed playback.`);
}
