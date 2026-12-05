import { SlashCommandBuilder } from "discord.js";
import { config } from "../config.js";
import { formatDuration, truncate } from "../utils/format.js";
import { e } from "../utils/emojis.js";
import { memberVoiceChannel, voiceMismatchError } from "../utils/music.js";
import { ensurePanel } from "../utils/panel.js";
import { isStay, setStayTextChannel } from "../utils/stay.js";

export const data = new SlashCommandBuilder()
  .setName("play")
  .setDescription("Play a track or playlist from a search term or URL")
  .addStringOption((option) =>
    option
      .setName("query")
      .setDescription("Song name or URL (YouTube, SoundCloud, direct link...)")
      .setRequired(true)
      .setMaxLength(500)
  );

export async function execute(interaction, client) {
  await interaction.deferReply();

  const voiceChannel = memberVoiceChannel(interaction);
  if (!voiceChannel) {
    return interaction.editReply(`${e("error")} You need to join a voice channel first.`);
  }

  const existing = client.lavalink.getPlayer(interaction.guildId);
  const mismatch = voiceMismatchError(existing, voiceChannel);
  if (mismatch) return interaction.editReply(`${e("error")} ${mismatch}`);

  const player =
    existing ??
    client.lavalink.createPlayer({
      guildId: interaction.guildId,
      voiceChannelId: voiceChannel.id,
      textChannelId: interaction.channelId,
      selfDeaf: true,
      volume: config.defaultVolume,
    });

  // Keep the panel in the text channel where /play was last used, even when a
  // player already exists from an earlier session.
  player.textChannelId = interaction.channelId;
  player.setData("stayStopped", false);
  if (isStay(interaction.guildId)) setStayTextChannel(interaction.guildId, interaction.channelId);

  if (!player.connected) await player.connect();

  const query = interaction.options.getString("query", true);
  const result = await player.search({ query }, interaction.user);

  if (result.loadType === "error") {
    return interaction.editReply(
      `${e("error")} ${result.exception?.message ?? "Lavalink could not load that track."}`
    );
  }

  if (result.loadType === "empty" || result.tracks.length === 0) {
    return interaction.editReply(`${e("error")} No results found for that query.`);
  }

  const wasIdle = !player.playing && !player.paused;
  const voice = `<#${voiceChannel.id}>`;

  if (result.loadType === "playlist") {
    await player.queue.add(result.tracks);
    const name = result.playlist?.name ?? "Playlist";
    const first = wasIdle ? 1 : player.queue.tracks.length - result.tracks.length + 1;
    await interaction.editReply(
      `${e("plus")} Added **${result.tracks.length}** tracks from **${truncate(name, 80)}** to the queue in ${voice}.` +
        (wasIdle ? " Starting now." : ` First track at **#${first}**.`)
    );
  } else {
    const track = result.tracks[0];
    await player.queue.add(track);
    const position = wasIdle ? 1 : player.queue.tracks.length;
    await interaction.editReply(
      `${e("plus")} Added **${truncate(track.info.title, 80)}** \`${formatDuration(track.info.duration)}\` to the queue in ${voice}.` +
        (wasIdle ? " Starting now." : ` Position **#${position}**.`)
    );
  }

  if (wasIdle) await player.play();
  await ensurePanel(
    client,
    player,
    player.queue.current ?? result.tracks[0],
    interaction.channelId
  ).catch(() => {});
}
