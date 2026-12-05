/** Format milliseconds as m:ss or h:mm:ss. */
export function formatDuration(ms) {
  const totalSeconds = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (value) => String(value).padStart(2, "0");
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${minutes}:${pad(seconds)}`;
}

/** Render a simple seek bar for the current position. */
export function progressBar(position, duration, size = 15) {
  if (!duration || duration <= 0) return "🔴 LIVE";
  const ratio = Math.min(Math.max(position / duration, 0), 1);
  const head = Math.min(size - 1, Math.round(ratio * (size - 1)));
  return `${"▬".repeat(head)}🔘${"▬".repeat(size - head - 1)}`;
}

/** Shorten long text for embeds and messages. */
export function truncate(text, max = 70) {
  const value = String(text ?? "");
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}
