import { EmbedBuilder, MessageFlags, SlashCommandBuilder } from "discord.js";
import { FILTER_CHOICES, FILTER_PRESETS } from "../utils/filters.js";
import { e, eImage } from "../utils/emojis.js";
import { getPlayer } from "../utils/music.js";

export const data = new SlashCommandBuilder()
  .setName("filter")
  .setDescription("Apply an audio equalizer preset")
  .addStringOption((option) =>
    option
      .setName("preset")
      .setDescription("Preset to apply, or off to reset")
      .setRequired(true)
      .addChoices(...FILTER_CHOICES)
  );

export async function execute(interaction, client) {
  const player = getPlayer(client, interaction.guildId);

  if (!player?.queue?.current) {
    return interaction.reply({
      content: `${e("error")} Nothing is playing.`,
      flags: MessageFlags.Ephemeral,
    });
  }

  const preset = interaction.options.getString("preset", true);
  const label = FILTER_CHOICES.find((choice) => choice.value === preset)?.name ?? preset;

  if (preset === "off") {
    await player.filterManager.resetFilters();
  } else {
    await player.filterManager.setEQ(FILTER_PRESETS[preset]);
  }

  const embed = new EmbedBuilder()
    .setColor(0x2ecc71)
    .setAuthor({ name: "Filter updated", iconURL: eImage("settings") ?? undefined })
    .setDescription(
      preset === "off"
        ? "All equalizer filters have been removed."
        : `**${label}** equalizer is now active.\nUse \`/filter off\` to reset.`
    )
    .setFooter({ text: "DJ ALOK • Audio", iconURL: eImage("bot") ?? undefined });

  return interaction.reply({ embeds: [embed] });
}
