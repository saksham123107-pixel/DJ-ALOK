import { EmbedBuilder, MessageFlags, SlashCommandBuilder } from "discord.js";
import { eImage } from "../utils/emojis.js";
import { formatDuration } from "../utils/format.js";

export const data = new SlashCommandBuilder()
  .setName("ping")
  .setDescription("Check gateway, round-trip, and Lavalink latency");

export async function execute(interaction, client) {
  const node = [...client.lavalink.nodeManager.nodes.values()][0];
  const gateway = Math.max(0, Math.round(client.ws.ping));
  const roundTrip = Math.max(0, Date.now() - interaction.createdTimestamp);

  const embed = new EmbedBuilder()
    .setColor(0x5865f2)
    .setAuthor({ name: "Pong!", iconURL: eImage("bot") ?? undefined })
    .addFields(
      { name: "Gateway", value: `${gateway} ms`, inline: true },
      { name: "Round trip", value: `${roundTrip} ms`, inline: true },
      {
        name: "Lavalink",
        value: node ? `${Math.round(node.heartBeatPing ?? 0)} ms` : "not connected",
        inline: true,
      }
    )
    .setFooter({
      text: `Uptime ${formatDuration(client.uptime ?? 0)}`,
      iconURL: eImage("clock") ?? undefined,
    });

  return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
}
