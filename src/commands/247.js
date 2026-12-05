import { MessageFlags, SlashCommandBuilder } from "discord.js";
import { config } from "../config.js";
import { e } from "../utils/emojis.js";
import { memberVoiceChannel, voiceMismatchError } from "../utils/music.js";
import { refreshPanel } from "../utils/panel.js";
import { disableStay, enableStay, getStay } from "../utils/stay.js";

export const data = new SlashCommandBuilder()
  .setName("247")
  .setDescription("Keep the bot in your voice channel 24/7")
  .addStringOption((option) =>
    option
      .setName("action")
      .setDescription("Enable, disable, or check 24/7 mode (default: enable)")
      .addChoices(
        { name: "Enable", value: "enable" },
        { name: "Disable", value: "disable" },
        { name: "Status", value: "status" }
      )
  );

export async function execute(interaction, client) {
  const action = interaction.options.getString("action") ?? "enable";
  const guildId = interaction.guildId;

  if (action === "status") {
    const entry = getStay(guildId);
    return interaction.reply({
      content: entry
        ? `${e("info")} 24/7 is **on** in <#${entry.voiceChannelId}>.` +
          (entry.textChannelId ? ` Panel: <#${entry.textChannelId}>.` : "")
        : `${e("info")} 24/7 is **off**. Use \`/247\` while in a voice channel to enable it.`,
      flags: MessageFlags.Ephemeral,
    });
  }

  if (action === "disable") {
    const removed = disableStay(guildId);
    return interaction.reply({
      content: removed
        ? `${e("success")} 24/7 disabled. I'll leave once the queue ends.`
        : `${e("info")} 24/7 was not enabled.`,
      flags: MessageFlags.Ephemeral,
    });
  }

  const voiceChannel = memberVoiceChannel(interaction);
  if (!voiceChannel) {
    return interaction.reply({
      content: `${e("error")} Join a voice channel first.`,
      flags: MessageFlags.Ephemeral,
    });
  }

  const existing = client.lavalink.getPlayer(guildId);
  const mismatch = voiceMismatchError(existing, voiceChannel);
  if (mismatch) {
    return interaction.reply({
      content: `${e("error")} ${mismatch}`,
      flags: MessageFlags.Ephemeral,
    });
  }

  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  try {
    const player =
      existing ??
      client.lavalink.createPlayer({
        guildId,
        voiceChannelId: voiceChannel.id,
        textChannelId: interaction.channelId,
        selfDeaf: true,
        volume: config.defaultVolume,
      });

    player.textChannelId = interaction.channelId;
    if (!player.connected) await player.connect();

    enableStay(guildId, voiceChannel.id, interaction.channelId);
    await refreshPanel(client, player).catch(() => {});

    return interaction.editReply(
      `${e("success")} 24/7 enabled in <#${voiceChannel.id}>. ` +
        "I'll stay connected, rejoin if disconnected, and resume after a restart."
    );
  } catch (error) {
    return interaction.editReply(
      `${e("error")} ${error?.message ?? "Could not enable 24/7 mode."}`
    );
  }
}
