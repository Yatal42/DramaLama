export function lowestVariantUrl(playlist: string, masterUrl: string) {
  const lines = playlist.split(/\r?\n/);
  let bestBandwidth = Number.POSITIVE_INFINITY;
  let bestUri = '';
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]?.trim() ?? '';
    if (!line.startsWith('#EXT-X-STREAM-INF')) continue;
    const match = /BANDWIDTH=(\d+)/.exec(line);
    const bandwidth = match ? Number(match[1]) : Number.POSITIVE_INFINITY;
    let uri = '';
    for (let j = i + 1; j < lines.length; j += 1) {
      const next = lines[j]?.trim() ?? '';
      if (!next || next.startsWith('#')) continue;
      uri = next;
      break;
    }
    if (!uri || bandwidth >= bestBandwidth) continue;
    bestBandwidth = bandwidth;
    bestUri = uri;
  }
  if (!bestUri) return null;
  try {
    return new URL(bestUri, masterUrl).toString();
  } catch {
    return null;
  }
}

export async function warmHlsManifest(url: string, fetchImpl: typeof fetch = fetch) {
  if (!url.includes('.m3u8')) return;
  try {
    const master = await fetchImpl(url);
    if (!master.ok) return;
    const text = await master.text();
    const variant = lowestVariantUrl(text, url);
    if (!variant) return;
    await fetchImpl(variant);
  } catch {
    return;
  }
}
