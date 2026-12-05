// In-memory play history per guild. Deliberately no database: it survives
// skips and queue changes, and resets when the process restarts.
const histories = new Map();
const LIMIT = 25;

export function rememberTrack(guildId, track) {
  const info = track?.info;
  if (!info) return;

  const list = histories.get(guildId) ?? [];
  const last = list[list.length - 1];
  if (last?.identifier === info.identifier) return;

  list.push({
    identifier: info.identifier,
    title: info.title,
    author: info.author,
    uri: info.uri,
    duration: info.duration,
    artworkUrl: info.artworkUrl,
    playedAt: Date.now(),
  });

  if (list.length > LIMIT) list.shift();
  histories.set(guildId, list);
}

export function getHistory(guildId) {
  return histories.get(guildId) ?? [];
}
