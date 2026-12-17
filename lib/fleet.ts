import type { FleetCategory, Vehicle } from "@/types/content";

export function allVehicles(catalog: FleetCategory[]) {
  return catalog.flatMap((category) => category.vehicles);
}

function modelRank(vehicle: Vehicle) {
  return (vehicle.image ? 4 : 0) + (vehicle.fromPrice != null ? 2 : 0) + (vehicle.deposit != null ? 1 : 0);
}

/** Una ficha por modelo. El catálogo de /vehiculos lista cada unidad. */
export function uniqueModels(catalog: FleetCategory[]) {
  const byKey = new Map<string, Vehicle>();
  for (const vehicle of allVehicles(catalog)) {
    const key = `${vehicle.categorySlug}:${vehicle.slug}`;
    const current = byKey.get(key);
    if (!current || modelRank(vehicle) > modelRank(current)) byKey.set(key, vehicle);
  }
  return [...byKey.values()];
}

export function findCategory(catalog: FleetCategory[], slug: string) {
  return catalog.find((category) => category.slug === slug);
}

export function findVehicle(catalog: FleetCategory[], categorySlug: string, slug: string) {
  const matches = findCategory(catalog, categorySlug)?.vehicles.filter((vehicle) => vehicle.slug === slug) ?? [];
  return [...matches].sort((left, right) => modelRank(right) - modelRank(left))[0];
}

export function relatedVehicles(catalog: FleetCategory[], vehicle: Vehicle, limit = 3) {
  const seen = new Set<string>();
  const related: Vehicle[] = [];
  for (const item of findCategory(catalog, vehicle.categorySlug)?.vehicles ?? []) {
    if (item.slug === vehicle.slug || seen.has(item.slug)) continue;
    seen.add(item.slug);
    related.push(item);
    if (related.length >= limit) break;
  }
  return related;
}

export function vehiclePath(vehicle: Vehicle) {
  return `/es/vehiculos/${vehicle.categorySlug}/${vehicle.slug}/`;
}
