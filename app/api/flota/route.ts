import { NextResponse } from "next/server";
import { uniqueModels } from "@/lib/fleet";
import { loadPublishedFleet } from "@/lib/hub360/fleet";

export async function GET() {
  const vehicles = uniqueModels(await loadPublishedFleet()).map((vehicle) => ({
    slug: vehicle.slug,
    brand: vehicle.brand,
    model: vehicle.model,
    name: vehicle.name,
    category: vehicle.category,
    categorySlug: vehicle.categorySlug,
    passengers: vehicle.passengers,
    bigLuggage: vehicle.bigLuggage,
    transmission: vehicle.transmission,
    airConditioner: vehicle.airConditioner,
    image: vehicle.image,
  }));
  return NextResponse.json(
    { vehicles },
    { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=600" } },
  );
}
