import { NextResponse } from "next/server";
import { accountErrorMessage } from "@/lib/account/errors";
import { readSessionToken, withoutSession, withSession } from "@/lib/account/session";
import type { AccountProfile } from "@/lib/account/types";
import { channelPath, hub360Fetch } from "@/lib/hub360/client";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ ok: false, detail: "La solicitud no es válida." }, { status: 400 });
  }
  const input = body as Record<string, unknown>;
  const result = await hub360Fetch<{ account: AccountProfile; token: string }>(channelPath("/accounts/login/"), {
    method: "POST",
    body: {
      email: String(input.email || ""),
      password: String(input.password || ""),
    },
  });
  if (!result.ok) {
    return NextResponse.json({ ok: false, detail: accountErrorMessage(result) }, { status: result.status });
  }
  const remember = input.remember === true;
  return withSession(NextResponse.json({ ok: true, account: result.data.account }), result.data.token, remember);
}

export async function GET() {
  const token = await readSessionToken();
  if (!token) {
    return NextResponse.json({ ok: false, detail: "Inicia sesión para ver tus reservas." }, { status: 401 });
  }
  const result = await hub360Fetch<{ account: AccountProfile }>(channelPath("/accounts/session/"), {
    headers: { "X-Customer-Token": token },
  });
  if (!result.ok) {
    const status = result.status === 401 ? 401 : result.status;
    return NextResponse.json({ ok: false, detail: accountErrorMessage(result) }, { status });
  }
  return NextResponse.json({ ok: true, account: result.data.account });
}

export async function DELETE() {
  return withoutSession(NextResponse.json({ ok: true }));
}
