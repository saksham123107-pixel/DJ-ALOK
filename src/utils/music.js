/** The voice channel the invoking member is currently in, or null. */
export function memberVoiceChannel(interaction) {
  return interaction.member?.voice?.channel ?? null;
}

/** The Lavalink player for this guild, or null. */
export function getPlayer(client, guildId) {
  return client.lavalink.getPlayer(guildId) ?? null;
}

/**
 * Check whether the bot is allowed to be used in this voice channel.
 * Returns an error string when the bot is already bound to another channel.
 */
export function voiceMismatchError(player, voiceChannel) {
  if (player?.voiceChannelId && player.voiceChannelId !== voiceChannel.id) {
    return `I'm already playing in <#${player.voiceChannelId}>. Join that channel or use \`/leave\` first.`;
  }
  return null;
}
