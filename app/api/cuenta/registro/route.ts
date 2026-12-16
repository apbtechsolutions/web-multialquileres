import { NextResponse } from "next/server";
import { accountErrorMessage } from "@/lib/account/errors";
import { withSession } from "@/lib/account/session";
import type { AccountProfile } from "@/lib/account/types";
import { channelPath, hub360Fetch } from "@/lib/hub360/client";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ ok: false, detail: "La solicitud no es válida." }, { status: 400 });
  }
  const input = body as Record<string, unknown>;
  const result = await hub360Fetch<{ account: AccountProfile; token: string }>(channelPath("/accounts/register/"), {
    method: "POST",
    body: {
      first_name: String(input.first_name || ""),
      last_name: String(input.last_name || ""),
      birth_date: String(input.birth_date || ""),
      email: String(input.email || ""),
      phone: String(input.phone || ""),
      mobile: String(input.mobile || ""),
      password: String(input.password || ""),
    },
  });
  if (!result.ok) {
    return NextResponse.json({ ok: false, detail: accountErrorMessage(result) }, { status: result.status });
  }
  return withSession(NextResponse.json({ ok: true, account: result.data.account }), result.data.token);
}
