// Autoplay is on by default. `/autoplay` stores an opt-out per guild; a bot
// restart resets it to on (no database, by design).

const disabled = new Set();

export function isAutoplayEnabled(guildId) {
  return !disabled.has(guildId);
}

export function setAutoplay(guildId, enabled) {
  if (enabled) disabled.delete(guildId);
  else disabled.add(guildId);
}

/**
 * YouTube Mixes are the closest thing to "related tracks" without an API key.
 * For other sources, fall back to a YouTube Music search and filter the seed.
 */
export function autoplayQuery(track) {
  const info = track?.info;
  if (!info) return null;

  if (info.sourceName === "youtube" && info.identifier) {
    return `https://www.youtube.com/watch?v=${info.identifier}&list=RD${info.identifier}&index=2`;
  }

  if (info.title) {
    return `ytmsearch:${info.author ? `${info.author} ` : ""}${info.title} related`;
  }

  return null;
}

/**
 * Search related tracks and add up to `limit` of them to the queue.
 * Shared by the queue-end hook and the early prefetch, which removes the
 * search gap between tracks when autoplay is driving the session.
 */
export async function queueRelatedTracks(player, lastTrack, requester, limit = 10) {
  const query = autoplayQuery(lastTrack);
  if (!query) return 0;

  const result = await player.search({ query }, requester);
  const tracks = pickAutoplayTracks(result.tracks, lastTrack).slice(0, limit);
  if (!tracks.length) return 0;

  await player.queue.add(tracks);
  return tracks.length;
}

export function pickAutoplayTracks(tracks, lastTrack) {
  const id = lastTrack?.info?.identifier;
  const title = lastTrack?.info?.title?.toLowerCase();
  const author = lastTrack?.info?.author?.toLowerCase();

  return (tracks ?? [])
    .filter((track) => {
      if (id && track.info.identifier === id) return false;
      if (
        title &&
        track.info.title?.toLowerCase() === title &&
        author &&
        track.info.author?.toLowerCase() === author
      ) {
        return false;
      }
      return true;
    })
    .slice(0, 10);
}
