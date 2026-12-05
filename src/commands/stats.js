import { EmbedBuilder, MessageFlags, SlashCommandBuilder, version } from "discord.js";
import { eImage } from "../utils/emojis.js";
import { formatDuration } from "../utils/format.js";

function megabytes(bytes) {
  return `${(Number(bytes) / 1024 / 1024).toFixed(0)} MB`;
}

function nodeLine(node) {
  const stats = node.stats;
  const status = node.isAlive ? "🟢" : "🔴";

  if (!stats) {
    return `${status} **${node.id}** — connecting…`;
  }

  const cpu = Math.round((stats.cpu?.lavalinkLoad ?? 0) * 100);
  return (
    `${status} **${node.id}** \`${node.options.host}:${node.options.port}\`\n` +
    `┗ ${stats.players} player(s), ${stats.playingPlayers} playing • ` +
    `CPU ${cpu}% • RAM ${megabytes(stats.memory?.used)} • ` +
    `up ${formatDuration(stats.uptime)} • ${Math.round(node.heartBeatPing ?? 0)} ms`
  );
}

export const data = new SlashCommandBuilder()
  .setName("stats")
  .setDescription("Show bot, player, and Lavalink statistics");

export async function execute(interaction, client) {
  const guilds = client.guilds.cache.size;
  const members = client.guilds.cache.reduce((sum, guild) => sum + (guild.memberCount ?? 0), 0);
  const players = [...client.lavalink.players.values()];
  const playing = players.filter((player) => player.playing && !player.paused).length;
  const nodes = [...client.lavalink.nodeManager.nodes.values()];

  const embed = new EmbedBuilder()
    .setColor(0x5865f2)
    .setAuthor({ name: "Bot statistics", iconURL: eImage("bot") ?? undefined })
    .addFields(
      { name: "Servers", value: String(guilds), inline: true },
      { name: "Members", value: String(members), inline: true },
      { name: "Shards", value: String(client.ws.shards.size), inline: true },
      { name: "Players", value: `${players.length} (${playing} playing)`, inline: true },
      { name: "Uptime", value: formatDuration(client.uptime ?? 0), inline: true },
      { name: "Memory", value: megabytes(process.memoryUsage().rss), inline: true },
      { name: "Gateway ping", value: `${Math.max(0, Math.round(client.ws.ping))} ms`, inline: true },
      { name: "Lavalink", value: nodes.map(nodeLine).join("\n\n") || "No nodes configured" }
    )
    .setFooter({
      text: `discord.js ${version} • Node ${process.version}`,
      iconURL: eImage("info") ?? undefined,
    });

  return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
}
