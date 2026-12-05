import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from "discord.js";
import { config } from "../config.js";
import { isAutoplayEnabled, setAutoplay } from "./autoplay.js";
import { e } from "./emojis.js";
import { formatDuration, progressBar, truncate } from "./format.js";
import { getPlayer } from "./music.js";

// Components V2 messages replace embeds/content with a component tree, so every
// panel payload carries this flag. One panel per guild is edited in place.
const PANEL_FLAGS = MessageFlags.IsComponentsV2;
const PANEL_PREFIX = "panel:";
const panels = new Map();

function loopLabel(mode) {
  return mode === "track" ? "track" : mode === "queue" ? "queue" : "off";
}

function controlButton(id, label, emoji, style = ButtonStyle.Secondary, disabled = false) {
  const button = new ButtonBuilder()
    .setCustomId(`${PANEL_PREFIX}${id}`)
    .setLabel(label)
    .setStyle(style)
    .setDisabled(disabled);

  if (emoji) button.setEmoji(emoji);
  return button;
}

export function buildPlayerPanel(
  player,
  track = player?.queue?.current ?? null,
  guildName = null
) {
  const info = track?.info ?? null;
  const paused = Boolean(player?.paused);
  const mode = loopLabel(player?.repeatMode);
  const autoplay = player ? isAutoplayEnabled(player.guildId) : true;
  const queued = player?.queue?.tracks?.length ?? 0;
  const previous = player?.queue?.previous?.length ?? 0;
  const volume = player?.volume ?? config.defaultVolume;

  const container = new ContainerBuilder().setAccentColor(info ? 0x5865f2 : 0x2b2d31);

  if (info) {
    const duration = info.isStream ? 0 : Number(info.duration) || 0;
    const position = Number(player?.position) || 0;
    const nowPlayingText =
      `${e("nowplaying")} **Now playing**\n` +
      `### ${truncate(info.title, 70)}\n` +
      `**${truncate(info.author ?? "Unknown artist", 60)}**\n\n` +
      `${progressBar(position, duration)} ` +
      `\`${formatDuration(position)} / ${info.isStream ? "LIVE" : formatDuration(duration)}\``;

    // A section requires an accessory, so fall back to a plain text display when
    // the source has no artwork URL.
    if (info.artworkUrl) {
      container.addSectionComponents(
        new SectionBuilder()
          .addTextDisplayComponents(new TextDisplayBuilder().setContent(nowPlayingText))
          .setThumbnailAccessory(
            new ThumbnailBuilder()
              .setURL(info.artworkUrl)
              .setDescription(`Artwork for ${truncate(info.title, 60)}`)
          )
      );
    } else {
      container.addTextDisplayComponents(new TextDisplayBuilder().setContent(nowPlayingText));
    }

    container.addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small)
    );

    const remaining = player.queue.tracks.reduce(
      (sum, entry) => sum + (Number(entry?.info?.duration) || 0),
      0
    );
    const requester =
      track.requester?.username ?? track.requester?.globalName ?? track.requester?.displayName;

    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `${e("volume")} **${volume}%**  ${e("loop")} **Loop ${mode}**  ` +
          `${e("play")} **Autoplay ${autoplay ? "on" : "off"}**\n` +
          `${e("queue")} **${queued}** queued` +
          (remaining ? ` • ${e("clock")} **${formatDuration(remaining)}**` : "") +
          (requester ? ` • ${e("heart")} **${truncate(requester, 40)}**` : "")
      )
    );
  } else {
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `${e("nowplaying")} **Nothing is playing**\nUse \`/play\` to queue a track.`
      )
    );
  }

  if (guildName) {
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# ${truncate(guildName, 60)}`)
    );
  }

  const rowOne = new ActionRowBuilder().addComponents(
    controlButton("previous", "Prev", e("previous"), ButtonStyle.Secondary, !info || previous === 0),
    controlButton(
      "toggle",
      paused ? "Resume" : "Pause",
      paused ? e("play") : e("pause"),
      paused ? ButtonStyle.Success : ButtonStyle.Secondary,
      !info
    ),
    controlButton("skip", "Skip", e("skip"), ButtonStyle.Secondary, !info || queued === 0),
    controlButton("stop", "Stop", e("stop"), ButtonStyle.Danger, !info),
    controlButton("loop", `Loop ${mode}`, e("loop"), ButtonStyle.Secondary, !info)
  );

  const rowTwo = new ActionRowBuilder().addComponents(
    controlButton("shuffle", "Shuffle", e("shuffle"), ButtonStyle.Secondary, !info || queued === 0),
    controlButton("vol_down", "Vol -", e("volume"), ButtonStyle.Secondary, !info || volume <= 1),
    controlButton(
      "vol_up",
      "Vol +",
      e("volume"),
      ButtonStyle.Secondary,
      !info || volume >= config.maxVolume
    ),
    controlButton(
      "autoplay",
      "Autoplay",
      e("play"),
      autoplay ? ButtonStyle.Success : ButtonStyle.Secondary,
      !info
    )
  );

  container.addActionRowComponents(rowOne, rowTwo);
  return container;
}

export function playerPanelPayload(
  player,
  track = player?.queue?.current ?? null,
  guildName = null
) {
  return {
    components: [buildPlayerPanel(player, track, guildName)],
    flags: PANEL_FLAGS,
    allowedMentions: { parse: [] },
  };
}

export function getPanelRef(guildId) {
  return panels.get(guildId) ?? null;
}

export function rememberPanel(guildId, message) {
  panels.set(guildId, {
    guildId,
    channelId: message.channelId,
    messageId: message.id,
    message,
  });
}

async function fetchPanelMessage(client, ref) {
  if (ref.message) return ref.message;

  const channel =
    client.channels.cache.get(ref.channelId) ??
    (await client.channels.fetch(ref.channelId).catch(() => null));
  if (!channel?.isTextBased()) return null;

  return channel.messages.fetch(ref.messageId).catch(() => null);
}

async function editPanel(client, ref, payload) {
  const message = await fetchPanelMessage(client, ref);
  if (!message) {
    if (panels.get(ref.guildId) === ref) panels.delete(ref.guildId);
    return null;
  }

  try {
    const edited = await message.edit(payload);
    ref.message = edited;
    return edited;
  } catch (error) {
    if (error?.code === 10008 && panels.get(ref.guildId) === ref) panels.delete(ref.guildId);
    else if (error?.code !== 10008) {
      console.warn(`[panel] Could not update panel: ${error?.message ?? error}`);
    }
    return null;
  }
}

export async function refreshPanel(client, player, track = player?.queue?.current ?? null) {
  const ref = panels.get(player.guildId);
  if (!ref) return null;
  const guildName = client.guilds.cache.get(player.guildId)?.name ?? null;
  return editPanel(client, ref, playerPanelPayload(player, track, guildName));
}

// A panel left over from before a restart is not tracked anymore. Remove old
// panels in the channel before posting a fresh one so /play always shows the
// panel at the bottom instead of silently editing a buried message.
async function clearStalePanels(client, channel) {
  try {
    const messages = await channel.messages.fetch({ limit: 100 });
    const stale = messages
      .filter(
        (message) =>
          message.author.id === client.user.id &&
          message.flags.has(MessageFlags.IsComponentsV2)
      )
      .first(5);
    await Promise.all(stale.map((message) => message.delete().catch(() => {})));
  } catch {
    // Missing read/manage permissions should never block playback.
  }
}

// trackStart and /play can both call this for the same track. Collapse them so
// the channel never gets two panels.
const pendingPanels = new Map();

export function ensurePanel(
  client,
  player,
  track = player?.queue?.current ?? null,
  channelId = player?.textChannelId
) {
  const guildId = player?.guildId;
  if (!guildId) return Promise.resolve(null);
  if (pendingPanels.has(guildId)) return pendingPanels.get(guildId);

  let promise;
  promise = ensurePanelInner(client, player, track, channelId).finally(() => {
    if (pendingPanels.get(guildId) === promise) pendingPanels.delete(guildId);
  });
  pendingPanels.set(guildId, promise);
  return promise;
}

async function ensurePanelInner(client, player, track, channelId) {
  if (!track || !channelId) return null;

  const existing = panels.get(player.guildId);
  if (existing) {
    if (existing.channelId !== channelId) {
      await removePanel(client, player.guildId);
    } else {
      const edited = await refreshPanel(client, player, track);
      if (edited) return edited;
      if (panels.get(player.guildId)) return null;
    }
  }

  const channel =
    client.channels.cache.get(channelId) ??
    (await client.channels.fetch(channelId).catch(() => null));
  if (!channel?.isTextBased()) return null;

  await clearStalePanels(client, channel);

  try {
    const guildName = client.guilds.cache.get(player.guildId)?.name ?? null;
    const message = await channel.send(playerPanelPayload(player, track, guildName));
    rememberPanel(player.guildId, message);
    return message;
  } catch (error) {
    console.warn(`[panel] Could not post panel: ${error?.message ?? error}`);
    return null;
  }
}

export async function removePanel(client, guildId) {
  const ref = panels.get(guildId);
  if (!ref) return;

  panels.delete(guildId);
  const message = await fetchPanelMessage(client, ref);
  await message?.delete().catch(() => {});
}

async function runControl(action, player) {
  switch (action) {
    case "previous": {
      const previous = await player.queue.shiftPrevious();
      if (!previous) return { notice: `${e("error")} There is no previous track.` };
      await player.play({ clientTrack: previous });
      return null;
    }
    case "toggle":
      if (player.paused) await player.resume();
      else await player.pause();
      return null;
    case "skip":
      if (!player.queue.tracks.length) {
        return { notice: `${e("error")} There is nothing queued to skip to.` };
      }
      await player.skip();
      return null;
    case "stop":
      player.setData("stayStopped", true);
      await player.stopPlaying(true);
      return { idle: true };
    case "loop": {
      const modes = ["off", "track", "queue"];
      const next = modes[(modes.indexOf(player.repeatMode) + 1) % modes.length];
      await player.setRepeatMode(next);
      return null;
    }
    case "shuffle":
      if (!player.queue.tracks.length) {
        return { notice: `${e("error")} There is nothing queued to shuffle.` };
      }
      await player.queue.shuffle();
      return null;
    case "vol_down":
      await player.setVolume(Math.max(1, player.volume - 10));
      return null;
    case "vol_up":
      await player.setVolume(Math.min(config.maxVolume, player.volume + 10));
      return null;
    case "autoplay":
      setAutoplay(player.guildId, !isAutoplayEnabled(player.guildId));
      return null;
    default:
      return { notice: `${e("error")} Unknown panel control.` };
  }
}

export async function handlePanelButton(interaction, client) {
  const player = getPlayer(client, interaction.guildId);
  if (!player) {
    return interaction
      .reply({ content: `${e("error")} Nothing is playing.`, flags: MessageFlags.Ephemeral })
      .catch(() => {});
  }

  // After a restart the panel map is empty. Pressing a button adopts that
  // message again so future track changes keep it in sync.
  if (!getPanelRef(player.guildId)) rememberPanel(player.guildId, interaction.message);

  const action = interaction.customId.slice(PANEL_PREFIX.length);

  try {
    const result = await runControl(action, player);
    if (result?.notice) {
      return interaction
        .reply({ content: result.notice, flags: MessageFlags.Ephemeral })
        .catch(() => {});
    }

    const track = result?.idle ? null : player.queue.current;
    const guildName =
      interaction.guild?.name ?? client.guilds.cache.get(player.guildId)?.name ?? null;
    const payload = playerPanelPayload(player, track, guildName);
    await interaction.update(payload);

    const ref = getPanelRef(player.guildId);
    if (ref && ref.messageId !== interaction.message.id) {
      await editPanel(client, ref, payload);
    }
  } catch (error) {
    console.error("[panel]", error);
    const payload = {
      content: `${e("error")} ${error?.message ?? "Control failed."}`,
      flags: MessageFlags.Ephemeral,
    };
    if (!interaction.replied && !interaction.deferred) {
      await interaction.reply(payload).catch(() => {});
    } else {
      await interaction.followUp(payload).catch(() => {});
    }
  }
}
