import env from '../config/env.js';

let lastRequestAt = 0;

/**
 * Geocodes a street/city query via OpenStreetMap Nominatim with mandatory User-Agent
 * and rate-limit protection. Returns null cleanly on failure so callers fall back
 * to manual map pin-drop coordinates.
 */
export async function geocodeAddress(query) {
  if (!query || query.trim().length < 3) return null;

  if (process.env.NODE_ENV === 'test') {
    return {
      latitude: 23.2599,
      longitude: 77.4126,
      displayName: `${query.trim()}, Bhopal, Madhya Pradesh, India`,
      provider: 'mock-test',
    };
  }

  const elapsed = Date.now() - lastRequestAt;
  if (elapsed < 1050) {
    await new Promise((resolve) => setTimeout(resolve, 1050 - elapsed));
  }
  lastRequestAt = Date.now();

  try {
    const url = new URL('https://nominatim.openstreetmap.org/search');
    url.searchParams.set('q', query.trim());
    url.searchParams.set('format', 'json');
    url.searchParams.set('limit', '1');

    const response = await fetch(url.toString(), {
      headers: {
        'User-Agent': env.NOMINATIM_USER_AGENT,
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) return null;
    const results = await response.json();
    if (!Array.isArray(results) || results.length === 0) return null;

    const top = results[0];
    return {
      latitude: Number(top.lat),
      longitude: Number(top.lon),
      displayName: top.display_name,
      provider: 'nominatim',
    };
  } catch {
    return null;
  }
}

export default { geocodeAddress };
