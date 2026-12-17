import { NextResponse } from "next/server";
import { bookingPayloadFromWeb } from "@/lib/hub360/booking";
import { channelPath, hub360Fetch } from "@/lib/hub360/client";
import { hub360Config } from "@/lib/hub360/config";

/**
 * Registra reserva oficial en APBHUB360 (Quote → accept).
 * Requiere APBHUB360_API_URL + APBHUB360_API_TOKEN. No cobra.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ ok: false, code: "invalid" }, { status: 400 });
  }

  if (!hub360Config().configured) {
    return NextResponse.json({ ok: false, code: "not_configured" }, { status: 503 });
  }

  const payload = body as {
    trip?: Record<string, string>;
    vehiculo?: { slug?: string; id?: number | string; name?: string } | null;
    conductor?: Record<string, string> | null;
    idempotency_key?: string;
  };

  const correlationId = globalThis.crypto?.randomUUID?.() || `res-${Date.now()}`;
  const idempotencyKey =
    payload.idempotency_key ||
    request.headers.get("idempotency-key") ||
    `reserva-${correlationId}`;

  const mapped = bookingPayloadFromWeb({
    trip: payload.trip || {},
    vehiculo: payload.vehiculo,
    conductor: payload.conductor,
    correlationId,
    externalReference: `WEB-RES-${correlationId.slice(0, 8)}`,
  });

  if (!mapped.start_datetime || !mapped.end_datetime) {
    return NextResponse.json(
      { ok: false, code: "missing_dates", detail: "Faltan fechas de entrega o devolución." },
      { status: 400 },
    );
  }
  if (!mapped.customer?.first_name || !mapped.customer?.document_number) {
    return NextResponse.json(
      { ok: false, code: "missing_driver", detail: "Nombre y documento del conductor son obligatorios." },
      { status: 400 },
    );
  }
  if (!mapped.slug && mapped.legacy_catalog_id == null && !mapped.vehicle_id) {
    return NextResponse.json(
      { ok: false, code: "missing_vehicle", detail: "Falta el vehículo." },
      { status: 400 },
    );
  }

  const cfg = hub360Config();
  const path = cfg.bookingPath.startsWith("http")
    ? cfg.bookingPath
    : cfg.bookingPath.startsWith("/")
      ? cfg.bookingPath
      : channelPath("/reservations/");

  const result = await hub360Fetch<Record<string, unknown>>(path, {
    method: "POST",
    body: mapped,
    idempotencyKey,
    correlationId,
  });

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

  return NextResponse.json(
    {
      ok: true,
      reservation: result.data,
      reservation_number: result.data.reservation_number,
      correlation_id: result.correlationId,
    },
    { status: 201 },
  );
}
