import { MessageFlags, SlashCommandBuilder } from "discord.js";
import { config } from "../config.js";
import { e } from "../utils/emojis.js";
import { getPlayer } from "../utils/music.js";

export const data = new SlashCommandBuilder()
  .setName("volume")
  .setDescription("Set the playback volume")
  .addIntegerOption((option) =>
    option
      .setName("level")
      .setDescription("Volume percentage")
      .setRequired(true)
      .setMinValue(1)
      .setMaxValue(config.maxVolume)
  );

export async function execute(interaction, client) {
  const player = getPlayer(client, interaction.guildId);

  if (!player) {
    return interaction.reply({ content: `${e("error")} Nothing is playing.`, flags: MessageFlags.Ephemeral });
  }

  const level = Math.min(interaction.options.getInteger("level", true), config.maxVolume);
  await player.setVolume(level);

  return interaction.reply(`${e("volume")} Volume set to **${player.volume}%**.`);
}
