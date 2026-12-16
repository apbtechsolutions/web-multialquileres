import type { FleetCategory, Vehicle } from "@/types/content";

export function allVehicles(catalog: FleetCategory[]) {
  return catalog.flatMap((category) => category.vehicles);
}

export function findCategory(catalog: FleetCategory[], slug: string) {
  return catalog.find((category) => category.slug === slug);
}

export function findVehicle(catalog: FleetCategory[], categorySlug: string, slug: string) {
  return findCategory(catalog, categorySlug)?.vehicles.find((vehicle) => vehicle.slug === slug);
}

export function relatedVehicles(catalog: FleetCategory[], vehicle: Vehicle, limit = 3) {
  return (
    findCategory(catalog, vehicle.categorySlug)?.vehicles.filter((item) => item.slug !== vehicle.slug).slice(0, limit) ??
    []
  );
}

export function vehiclePath(vehicle: Vehicle) {
  return `/es/vehiculos/${vehicle.categorySlug}/${vehicle.slug}/`;
}
