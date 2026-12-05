import { SlashCommandBuilder } from "discord.js";
import { setAutoplay } from "../utils/autoplay.js";
import { e } from "../utils/emojis.js";

export const data = new SlashCommandBuilder()
  .setName("autoplay")
  .setDescription("Toggle autoplay of related tracks when the queue ends")
  .addBooleanOption((option) =>
    option
      .setName("enabled")
      .setDescription("Turn autoplay on or off (on by default)")
      .setRequired(true)
  );

export async function execute(interaction) {
  const enabled = interaction.options.getBoolean("enabled", true);
  setAutoplay(interaction.guildId, enabled);

  return interaction.reply(
    `${enabled ? e("play") : e("pause")} Autoplay is now **${enabled ? "on" : "off"}**.`
  );
}
