import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export const SESSION_COOKIE = "ma_sesion";
export const ACCOUNT_FLAG_COOKIE = "ma_cuenta";
const MAX_AGE = 60 * 60 * 24 * 14;

export async function readSessionToken() {
  return (await cookies()).get(SESSION_COOKIE)?.value || "";
}

function cookieOptions(maxAge?: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    ...(maxAge == null ? {} : { maxAge }),
  };
}

export function withSession(response: NextResponse, token: string, remember = true) {
  const options = cookieOptions(remember ? MAX_AGE : undefined);
  response.cookies.set(SESSION_COOKIE, token, options);
  response.cookies.set(ACCOUNT_FLAG_COOKIE, "1", { ...options, httpOnly: false });
  return response;
}

export function withoutSession(response: NextResponse) {
  response.cookies.set(SESSION_COOKIE, "", cookieOptions(0));
  response.cookies.set(ACCOUNT_FLAG_COOKIE, "", { ...cookieOptions(0), httpOnly: false });
  return response;
}
