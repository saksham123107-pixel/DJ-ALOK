import { MessageFlags, SlashCommandBuilder } from "discord.js";
import { e } from "../utils/emojis.js";
import { getPlayer } from "../utils/music.js";
import { removePanel } from "../utils/panel.js";
import { disableStay } from "../utils/stay.js";

export const data = new SlashCommandBuilder()
  .setName("leave")
  .setDescription("Disconnect the bot and destroy the player");

export async function execute(interaction, client) {
  const player = getPlayer(client, interaction.guildId);

  if (!player) {
    return interaction.reply({ content: `${e("error")} I'm not connected to a voice channel.`, flags: MessageFlags.Ephemeral });
  }

  await removePanel(client, interaction.guildId).catch(() => {});
  disableStay(interaction.guildId);
  await player.destroy();
  return interaction.reply(`${e("leave")} Left the voice channel.`);
}
