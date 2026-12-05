import { EmbedBuilder, MessageFlags, SlashCommandBuilder } from "discord.js";
import { eImage } from "../utils/emojis.js";

export const data = new SlashCommandBuilder()
  .setName("help")
  .setDescription("List every command");

export async function execute(interaction, client) {
  const lines = [...client.commands.values()]
    .sort((a, b) => a.data.name.localeCompare(b.data.name))
    .map((command) => `\`/${command.data.name}\` — ${command.data.description}`);

  const embed = new EmbedBuilder()
    .setColor(0x5865f2)
    .setAuthor({ name: "Music bot commands", iconURL: eImage("bot") ?? undefined })
    .setDescription(lines.join("\n"))
    .setFooter({
      text: `${client.commands.size} commands available`,
      iconURL: eImage("info") ?? undefined,
    });

  return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
}
