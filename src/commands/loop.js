import { MessageFlags, SlashCommandBuilder } from "discord.js";
import { e } from "../utils/emojis.js";
import { getPlayer } from "../utils/music.js";

export const data = new SlashCommandBuilder()
  .setName("loop")
  .setDescription("Set the repeat mode")
  .addStringOption((option) =>
    option
      .setName("mode")
      .setDescription("What should repeat")
      .setRequired(true)
      .addChoices(
        { name: "Off", value: "off" },
        { name: "Current track", value: "track" },
        { name: "Whole queue", value: "queue" }
      )
  );

export async function execute(interaction, client) {
  const player = getPlayer(client, interaction.guildId);

  if (!player) {
    return interaction.reply({ content: `${e("error")} Nothing is playing.`, flags: MessageFlags.Ephemeral });
  }

  const mode = interaction.options.getString("mode", true);
  await player.setRepeatMode(mode);

  const label = mode === "track" ? "current track" : mode === "queue" ? "whole queue" : "off";
  return interaction.reply(`${e("loop")} Loop mode set to **${label}**.`);
}
