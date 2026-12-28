const KIND_LABELS = {
  event: "Hackathon / Event",
  opportunity: "AI Job / Opportunity",
  funding: "Grant / Funding",
};

const REGION_ALIASES = {
  uk: "UK",
  gb: "UK",
  london: "UK",
  britain: "UK",
  england: "UK",
  us: "US",
  usa: "US",
  america: "US",
  nyc: "US",
  sf: "US",
  global: "GLOBAL",
  worldwide: "GLOBAL",
  remote: "GLOBAL",
  eu: "EU",
  europe: "EU",
  singapore: "INTERNATIONAL",
  canada: "INTERNATIONAL",
  india: "INTERNATIONAL",
};

export async function lookupFhiloOpportunity(query = "", kind = "event", fetchImpl = fetch) {
  const safeKind = ["event", "opportunity", "funding"].includes(kind) ? kind : "event";
  const rawQuery = String(query || "").trim();
  const normalized = rawQuery.toLowerCase();
  const matchedRegion = REGION_ALIASES[normalized] || null;

  const params = new URLSearchParams({
    kind: safeKind,
    limit: "12",
  });
  if (rawQuery && !matchedRegion) {
    params.set("query", rawQuery.slice(0, 60));
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);

  try {
    let items = await fetchItems(params, fetchImpl, controller.signal);

    // Fallback: if keyword search returned empty, fetch broader list for that kind
    if (items.length === 0 && rawQuery) {
      const broadParams = new URLSearchParams({ kind: safeKind, limit: "12" });
      items = await fetchItems(broadParams, fetchImpl, controller.signal);
    }

    if (items.length === 0) return null;

    let pool = items;
    if (matchedRegion) {
      const regional = items.filter(
        (item) => String(item?.region || "").toUpperCase() === matchedRegion
      );
      if (regional.length > 0) pool = regional;
    }

    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (!pick || !pick.title) return null;

    const itemId = pick.id ? encodeURIComponent(String(pick.id)) : "";
    const url = itemId
      ? `https://www.fhilo.io/discover/item/${itemId}`
      : `https://www.fhilo.io/discover/${safeKind === "event" ? "hackathons" : safeKind}`;

    return {
      title: String(pick.title).slice(0, 96),
      kind: safeKind,
      kindLabel: KIND_LABELS[safeKind] || "Opportunity",
      region: String(pick.region || "GLOBAL").toUpperCase(),
      url,
      query: rawQuery || null,
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchItems(params, fetchImpl, signal) {
  const response = await fetchImpl(`https://www.fhilo.io/api/discover?${params.toString()}`, {
    headers: { Accept: "application/json" },
    signal,
  });
  if (!response.ok) return [];
  const data = await response.json();
  return Array.isArray(data?.items) ? data.items : [];
}
