import { bookingPayloadFromWeb, type WebTrip } from "@/lib/hub360/booking";
import { channelPath, hub360Fetch } from "@/lib/hub360/client";

export type CatalogState = "available" | "unavailable" | "offline";

export type CatalogRow = {
  slug: string;
  state: CatalogState;
};

type SinglePayload = {
  available: boolean;
  vehicle_id: string;
  pricing: Record<string, unknown> | null;
  correlation_id?: string;
};

type AvailStore = {
  catalog: Map<string, { at: number; rows: CatalogRow[] }>;
  single: Map<string, { at: number; status: number; payload: SinglePayload }>;
};

const CATALOG_MS = 45_000;
const SINGLE_MS = 30_000;
const POOL = 8;

const availGlobal = globalThis as typeof globalThis & { __maAvail?: AvailStore };

function store(): AvailStore {
  if (!availGlobal.__maAvail) {
    availGlobal.__maAvail = { catalog: new Map(), single: new Map() };
  }
  return availGlobal.__maAvail;
}

function tripKey(trip: WebTrip) {
  return [trip.entrega, trip.devolucion, trip.desde, trip.horaDesde, trip.hasta, trip.horaHasta]
    .map((value) => String(value || ""))
    .join("|");
}

function remember<T>(map: Map<string, T>, key: string, value: T) {
  if (map.size > 40) {
    const oldest = map.keys().next().value;
    if (oldest) map.delete(oldest);
  }
  map.set(key, value);
}

async function mapPool<T, R>(items: T[], limit: number, worker: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let cursor = 0;
  async function run() {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await worker(items[index]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => run()));
  return results;
}

export async function catalogAvailability(trip: WebTrip, slugs: string[]): Promise<CatalogRow[]> {
  const unique = [...new Set(slugs.map((slug) => slug.trim()).filter(Boolean))].slice(0, 80);
  const key = `${tripKey(trip)}|${unique.join(",")}`;
  const hit = store().catalog.get(key);
  if (hit && Date.now() - hit.at < CATALOG_MS) return hit.rows;

  const rows = await mapPool(unique, POOL, async (slug): Promise<CatalogRow> => {
    const result = await vehicleAvailability(trip, slug);
    if (!result.ok) {
      return { slug, state: result.status === 404 ? "unavailable" : "offline" };
    }
    return { slug, state: result.payload.available ? "available" : "unavailable" };
  });
  if (rows.some((row) => row.state !== "offline")) {
    remember(store().catalog, key, { at: Date.now(), rows });
  }
  return rows;
}

export async function vehicleAvailability(trip: WebTrip, slug: string, legacyId?: number | string) {
  const mapped = bookingPayloadFromWeb({
    trip,
    vehiculo: { slug, id: legacyId },
  });
  const key = `${tripKey(trip)}|${mapped.slug || ""}|${mapped.vehicle_id || ""}|${mapped.legacy_catalog_id || ""}`;
  const hit = store().single.get(key);
  if (hit && Date.now() - hit.at < SINGLE_MS) {
    return { ok: true as const, status: hit.status, payload: hit.payload };
  }
  const result = await hub360Fetch<SinglePayload>(channelPath("/availability/search/"), {
    method: "POST",
    timeoutMs: 7000,
    body: {
      pickup_branch_code: mapped.pickup_branch_code,
      return_branch_code: mapped.return_branch_code,
      start_datetime: mapped.start_datetime,
      end_datetime: mapped.end_datetime,
      slug: mapped.slug,
      vehicle_id: mapped.vehicle_id,
      legacy_catalog_id: mapped.legacy_catalog_id,
      extra_codes: [],
    },
  });
  if (!result.ok) return { ok: false as const, status: result.status, code: result.code, detail: result.detail, correlationId: result.correlationId };
  const payload: SinglePayload = {
    available: result.data.available,
    vehicle_id: result.data.vehicle_id,
    pricing: result.data.pricing,
    correlation_id: result.correlationId,
  };
  remember(store().single, key, { at: Date.now(), status: 200, payload });
  return { ok: true as const, status: 200, payload };
}
