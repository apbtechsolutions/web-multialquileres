export type FleetPage<T> = {
  count?: number;
  next?: string | null;
  results?: T[];
};

export function fleetPageRows<T>(payload: FleetPage<T> | T[] | null | undefined): T[] {
  if (Array.isArray(payload)) return payload;
  if (payload && Array.isArray(payload.results)) return payload.results;
  return [];
}

/** Una página de 50 no es la flota si el total informado es mayor. */
export function fleetPageDone(payload: FleetPage<unknown> | unknown[] | null | undefined, collected: number): boolean {
  if (Array.isArray(payload) || !payload) return true;
  const next = typeof payload.next === "string" ? payload.next.trim() : "";
  if (next) return false;
  if (typeof payload.count === "number" && collected < payload.count) return false;
  return true;
}

function withPage(current: string, page: number): string {
  const absolute = current.startsWith("http");
  const url = absolute ? new URL(current) : new URL(current, "https://fleet.local");
  url.searchParams.set("page", String(page));
  if (absolute) return url.toString();
  return `${url.pathname}${url.search}`;
}

export function nextFleetPath(
  current: string,
  payload: FleetPage<unknown> | unknown[] | null | undefined,
  collected: number,
  origin: string,
): string | null {
  if (fleetPageDone(payload, collected)) return null;
  if (payload && !Array.isArray(payload)) {
    const next = typeof payload.next === "string" ? payload.next.trim() : "";
    const allowed = next.startsWith("/") || (origin !== "" && next.startsWith(origin));
    if (next && allowed) return next;
  }
  const absolute = current.startsWith("http");
  const url = absolute ? new URL(current) : new URL(current, "https://fleet.local");
  const page = Number(url.searchParams.get("page") || "1");
  return withPage(current, Number.isFinite(page) && page >= 1 ? page + 1 : 2);
}

/** Si producción no alcanza a responder, se muestra la última copia buena; el archivo fijo solo si no hay otra. */
export function chooseCatalog<T>(input: {
  configured: boolean;
  live: T[] | null;
  previous: T[] | null;
  published: T[];
}): T[] {
  if (!input.configured) return input.published;
  if (input.live && input.live.length) return input.live;
  if (input.previous && input.previous.length) return input.previous;
  return input.published;
}

export function takeFleetRows<T extends { id?: string }>(pages: Array<FleetPage<T> | T[]>): T[] {
  const rows: T[] = [];
  const seen = new Set<string>();
  for (const page of pages) {
    const batch = fleetPageRows(page);
    let added = 0;
    for (const row of batch) {
      const id = (row.id || "").trim();
      if (id && seen.has(id)) continue;
      if (id) seen.add(id);
      rows.push(row);
      added += 1;
    }
    if (added === 0) break;
    if (fleetPageDone(page, rows.length)) break;
  }
  return rows;
}
