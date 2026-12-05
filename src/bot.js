import "dotenv/config";
import { readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import {
  Client,
  Collection,
  EmbedBuilder,
  GatewayIntentBits,
  MessageFlags,
  PermissionFlagsBits,
} from "discord.js";
import { LavalinkManager } from "lavalink-client";
import { config } from "./config.js";
import { nowPlayingEmbed } from "./utils/embeds.js";
import { e, initEmojis } from "./utils/emojis.js";
import { isAutoplayEnabled, queueRelatedTracks } from "./utils/autoplay.js";
import { rememberTrack } from "./utils/history.js";
import { ensurePanel, getPanelRef, handlePanelButton, refreshPanel } from "./utils/panel.js";
import {
  allStay,
  getStay,
  isStay,
  rememberStayTrack,
  setStayVoiceChannel,
} from "./utils/stay.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates],
});

client.commands = new Collection();

const commandFiles = readdirSync(join(__dirname, "commands")).filter((file) => file.endsWith(".js"));

for (const file of commandFiles) {
  const command = await import(pathToFileURL(join(__dirname, "commands", file)).href);
  if (!command.data || typeof command.execute !== "function") {
    console.warn(`[commands] Skipping ${file}: it must export "data" and "execute".`);
    continue;
  }
  client.commands.set(command.data.name, command);
}

client.lavalink = new LavalinkManager({
  nodes: [
    {
      id: "main",
      host: config.lavalink.host,
      port: config.lavalink.port,
      authorization: config.lavalink.password,
      secure: config.lavalink.secure,
    },
  ],
  sendToShard: (guildId, payload) => client.guilds.cache.get(guildId)?.shard?.send(payload),
  client: { id: config.clientId, username: "DJ ALOK" },
  autoSkip: true,
  playerOptions: {
    defaultSearchPlatform: config.searchPlatform,
    volumeDecrementer: 1,
    onDisconnect: { autoReconnect: true, destroyPlayer: false },
    onEmptyQueue: {
      autoPlayFunction: async (player, lastTrack) => {
        if (!lastTrack || !isAutoplayEnabled(player.guildId)) return;

        try {
          const queued = await queueRelatedTracks(
            player,
            lastTrack,
            lastTrack.requester ?? client.user,
            10
          );
          if (queued) {
            console.log(`[autoplay] Queued ${queued} related track(s) in ${player.guildId}.`);
            refreshPanel(client, player).catch(() => {});
          }
        } catch (error) {
          console.error(`[autoplay] ${error?.message ?? error}`);
        }
      },
    },
  },
});

client.lavalink.nodeManager.on("connect", (node) => {
  console.log(`[Lavalink] Connected to node "${node.id}".`);
  resumeStay(client);
});

client.lavalink.nodeManager.on("error", (node, error) => {
  console.error(`[Lavalink] Node "${node.id}" error: ${error?.message ?? error}`);
});

client.lavalink.nodeManager.on("disconnect", (node, reason) => {
  console.warn(`[Lavalink] Node "${node.id}" disconnected${reason?.reason ? `: ${reason.reason}` : ""}.`);
});

// One reconnect at a time per guild; the watchdog and voiceStateUpdate can both
// fire when a connection drops.
const stayConnecting = new Set();

async function connectStay(client, guildId) {
  const entry = getStay(guildId);
  if (!entry || stayConnecting.has(guildId)) return null;

  stayConnecting.add(guildId);
  try {
    let player = client.lavalink.getPlayer(guildId);
    if (!player) {
      player = client.lavalink.createPlayer({
        guildId,
        voiceChannelId: entry.voiceChannelId,
        textChannelId: entry.textChannelId ?? undefined,
        selfDeaf: true,
        volume: config.defaultVolume,
      });
    }

    player.textChannelId = entry.textChannelId ?? player.textChannelId;
    if (!player.connected) await player.connect();
    return player;
  } catch (error) {
    console.warn(`[247] Reconnect failed in ${guildId}: ${error?.message ?? error}`);
    return null;
  } finally {
    stayConnecting.delete(guildId);
  }
}

// Autoplay normally keeps the queue fed. When it finds nothing (or is turned
// off), 24/7 replays the last track instead of going silent.
async function replayStay(client, player) {
  if (player.queue.current || player.queue.tracks.length) return;
  if (player.getData("stayStopped")) return;

  const entry = getStay(player.guildId);
  if (!entry?.lastQuery) return;

  const result = await player.search({ query: entry.lastQuery }, client.user);
  const track = result.tracks?.[0];
  if (!track) return;

  await player.queue.add(track);
  await player.play();
}

async function resumeStay(client) {
  for (const [guildId] of allStay()) {
    try {
      const player = await connectStay(client, guildId);
      if (!player || player.playing || player.paused) continue;
      await replayStay(client, player);
      console.log(`[247] Resumed in ${guildId}.`);
    } catch (error) {
      console.warn(`[247] Resume failed in ${guildId}: ${error?.message ?? error}`);
    }
  }
}

client.lavalink.on("trackStart", (player, track) => {
  if (!track) return;

  rememberStayTrack(player.guildId, track);
  rememberTrack(player.guildId, track);

  ensurePanel(client, player, track)
    .then((message) => {
      if (message) return;

      // Fallback so a CV2 problem never hides what is playing.
      const channel = player.textChannelId ? client.channels.cache.get(player.textChannelId) : null;
      if (!channel?.isTextBased()) return;
      channel.send({ embeds: [nowPlayingEmbed(player, track)] }).catch(() => {});
    })
    .catch(() => {});
});

client.lavalink.on("queueEnd", (player) => {
  refreshPanel(client, player, null).catch(() => {});

  if (isStay(player.guildId)) {
    replayStay(client, player).catch((error) =>
      console.warn(`[247] Replay failed in ${player.guildId}: ${error?.message ?? error}`)
    );
    return;
  }

  const channel = player.textChannelId ? client.channels.cache.get(player.textChannelId) : null;
  if (!channel?.isTextBased()) return;
  channel.send(`${e("success")} Queue finished. Add more tracks with \`/play\`.`).catch(() => {});

  // The library no longer destroys idle players globally, because that would
  // also kick a 24/7 session. Only non-24/7 players leave after a minute.
  setTimeout(() => {
    const idle = client.lavalink.getPlayer(player.guildId);
    if (!idle || isStay(player.guildId)) return;
    if (idle.queue.current || idle.playing) return;
    idle.destroy().catch(() => {});
  }, 60_000).unref();
});

// Prefetch autoplay tracks ~20s before the current one ends. The queue-end hook
// above is the fallback, but it can only search after the last frame has
// played, which leaves an audible gap. Prefetching keeps transitions gapless.
const PREFETCH_AHEAD_MS = 20_000;
const PREFETCH_RETRY_MS = 30_000;
const prefetchAttempts = new Map();

const prefetchTimer = setInterval(() => {
  for (const player of client.lavalink.players.values()) {
    const track = player.queue.current;
    if (!track?.info || track.info.isStream) continue;
    if (player.repeatMode !== "off") continue;
    if (player.queue.tracks.length > 0) continue;
    if (!isAutoplayEnabled(player.guildId)) continue;

    const remaining = track.info.duration - player.position;
    if (remaining > PREFETCH_AHEAD_MS || remaining < 3_000) continue;

    const lastAttempt = prefetchAttempts.get(player.guildId) ?? 0;
    if (Date.now() - lastAttempt < PREFETCH_RETRY_MS) continue;
    prefetchAttempts.set(player.guildId, Date.now());

    queueRelatedTracks(player, track, track.requester ?? client.user, 3)
      .then((queued) => {
        if (queued) {
          console.log(`[autoplay] Prefetched ${queued} track(s) in ${player.guildId}.`);
          refreshPanel(client, player).catch(() => {});
        }
      })
      .catch((error) => console.error(`[autoplay] ${error?.message ?? error}`));
  }
}, 5_000);
prefetchTimer.unref();

// Keep the progress bar, queue count, and volume display current without
// editing on every lavalink player-update packet.
const panelTimer = setInterval(() => {
  for (const player of client.lavalink.players.values()) {
    if (!player.queue.current || !getPanelRef(player.guildId)) continue;
    refreshPanel(client, player).catch(() => {});
  }
}, 20_000);
panelTimer.unref();

// 24/7: follow a manual move, and rejoin when the bot is disconnected or
// kicked. Discord fires voiceStateUpdate for the bot's own state changes.
client.on("voiceStateUpdate", (oldState, newState) => {
  if (newState.id !== client.user.id) return;
  if (!isStay(newState.guild.id)) return;

  const guildId = newState.guild.id;
  const entry = getStay(guildId);
  if (!entry) return;

  if (!newState.channelId) {
    setTimeout(() => connectStay(client, guildId), 3_000).unref();
    return;
  }

  if (newState.channelId !== entry.voiceChannelId) {
    setStayVoiceChannel(guildId, newState.channelId);
  }
});

// Safety net for node restarts and missed voice events: 24/7 must never sit
// outside the channel for long.
const stayTimer = setInterval(() => {
  for (const [guildId] of allStay()) {
    const player = client.lavalink.getPlayer(guildId);
    if (!player || !player.connected) connectStay(client, guildId);
  }
}, 30_000);
stayTimer.unref();

client.on("raw", (packet) => {
  if (!client.lavalink.initiated) return;
  client.lavalink.sendRawData(packet).catch(() => {});
});

// Commands that change playback state but do not go through trackStart/queueEnd
// need the panel refreshed explicitly so it never shows stale values.
const PANEL_REFRESH_COMMANDS = new Set([
  "autoplay",
  "clear",
  "loop",
  "pause",
  "remove",
  "resume",
  "seek",
  "shuffle",
  "volume",
]);

client.on("interactionCreate", async (interaction) => {
  if (interaction.isButton() && interaction.customId.startsWith("panel:")) {
    return handlePanelButton(interaction, client).catch((error) => {
      console.error("[panel]", error);
    });
  }

  if (!interaction.isChatInputCommand()) return;

  if (!interaction.inGuild()) {
    await interaction
      .reply({ content: "This bot only works inside a server.", flags: MessageFlags.Ephemeral })
      .catch(() => {});
    return;
  }

  const command = client.commands.get(interaction.commandName);
  if (!command) return;

  try {
    await command.execute(interaction, client);

    if (PANEL_REFRESH_COMMANDS.has(interaction.commandName)) {
      const player = client.lavalink.getPlayer(interaction.guildId);
      if (player) await refreshPanel(client, player).catch(() => {});
    }
  } catch (error) {
    console.error(`[command:${interaction.commandName}]`, error);
    const payload = {
      content: `${e("error")} ${error?.message ?? "Something went wrong."}`,
      flags: MessageFlags.Ephemeral,
    };
    if (interaction.deferred || interaction.replied) {
      await interaction.followUp(payload).catch(() => {});
    } else {
      await interaction.reply(payload).catch(() => {});
    }
  }
});

// A welcome is sent only for servers joined while the bot is already running.
// On startup every existing guild is marked as welcomed so restarts never spam.
const welcomedGuilds = new Set();

function welcomeChannel(guild, me) {
  const canSend = (channel) => {
    if (!channel?.isTextBased() || channel.isDMBased() || channel.isVoiceBased()) return false;
    const permissions = channel.permissionsFor(me);
    return (
      permissions?.has(PermissionFlagsBits.ViewChannel) &&
      permissions.has(PermissionFlagsBits.SendMessages) &&
      permissions.has(PermissionFlagsBits.EmbedLinks)
    );
  };

  if (canSend(guild.systemChannel)) return guild.systemChannel;

  return (
    guild.channels.cache
      .filter((channel) => canSend(channel))
      .sort((a, b) => a.position - b.position)
      .first() ?? null
  );
}

async function sendWelcome(guild) {
  try {
    const me = guild.members.me ?? (await guild.members.fetchMe());
    const channel = welcomeChannel(guild, me);
    if (!channel) return;

    const embed = new EmbedBuilder()
      .setColor(0x5865f2)
      .setAuthor({ name: "DJ ALOK", iconURL: client.user.displayAvatarURL() })
      .setTitle(`Thanks for adding me to ${guild.name}!`)
      .setDescription(
        "I play music from YouTube, SoundCloud, and direct links in **this server's** voice channels.\n\n" +
          "**Quick start**\n" +
          "1. Join a voice channel\n" +
          "2. Run `/play <song name or URL>`\n" +
          "3. Use the panel to pause, skip, loop, and change volume\n\n" +
          "Every server has its own queue, panel, and 24/7 state — playback here never touches another server."
      )
      .addFields({
        name: "Useful commands",
        value: "`/play` `/queue` `/nowplaying` `/filter` `/247` `/help`",
      })
      .setFooter({ text: "DJ ALOK • Music", iconURL: client.user.displayAvatarURL() });

    await channel.send({ embeds: [embed] });
    console.log(`[guild] Welcomed in ${guild.name} (${guild.id}).`);
  } catch (error) {
    console.warn(`[guild] Could not send welcome in ${guild.id}: ${error?.message ?? error}`);
  }
}

client.on("guildCreate", (guild) => {
  if (!client.isReady()) return;
  if (welcomedGuilds.has(guild.id)) return;
  welcomedGuilds.add(guild.id);
  sendWelcome(guild);
});

client.once("clientReady", async () => {
  console.log(`[bot] Logged in as ${client.user.tag}`);
  for (const guild of client.guilds.cache.values()) welcomedGuilds.add(guild.id);
  await initEmojis(client);

  try {
    await client.lavalink.init({ id: client.user.id, username: client.user.username });
    console.log(`[bot] Lavalink manager ready. ${client.commands.size} commands loaded.`);
    await resumeStay(client);
  } catch (error) {
    console.error(`[Lavalink] init failed: ${error?.message ?? error}`);
  }
});

process.on("unhandledRejection", (error) => {
  console.error("[unhandledRejection]", error);
});

process.on("uncaughtException", (error) => {
  console.error("[uncaughtException]", error);
});

client.login(config.token).catch((error) => {
  console.error(`[bot] Login failed: ${error?.message ?? error}`);
  process.exit(1);
});
