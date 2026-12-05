import { MessageFlags, SlashCommandBuilder } from "discord.js";
import { e } from "../utils/emojis.js";
import { formatDuration } from "../utils/format.js";
import { getPlayer } from "../utils/music.js";

export const data = new SlashCommandBuilder()
  .setName("seek")
  .setDescription("Jump to a position in the current track")
  .addIntegerOption((option) =>
    option
      .setName("seconds")
      .setDescription("Position in seconds")
      .setRequired(true)
      .setMinValue(0)
  );

export async function execute(interaction, client) {
  const player = getPlayer(client, interaction.guildId);

  if (!player?.queue.current) {
    return interaction.reply({ content: `${e("error")} Nothing is playing.`, flags: MessageFlags.Ephemeral });
  }

  const track = player.queue.current;
  if (track.info.isStream) {
    return interaction.reply({ content: `${e("error")} Live streams cannot be seeked.`, flags: MessageFlags.Ephemeral });
  }

  const seconds = interaction.options.getInteger("seconds", true);
  if (seconds * 1000 > track.info.duration) {
    return interaction.reply({
      content: `${e("error")} That is past the end of the track (\`${formatDuration(track.info.duration)}\`).`,
      flags: MessageFlags.Ephemeral,
    });
  }

  await player.seek(seconds * 1000);
  return interaction.reply(`${e("clock")} Seeked to \`${formatDuration(seconds * 1000)}\`.`);
}
