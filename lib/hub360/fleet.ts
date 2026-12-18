import { mkdirSync, readFileSync, renameSync, writeFileSync } from "fs";
import path from "path";
import { cache } from "react";
import { after } from "next/server";
import publishedCatalog from "@/data/fleet.json";
import { FLEET_API_ORIGIN, hub360Config } from "@/lib/hub360/config";
import { channelPath, hub360Fetch } from "@/lib/hub360/client";
import { fleetPageDone, fleetPageRows, nextFleetPath, type FleetPage } from "@/lib/hub360/fleet-pages";
import type { FleetCategory, Vehicle } from "@/types/content";

type HubVehicle = {
  id?: string;
  slug?: string;
  brand?: string;
  model?: string;
  category_code?: string;
  category_name?: string;
  category_web?: string;
  seats?: number | null;
  doors?: number | null;
  luggage?: number | null;
  transmission?: string;
  fuel?: string;
  air_conditioning?: boolean;
  image_url?: string;
  reference_daily_rate?: string | null;
  guarantee_deposit?: string | null;
};

const TRANSMISSION: Record<string, string> = {
  MANUAL: "Manual",
  AUTOMATIC: "Automática",
};

const FUEL: Record<string, string> = {
  GASOLINE: "Gasolina",
  DIESEL: "Diésel",
  HYBRID: "Híbrido",
  ELECTRIC: "Eléctrico",
  OTHER: "Otro",
};

function slugify(value: string) {
  return (
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "otros"
  );
}

function money(value: string | null | undefined) {
  if (value == null || value === "") return null;
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : null;
}

function label(value: string | undefined, dictionary: Record<string, string>) {
  const raw = (value || "").trim();
  if (!raw) return null;
  return dictionary[raw.toUpperCase()] || raw;
}

function toVehicle(row: HubVehicle): Vehicle | null {
  const brand = (row.brand || "").trim();
  const model = (row.model || "").trim();
  const name = `${brand} ${model}`.trim();
  const slug = (row.slug || "").trim() || slugify(name);
  if (!name || !slug) return null;
  const categoryName = (row.category_name || row.category_web || "Otros").trim();
  const categorySlug = slugify(row.category_code || categoryName);
  return {
    id: (row.id || "").trim() || slug,
    slug,
    brand,
    model,
    name,
    category: (row.category_web || categoryName).trim(),
    categorySlug,
    passengers: row.seats ?? null,
    doors: row.doors ?? null,
    bigLuggage: row.luggage ?? null,
    smallLuggage: null,
    transmission: label(row.transmission, TRANSMISSION),
    fuel: label(row.fuel, FUEL),
    airConditioner: Boolean(row.air_conditioning),
    dailyPrice: money(row.reference_daily_rate),
    fromPrice: money(row.reference_daily_rate),
    deposit: money(row.guarantee_deposit),
    image: (row.image_url || "").trim() || null,
  };
}

export function catalogFromHub(rows: HubVehicle[]): FleetCategory[] {
  const groups = new Map<string, Vehicle[]>();
  for (const row of rows) {
    const vehicle = toVehicle(row);
    if (!vehicle) continue;
    const list = groups.get(vehicle.categorySlug) || [];
    list.push(vehicle);
    groups.set(vehicle.categorySlug, list);
  }

  return [...groups.entries()]
    .map(([slug, vehicles]) => {
      const sorted = vehicles.sort((left, right) => left.name.localeCompare(right.name, "es"));
      const prices = sorted.map((item) => item.fromPrice).filter((price): price is number => price != null);
      const name = sorted[0]?.category || slug;
      return {
        slug,
        title: name,
        name,
        summary: `Modelos de ${name} que están en la flota de Multialquileres.`,
        count: sorted.length,
        minPrice: prices.length ? Math.min(...prices) : null,
        maxPrice: prices.length ? Math.max(...prices) : null,
        vehicles: sorted,
      };
    })
    .sort((left, right) => left.name.localeCompare(right.name, "es"));
}

const FRESH_MS = 60_000;
const MISS_COOLDOWN_MS = 15_000;
const CACHE_FILE = path.join(process.cwd(), ".cache", "fleet-production.json");

type FleetMemory = { at: number; data: FleetCategory[] };
type FleetSlot = {
  memory: FleetMemory | null;
  inflight: Promise<FleetCategory[]> | null;
  lastMiss: number;
  diskChecked: boolean;
};

const fleetGlobal = globalThis as typeof globalThis & { __maFleet?: FleetSlot };

function fleetSlot() {
  if (!fleetGlobal.__maFleet) {
    fleetGlobal.__maFleet = { memory: null, inflight: null, lastMiss: 0, diskChecked: false };
  }
  return fleetGlobal.__maFleet;
}

function isCatalog(value: unknown): value is FleetCategory[] {
  return (
    Array.isArray(value) &&
    value.every((item) => {
      if (!item || typeof item !== "object") return false;
      return Array.isArray((item as FleetCategory).vehicles);
    })
  );
}

function readDisk(): FleetMemory | null {
  try {
    const parsed = JSON.parse(readFileSync(CACHE_FILE, "utf8")) as { at?: unknown; data?: unknown };
    if (typeof parsed.at !== "number" || !isCatalog(parsed.data) || !parsed.data.length) return null;
    return { at: parsed.at, data: parsed.data };
  } catch {
    return null;
  }
}

function writeDisk(memory: FleetMemory) {
  try {
    mkdirSync(path.dirname(CACHE_FILE), { recursive: true });
    const temp = `${CACHE_FILE}.${process.pid}.tmp`;
    writeFileSync(temp, JSON.stringify(memory));
    renameSync(temp, CACHE_FILE);
  } catch {
    /* el contenedor puede no dejar escribir; la memoria sigue sirviendo la flota */
  }
}

const publishedFleet = publishedCatalog as FleetCategory[];

function storedFleet() {
  const slot = fleetSlot();
  if (!slot.memory && !slot.diskChecked) {
    slot.memory = readDisk();
    slot.diskChecked = true;
  }
  return slot.memory?.data.length ? slot.memory : null;
}

function remember(data: FleetCategory[]) {
  const memory = { at: Date.now(), data };
  fleetSlot().memory = memory;
  fleetSlot().diskChecked = true;
  writeDisk(memory);
  return data;
}

const FLEET_TIMEOUT_MS = 25_000;
const FLEET_PAGE_GUARD = 40;

async function pullFleet(): Promise<FleetCategory[]> {
  const slot = fleetSlot();
  const previous = storedFleet();
  if (!hub360Config().configured) return previous?.data ?? [];

  const rows: HubVehicle[] = [];
  const seen = new Set<string>();
  let path: string | null = channelPath("/vehicles/");
  for (let page = 0; path && page < FLEET_PAGE_GUARD; page += 1) {
    if (seen.has(path)) break;
    seen.add(path);
    const result = await hub360Fetch<FleetPage<HubVehicle> | HubVehicle[]>(path, {
      cache: "no-store",
      timeoutMs: FLEET_TIMEOUT_MS,
      origin: FLEET_API_ORIGIN,
    });
    if (!result.ok) {
      console.error(`No se pudo leer la flota de producción (${result.status} ${result.code}).`);
      if (previous) {
        slot.memory = { data: previous.data, at: Date.now() - (FRESH_MS - 20_000) };
        return previous.data;
      }
      slot.lastMiss = Date.now();
      return [];
    }
    const batch = fleetPageRows(result.data);
    let added = 0;
    for (const row of batch) {
      const id = (row.id || "").trim();
      if (id && seen.has(`id:${id}`)) continue;
      if (id) seen.add(`id:${id}`);
      rows.push(row);
      added += 1;
    }
    if (added === 0 || fleetPageDone(result.data, rows.length)) break;
    path = nextFleetPath(path, result.data, rows.length, FLEET_API_ORIGIN);
  }

  const data = catalogFromHub(rows);
  if (!data.length) {
    if (previous) {
      slot.memory = { data: previous.data, at: Date.now() };
      return previous.data;
    }
    slot.lastMiss = Date.now();
    return [];
  }
  return remember(data);
}

function refreshFleet() {
  const slot = fleetSlot();
  if (!slot.inflight) {
    slot.inflight = pullFleet().finally(() => {
      fleetSlot().inflight = null;
    });
  }
  return slot.inflight;
}

function scheduleRefresh() {
  const slot = fleetSlot();
  if (slot.inflight) return;
  const stored = storedFleet();
  if (stored && Date.now() - stored.at < FRESH_MS) return;
  if (!stored && Date.now() - slot.lastMiss < MISS_COOLDOWN_MS) return;
  try {
    after(() => {
      void refreshFleet();
    });
  } catch {
    void refreshFleet();
  }
}

async function readPublishedFleet(): Promise<FleetCategory[]> {
  const stored = storedFleet();
  if (stored && Date.now() - stored.at < FRESH_MS) return stored.data;
  if (!stored) {
    const slot = fleetSlot();
    if (slot.lastMiss && Date.now() - slot.lastMiss < MISS_COOLDOWN_MS) return publishedFleet;
    const fresh = await refreshFleet();
    if (fresh.length) return fresh;
    return publishedFleet;
  }
  scheduleRefresh();
  return stored.data;
}

/** Catálogo de producción. La primera vez espera al API; después reutiliza la copia y la renueva en segundo plano. */
export const loadPublishedFleet = cache(readPublishedFleet);

/** Una lectura al arrancar el proceso, antes de atender visitas. */
export async function warmPublishedFleet() {
  try {
    await refreshFleet();
  } catch {
    /* si producción no responde, el sitio igual abre y reintenta después */
  }
}
