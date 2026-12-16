import { NextResponse } from "next/server";
import { accountErrorMessage } from "@/lib/account/errors";
import { readSessionToken } from "@/lib/account/session";
import type { AccountProfile, AccountReservation } from "@/lib/account/types";
import { channelPath, hub360Fetch } from "@/lib/hub360/client";

export async function GET() {
  const token = await readSessionToken();
  if (!token) {
    return NextResponse.json({ ok: false, detail: "Inicia sesión para ver tus reservas." }, { status: 401 });
  }
  const result = await hub360Fetch<{ account: AccountProfile; reservations: AccountReservation[] }>(
    channelPath("/accounts/reservations/"),
    { headers: { "X-Customer-Token": token } },
  );
  if (!result.ok) {
    const status = result.status === 401 ? 401 : result.status;
    return NextResponse.json({ ok: false, detail: accountErrorMessage(result) }, { status });
  }
  return NextResponse.json({
    ok: true,
    account: result.data.account,
    reservations: result.data.reservations,
  });
}
