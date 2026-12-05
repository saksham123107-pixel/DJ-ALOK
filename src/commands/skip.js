import { MessageFlags, SlashCommandBuilder } from "discord.js";
import { e } from "../utils/emojis.js";
import { truncate } from "../utils/format.js";
import { getPlayer } from "../utils/music.js";

export const data = new SlashCommandBuilder()
  .setName("skip")
  .setDescription("Skip the current track");

export async function execute(interaction, client) {
  const player = getPlayer(client, interaction.guildId);

  if (!player?.queue.current) {
    return interaction.reply({ content: `${e("error")} Nothing is playing.`, flags: MessageFlags.Ephemeral });
  }

  const skipped = player.queue.current;
  const next = player.queue.tracks[0] ?? null;
  await player.skip();

  return interaction.reply(
    `${e("skip")} Skipped **${truncate(skipped.info.title, 80)}**` +
      (next ? ` — now playing **${truncate(next.info.title, 80)}**.` : ".")
  );
}
