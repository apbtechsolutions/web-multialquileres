import { NextResponse } from "next/server";
import { catalogAvailability, vehicleAvailability } from "@/lib/hub360/availability";
import { bookingPayloadFromWeb, type WebTrip } from "@/lib/hub360/booking";
import { hub360Config } from "@/lib/hub360/config";

/**
 * Disponibilidad vía APBHUB360.
 * Un auto: { trip, vehiculo?: { slug, id } } → también devuelve la tarifa.
 * Varios: { trip, slugs: string[] } → solo disponible / no disponible, en una respuesta.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  if (!hub360Config().configured) {
    return NextResponse.json({ ok: false, code: "not_configured" }, { status: 503 });
  }

  const trip = ((body as { trip?: WebTrip }).trip || {}) as WebTrip;
  const mapped = bookingPayloadFromWeb({ trip });
  if (!mapped.start_datetime || !mapped.end_datetime) {
    return NextResponse.json(
      { ok: false, code: "missing_dates", detail: "Faltan fechas de entrega o devolución." },
      { status: 400 },
    );
  }

  const slugs = readSlugs(body);
  if (slugs) {
    if (!slugs.length) {
      return NextResponse.json({ ok: false, code: "missing_vehicle", detail: "Falta el vehículo." }, { status: 400 });
    }
    const rows = await catalogAvailability(trip, slugs);
    return NextResponse.json(
      { ok: true, results: rows },
      { headers: { "Cache-Control": "private, max-age=30" } },
    );
  }

  const vehiculo = (body as { vehiculo?: { slug?: string; id?: number | string } }).vehiculo;
  const single = bookingPayloadFromWeb({ trip, vehiculo });
  if (!single.slug && single.legacy_catalog_id == null && !single.vehicle_id) {
    return NextResponse.json(
      { ok: false, code: "missing_vehicle", detail: "Falta el vehículo." },
      { status: 400 },
    );
  }

  const result = await vehicleAvailability(trip, single.slug || "", vehiculo?.id);
  if (!result.ok) {
    return NextResponse.json(
      {
        ok: false,
        code: result.code,
        detail: result.detail,
        correlation_id: result.correlationId,
      },
      { status: result.status },
    );
  }

  return NextResponse.json({
    ok: true,
    available: result.payload.available,
    vehicle_id: result.payload.vehicle_id,
    pricing: result.payload.pricing,
    correlation_id: result.payload.correlation_id,
  });
}

function readSlugs(body: object) {
  const record = body as { slugs?: unknown; vehiculos?: unknown; vehiculo?: unknown };
  if (!Array.isArray(record.slugs) && !Array.isArray(record.vehiculos)) return null;
  if (record.vehiculo && !Array.isArray(record.slugs) && !Array.isArray(record.vehiculos)) return null;
  const source = Array.isArray(record.slugs) ? record.slugs : record.vehiculos;
  if (!Array.isArray(source)) return null;
  return source
    .map((item) => {
      if (typeof item === "string") return item;
      if (item && typeof item === "object" && "slug" in item) return String((item as { slug?: string }).slug || "");
      return "";
    })
    .filter(Boolean);
}
