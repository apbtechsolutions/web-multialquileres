import { mkdirSync, readFileSync, renameSync, writeFileSync } from "fs";
import path from "path";
import { cache } from "react";
import { after } from "next/server";
import { allVehicles } from "@/lib/fleet";
import { FLEET_API_ORIGIN, hub360Config } from "@/lib/hub360/config";
import { channelPath, hub360Fetch } from "@/lib/hub360/client";
import type { FleetCategory, Vehicle } from "@/types/content";

type HubVehicle = {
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
    id: 0,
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

function prefer(current: Vehicle, next: Vehicle): Vehicle {
  const currentPrice = current.fromPrice ?? Number.POSITIVE_INFINITY;
  const nextPrice = next.fromPrice ?? Number.POSITIVE_INFINITY;
  const winner = nextPrice < currentPrice ? next : current;
  const other = winner === next ? current : next;
  return {
    ...winner,
    image: winner.image || other.image,
    deposit: winner.deposit ?? other.deposit,
    passengers: winner.passengers ?? other.passengers,
    doors: winner.doors ?? other.doors,
    bigLuggage: winner.bigLuggage ?? other.bigLuggage,
    transmission: winner.transmission || other.transmission,
    fuel: winner.fuel || other.fuel,
    airConditioner: winner.airConditioner || other.airConditioner,
  };
}

export function catalogFromHub(rows: HubVehicle[]): FleetCategory[] {
  const byModel = new Map<string, Vehicle>();
  for (const row of rows) {
    const vehicle = toVehicle(row);
    if (!vehicle) continue;
    const key = `${vehicle.categorySlug}:${vehicle.slug}`;
    const current = byModel.get(key);
    byModel.set(key, current ? prefer(current, vehicle) : vehicle);
  }

  const groups = new Map<string, Vehicle[]>();
  for (const vehicle of byModel.values()) {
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

async function pullFleet(): Promise<FleetCategory[]> {
  const slot = fleetSlot();
  const previous = storedFleet();
  if (!hub360Config().configured) return previous?.data ?? [];
  const result = await hub360Fetch<{ results?: HubVehicle[] }>(channelPath("/vehicles/"), {
    cache: "no-store",
    timeoutMs: 4000,
    origin: FLEET_API_ORIGIN,
  });
  if (!result.ok) {
    if (previous) {
      slot.memory = { data: previous.data, at: Date.now() - (FRESH_MS - 20_000) };
      return previous.data;
    }
    slot.lastMiss = Date.now();
    return [];
  }
  const data = catalogFromHub(result.data.results || []);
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

/** Copia ya guardada de producción. No llama a la red. */
export function readFleetSnapshot(): FleetCategory[] {
  const stored = storedFleet();
  if (stored) {
    if (Date.now() - stored.at >= FRESH_MS) scheduleRefresh();
    return stored.data;
  }
  scheduleRefresh();
  return [];
}

export function fleetNavLinks(catalog: FleetCategory[]) {
  return allVehicles(catalog).flatMap((vehicle) => {
    if (!vehicle.slug || !vehicle.categorySlug || !vehicle.name) return [];
    return [
      {
        name: vehicle.name,
        category: vehicle.category || "Flota",
        categorySlug: vehicle.categorySlug,
        href: `/es/vehiculos/${vehicle.categorySlug}/${vehicle.slug}/`,
      },
    ];
  });
}

async function readPublishedFleet(): Promise<FleetCategory[]> {
  const stored = storedFleet();
  if (stored) {
    if (Date.now() - stored.at >= FRESH_MS) scheduleRefresh();
    return stored.data;
  }
  const slot = fleetSlot();
  if (Date.now() - slot.lastMiss < MISS_COOLDOWN_MS) {
    scheduleRefresh();
    return [];
  }
  const data = await refreshFleet();
  if (!data.length) slot.lastMiss = Date.now();
  return data;
}

/** Catálogo de producción. Con copia local responde al instante y renueva en segundo plano. */
export const loadPublishedFleet = cache(readPublishedFleet);

/** Una lectura al arrancar el proceso, antes de atender visitas. */
export async function warmPublishedFleet() {
  try {
    await refreshFleet();
  } catch {
    /* si producción no responde, el sitio igual abre y reintenta después */
  }
}
