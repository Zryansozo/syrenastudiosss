const films = new Map();

export async function preloadFilm(src, signal) {
  if (films.has(src)) return;
  const response = await fetch(src, { signal });
  if (!response.ok) throw new Error('Film unavailable: ' + src);
  const film = await response.blob();
  signal.throwIfAborted();
  // Keep the completed download for native seeking and playback on this visit.
  films.set(src, URL.createObjectURL(film));
}

export function filmSource(src) {
  return films.get(src) ?? src;
}
