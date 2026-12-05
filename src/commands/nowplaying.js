import { MessageFlags, SlashCommandBuilder } from "discord.js";
import { nowPlayingEmbed } from "../utils/embeds.js";
import { e } from "../utils/emojis.js";
import { getPlayer } from "../utils/music.js";

export const data = new SlashCommandBuilder()
  .setName("nowplaying")
  .setDescription("Show details about the current track");

export async function execute(interaction, client) {
  const player = getPlayer(client, interaction.guildId);

  if (!player?.queue.current) {
    return interaction.reply({ content: `${e("error")} Nothing is playing.`, flags: MessageFlags.Ephemeral });
  }

  return interaction.reply({ embeds: [nowPlayingEmbed(player, player.queue.current)] });
}
