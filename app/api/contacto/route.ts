import { NextResponse } from "next/server";
import { channelPath, hub360Fetch } from "@/lib/hub360/client";

type InquiryResult = {
  id: string;
  consent_accepted: boolean;
  consent_purpose: string;
  email_sent: boolean;
};

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ ok: false, detail: "La solicitud no es válida." }, { status: 400 });
  }
  const input = body as Record<string, unknown>;
  if (input.consentimiento !== true) {
    return NextResponse.json(
      { ok: false, detail: "Necesitamos tu autorización para usar los datos de esta consulta." },
      { status: 400 },
    );
  }

  const result = await hub360Fetch<InquiryResult>(channelPath("/contact-inquiries/"), {
    method: "POST",
    body: {
      first_name: String(input.nombre || ""),
      last_name: String(input.apellido || ""),
      email: String(input.email || ""),
      phone: String(input.telefono || ""),
      message: String(input.mensaje || ""),
      consent: true,
    },
    idempotencyKey: globalThis.crypto?.randomUUID?.() || `contacto-${Date.now()}`,
  });

  if (!result.ok) {
    const detail =
      result.code === "not_configured"
        ? "El registro de autorizaciones no está disponible en este momento."
        : result.detail || "No pudimos registrar tu autorización.";
    return NextResponse.json({ ok: false, detail }, { status: result.status === 503 ? 503 : result.status });
  }

  return NextResponse.json(
    {
      ok: true,
      id: result.data.id,
      consent_accepted: result.data.consent_accepted,
      email_sent: result.data.email_sent,
    },
    { status: 201 },
  );
}
