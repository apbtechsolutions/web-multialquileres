import type { Hub360Error } from "@/lib/hub360/client";

const SAFE_CODES = new Set([
  "invalid_credentials",
  "invalid_session",
  "email_taken",
  "not_web_customer",
  "underage",
  "missing_field",
  "invalid_phone",
  "invalid_email",
  "invalid_birth_date",
  "weak_password",
  "birth_date_mismatch",
  "invalid_field",
]);

export function accountErrorMessage(result: Hub360Error): string {
  if (SAFE_CODES.has(result.code) && result.detail) return result.detail;
  if (
    (result.status === 400 || result.status === 409) &&
    result.detail &&
    !/api key|traceback|exception/i.test(result.detail)
  ) {
    return result.detail;
  }
  if (result.status === 404) {
    return "La cuenta todavía no está disponible. Inténtalo más tarde.";
  }
  return "No pudimos conectar con las reservas. Inténtalo de nuevo en unos minutos.";
}
