import { cache } from "react";
import { after } from "next/server";
import { hub360Config } from "@/lib/hub360/config";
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
const STALE_MS = 15 * 60_000;

type FleetMemory = { at: number; data: FleetCategory[] };

const fleetGlobal = globalThis as typeof globalThis & {
  __maFleet?: { memory: FleetMemory | null; inflight: Promise<FleetCategory[]> | null };
};

function fleetSlot() {
  if (!fleetGlobal.__maFleet) fleetGlobal.__maFleet = { memory: null, inflight: null };
  return fleetGlobal.__maFleet;
}

async function pullFleet(): Promise<FleetCategory[]> {
  const slot = fleetSlot();
  if (!hub360Config().configured) return slot.memory?.data ?? [];
  const result = await hub360Fetch<{ results?: HubVehicle[] }>(channelPath("/vehicles/"), {
    revalidate: 60,
    timeoutMs: 7000,
  });
  if (!result.ok) {
    if (slot.memory) {
      slot.memory = { data: slot.memory.data, at: Date.now() - (FRESH_MS - 20_000) };
      return slot.memory.data;
    }
    return [];
  }
  const data = catalogFromHub(result.data.results || []);
  slot.memory = { at: Date.now(), data };
  return data;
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

async function readPublishedFleet(): Promise<FleetCategory[]> {
  const slot = fleetSlot();
  const now = Date.now();
  if (slot.memory && now - slot.memory.at < FRESH_MS) return slot.memory.data;
  if (slot.memory && now - slot.memory.at < STALE_MS) {
    after(() => {
      void refreshFleet();
    });
    return slot.memory.data;
  }
  return refreshFleet();
}

/** Catálogo público. La clave se queda en el servidor; la respuesta se reutiliza un minuto. */
export const loadPublishedFleet = cache(readPublishedFleet);
