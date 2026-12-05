import { EmbedBuilder } from "discord.js";
import { isAutoplayEnabled } from "./autoplay.js";
import { eImage } from "./emojis.js";
import { formatDuration, progressBar, truncate } from "./format.js";

export function nowPlayingEmbed(player, track) {
  const info = track.info;
  const duration = info.isStream ? 0 : info.duration;
  const requester = track.requester;
  const autoplay = isAutoplayEnabled(player.guildId) ? "on" : "off";

  return new EmbedBuilder()
    .setColor(0x5865f2)
    // Discord never renders custom emojis in author/footer text, so the icons
    // are passed as icon URLs instead of <:name:id> tags.
    .setAuthor({ name: "Now playing", iconURL: eImage("nowplaying") ?? undefined })
    .setTitle(truncate(info.title, 80))
    .setURL(info.uri)
    .setDescription(
      `**${truncate(info.author, 70)}**\n\n` +
        `${progressBar(player.position, duration)} ` +
        `⏱️ \`${formatDuration(player.position)} / ${info.isStream ? "LIVE" : formatDuration(duration)}\``
    )
    .setFooter({
      text:
        `Volume ${player.volume}% • Loop ${player.repeatMode} • Autoplay ${autoplay}` +
        (requester?.username ? ` • Requested by ${requester.username}` : ""),
      iconURL: eImage("volume") ?? undefined,
    })
    .setThumbnail(info.artworkUrl ?? null);
}
