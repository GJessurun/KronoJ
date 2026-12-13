import tzLookup from "tz-lookup";

export interface AppLocation {
  id: string;
  label: string;
  subtitle: string;
  latitude: number;
  longitude: number;
  elevation: number;
  timeZone: string;
  countryCode?: string;
}

const NOMINATIM_SEARCH =
  "https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&extratags=1";
const NOMINATIM_REVERSE =
  "https://nominatim.openstreetmap.org/reverse?format=json&addressdetails=1&extratags=1";

const USER_AGENT = "KronoJ";
const LOCATION_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_LOCATION_CACHE_ENTRIES = 100;

export const DEFAULT_LOCATION: AppLocation = {
  id: "default-paris",
  label: "Paris, France",
  subtitle: "Île-de-France, France",
  latitude: 48.8575,
  longitude: 2.3792,
  elevation: 36,
  timeZone: "Europe/Paris",
  countryCode: "fr",
};

interface NominatimAddress {
  city?: string;
  town?: string;
  village?: string;
  municipality?: string;
  county?: string;
  state?: string;
  country?: string;
  country_code?: string;
}

interface NominatimResult {
  place_id: number;
  osm_type: string;
  osm_id: number;
  lat: string;
  lon: string;
  display_name: string;
  address?: NominatimAddress;
  extratags?: Record<string, string>;
}

function nominatimHeaders(): HeadersInit {
  return {
    Accept: "application/json",
    "User-Agent": USER_AGENT,
  };
}

function placeName(address?: NominatimAddress, displayName?: string): string {
  if (!address) return displayName?.split(",")[0] ?? "Lieu inconnu";
  return (
    address.city ??
    address.town ??
    address.village ??
    address.municipality ??
    displayName?.split(",")[0] ??
    "Lieu inconnu"
  );
}

function regionLine(address?: NominatimAddress): string {
  if (!address) return "";
  const parts = [address.state, address.county, address.country].filter(Boolean);
  return parts.join(", ");
}

let lastRequestAt = 0;
let requestQueue: Promise<void> = Promise.resolve();

interface CacheEntry<T> {
  expiresAt: number;
  value: T;
}

const searchCache = new Map<string, CacheEntry<AppLocation[]>>();
const reverseCache = new Map<string, CacheEntry<AppLocation>>();

function getCached<T>(cache: Map<string, CacheEntry<T>>, key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    cache.delete(key);
    return null;
  }
  return entry.value;
}

function setCached<T>(
  cache: Map<string, CacheEntry<T>>,
  key: string,
  value: T
): void {
  if (cache.size >= MAX_LOCATION_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey !== undefined) cache.delete(oldestKey);
  }
  cache.set(key, {
    value,
    expiresAt: Date.now() + LOCATION_CACHE_TTL_MS,
  });
}

async function rateLimitedFetch(url: string): Promise<Response> {
  const request = requestQueue.then(async () => {
    const wait = 1100 - (Date.now() - lastRequestAt);
    if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
    lastRequestAt = Date.now();
    return fetch(url, { headers: nominatimHeaders() });
  });
  requestQueue = request.then(
    () => undefined,
    () => undefined
  );
  return request;
}

async function resolveTimeZone(
  latitude: number,
  longitude: number,
  extratags?: Record<string, string>
): Promise<string> {
  const fromTags = extratags?.timezone;
  if (fromTags) return fromTags;
  return tzLookup(latitude, longitude);
}

function resultToLocation(r: NominatimResult): AppLocation {
  const lat = parseFloat(r.lat);
  const lng = parseFloat(r.lon);
  const label = placeName(r.address, r.display_name);
  const subtitle =
    regionLine(r.address) ||
    r.display_name.split(",").slice(1).join(",").trim();

  return {
    id: `${r.osm_type}:${r.osm_id}`,
    label,
    subtitle,
    latitude: lat,
    longitude: lng,
    elevation: 0,
    timeZone: r.extratags?.timezone ?? "",
    countryCode: r.address?.country_code?.toLowerCase(),
  };
}

/** Resolves IANA timezone when missing (after Nominatim pick or GPS). */
export async function ensureLocationReady(
  loc: AppLocation,
  extratags?: Record<string, string>
): Promise<AppLocation> {
  if (loc.timeZone) return loc;
  const timeZone = await resolveTimeZone(
    loc.latitude,
    loc.longitude,
    extratags
  );
  return { ...loc, timeZone };
}

export async function searchLocations(
  query: string,
  limit = 8
): Promise<AppLocation[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  const cacheKey = `${q.toLocaleLowerCase()}:${limit}`;
  const cached = getCached(searchCache, cacheKey);
  if (cached) return cached;

  const url = `${NOMINATIM_SEARCH}&q=${encodeURIComponent(q)}&limit=${limit}`;
  const res = await rateLimitedFetch(url);
  if (!res.ok) throw new Error(`Nominatim error: ${res.status}`);

  const data = (await res.json()) as NominatimResult[];
  const locations = data.map(resultToLocation);
  setCached(searchCache, cacheKey, locations);
  return locations;
}

export async function reverseGeocode(
  latitude: number,
  longitude: number,
  elevation = 0
): Promise<AppLocation> {
  const cacheKey = `${latitude.toFixed(5)}:${longitude.toFixed(5)}`;
  const cached = getCached(reverseCache, cacheKey);
  if (cached) return { ...cached, elevation };

  const url = `${NOMINATIM_REVERSE}&lat=${latitude}&lon=${longitude}`;
  try {
    const res = await rateLimitedFetch(url);
    if (!res.ok) throw new Error(`Nominatim error: ${res.status}`);
    const data = (await res.json()) as NominatimResult;
    const loc = resultToLocation(data);
    const ready = await ensureLocationReady(loc, data.extratags);
    const result = { ...ready, elevation };
    setCached(reverseCache, cacheKey, result);
    return result;
  } catch (error) {
    console.warn("Géocodage inversé indisponible; coordonnées utilisées.", error);
  }

  const fallback: AppLocation = {
    id: `gps:${latitude.toFixed(4)}:${longitude.toFixed(4)}`,
    label: "Ma position",
    subtitle: `${latitude.toFixed(4)}°, ${longitude.toFixed(4)}°`,
    latitude,
    longitude,
    elevation,
    timeZone: "",
    countryCode: undefined,
  };
  return ensureLocationReady(fallback);
}
