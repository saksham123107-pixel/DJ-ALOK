import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  MessageFlags,
  SlashCommandBuilder,
} from "discord.js";
import { config } from "../config.js";
import { eImage } from "../utils/emojis.js";

// View Channels, Send Messages, Embed Links, Read Message History, Connect,
// Speak, Use Voice Activity.
const PERMISSIONS = "36785152";

export const data = new SlashCommandBuilder()
  .setName("invite")
  .setDescription("Get the link to add the bot to another server");

export async function execute(interaction, client) {
  const url =
    `https://discord.com/oauth2/authorize?client_id=${config.clientId}` +
    `&permissions=${PERMISSIONS}&scope=bot%20applications.commands`;

  const embed = new EmbedBuilder()
    .setColor(0x5865f2)
    .setAuthor({
      name: client.user.username,
      iconURL: client.user.displayAvatarURL(),
    })
    .setDescription(
      "Add the bot to any server with the button below.\n\n" +
        `It is already in **${client.guilds.cache.size}** server(s).`
    )
    .setFooter({
      text: "You need Manage Server on the target server",
      iconURL: eImage("info") ?? undefined,
    });

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setLabel("Add to server").setStyle(ButtonStyle.Link).setURL(url)
  );

  return interaction.reply({
    embeds: [embed],
    components: [row],
    flags: MessageFlags.Ephemeral,
  });
}
