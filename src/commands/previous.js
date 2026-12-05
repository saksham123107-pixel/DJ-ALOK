import { MessageFlags, SlashCommandBuilder } from "discord.js";
import { e } from "../utils/emojis.js";
import { getHistory } from "../utils/history.js";
import { getPlayer } from "../utils/music.js";

export const data = new SlashCommandBuilder()
  .setName("previous")
  .setDescription("Play the track before the current one");

export async function execute(interaction, client) {
  const player = getPlayer(client, interaction.guildId);

  if (!player) {
    return interaction.reply({
      content: `${e("error")} Nothing is playing.`,
      flags: MessageFlags.Ephemeral,
    });
  }

  const currentId = player.queue.current?.info?.identifier;
  const previous = [...getHistory(interaction.guildId)]
    .reverse()
    .find((track) => track.identifier !== currentId && track.uri);

  if (!previous) {
    return interaction.reply({
      content: `${e("info")} No previous track in this session yet.`,
      flags: MessageFlags.Ephemeral,
    });
  }

  try {
    const result = await player.search({ query: previous.uri }, interaction.user);
    const track = result.tracks?.[0];

    if (!track) {
      return interaction.reply({
        content: `${e("error")} That track is no longer available.`,
        flags: MessageFlags.Ephemeral,
      });
    }

    await player.play({ clientTrack: track });
    return interaction.reply(`${e("previous")} Playing **${track.info.title}**.`);
  } catch (error) {
    console.error(`[command:previous] ${error?.message ?? error}`);
    return interaction.reply({
      content: `${e("error")} Could not play the previous track.`,
      flags: MessageFlags.Ephemeral,
    });
  }
}
