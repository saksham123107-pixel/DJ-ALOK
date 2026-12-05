import { MessageFlags, SlashCommandBuilder } from "discord.js";
import { e } from "../utils/emojis.js";
import { getPlayer } from "../utils/music.js";
import { refreshPanel } from "../utils/panel.js";

export const data = new SlashCommandBuilder()
  .setName("stop")
  .setDescription("Stop playback and clear the queue");

export async function execute(interaction, client) {
  const player = getPlayer(client, interaction.guildId);

  if (!player) {
    return interaction.reply({ content: `${e("error")} Nothing is playing.`, flags: MessageFlags.Ephemeral });
  }

  await player.setData("stayStopped", true);
  await player.stopPlaying(true);
  await refreshPanel(client, player, null).catch(() => {});
  return interaction.reply(`${e("stop")} Stopped playback and cleared the queue.`);
}
