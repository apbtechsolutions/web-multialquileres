"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { registrationAgeError } from "@/lib/account/age";
import type { AccountProfile, AccountReservation } from "@/lib/account/types";

type Tab = "entrar" | "registro";

const fieldClass = "rounded-lg border border-line px-3 py-2";

function digits(value: string) {
  return value.replace(/\D/g, "");
}

function phoneError(value: string, label: string) {
  if (!value.trim()) return `${label} es obligatorio.`;
  const count = digits(value).length;
  if (count < 7 || count > 15) return `${label} debe tener entre 7 y 15 dígitos.`;
  return "";
}

function formatWhen(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("es-PA", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "America/Panama",
  }).format(date);
}

function isoDate(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function AccountAccess({ signedIn, startOnRegister = false }: { signedIn: boolean; startOnRegister?: boolean }) {
  const [tab, setTab] = useState<Tab>(startOnRegister ? "registro" : "entrar");
  const [account, setAccount] = useState<AccountProfile | null>(null);
  const [reservations, setReservations] = useState<AccountReservation[] | null>(null);
  const [loading, setLoading] = useState(signedIn);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [birthDate, setBirthDate] = useState("");
  const limits = useMemo(() => {
    const today = new Date();
    return {
      max: isoDate(new Date(today.getFullYear() - 18, today.getMonth(), today.getDate())),
      min: isoDate(new Date(today.getFullYear() - 110, today.getMonth(), today.getDate())),
    };
  }, []);

  useEffect(() => {
    if (window.location.hash === "#registro") setTab("registro");
  }, []);

  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    async function load() {
      const response = await fetch("/api/cuenta/reservas/");
      const payload = await response.json().catch(() => null);
      if (cancelled) return;
      if (!response.ok || !payload?.ok) {
        setAccount(null);
        setReservations(null);
        setLoading(false);
        if (response.status !== 401) {
          setError(payload?.detail || "No pudimos consultar tus reservas.");
        }
        return;
      }
      setAccount(payload.account);
      setReservations(payload.reservations || []);
      setLoading(false);
    }
    load().catch(() => {
      if (!cancelled) {
        setLoading(false);
        setError("No pudimos consultar tus reservas.");
      }
    });
    return () => {
      cancelled = true;
    };
  }, [signedIn]);

  async function enter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError("");
    setSubmitting(true);
    const response = await fetch("/api/cuenta/sesion/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: String(data.get("email") || ""),
        password: String(data.get("password") || ""),
      }),
    });
    const payload = await response.json().catch(() => null);
    setSubmitting(false);
    if (!response.ok || !payload?.ok) {
      setError(payload?.detail || "No pudimos iniciar sesión.");
      return;
    }
    window.location.assign("/es/iniciar-sesion/");
  }

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const birth = String(data.get("birth_date") || "");
    const ageError = registrationAgeError(birth);
    const phone = phoneError(String(data.get("phone") || ""), "El teléfono");
    const mobile = phoneError(String(data.get("mobile") || ""), "El celular");
    const password = String(data.get("password") || "");
    const confirm = String(data.get("password_confirm") || "");
    if (!String(data.get("first_name") || "").trim() || !String(data.get("last_name") || "").trim()) {
      setError("Nombre y apellido son obligatorios.");
      return;
    }
    if (ageError || phone || mobile) {
      setError(ageError || phone || mobile);
      return;
    }
    if (password.length < 8) {
      setError("La contraseña debe tener al menos 8 caracteres.");
      return;
    }
    if (password !== confirm) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    if (data.get("privacidad") !== "on") {
      setError("Para crear la cuenta hay que aceptar la política de privacidad.");
      return;
    }
    setError("");
    setSubmitting(true);
    const response = await fetch("/api/cuenta/registro/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        first_name: String(data.get("first_name") || ""),
        last_name: String(data.get("last_name") || ""),
        birth_date: birth,
        email: String(data.get("email") || ""),
        phone: String(data.get("phone") || ""),
        mobile: String(data.get("mobile") || ""),
        password,
      }),
    });
    const payload = await response.json().catch(() => null);
    setSubmitting(false);
    if (!response.ok || !payload?.ok) {
      setError(payload?.detail || "No pudimos crear la cuenta.");
      return;
    }
    window.location.assign("/es/iniciar-sesion/");
  }

  async function logout() {
    await fetch("/api/cuenta/sesion/", { method: "DELETE" });
    window.location.assign("/es/iniciar-sesion/");
  }

  if (loading) {
    return <p className="mx-auto max-w-3xl px-4 py-10 text-sm">Cargando tus reservas…</p>;
  }

  if (account && reservations) {
    const name = [account.first_name, account.last_name].filter(Boolean).join(" ");
    return (
      <div className="mx-auto grid max-w-3xl gap-4 px-4 py-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm">
            Sesión de <span className="font-semibold">{name || account.email}</span>
          </p>
          <button type="button" className="rounded-full border border-line px-4 py-2 text-sm font-semibold" onClick={logout}>
            Cerrar sesión
          </button>
        </div>
        {reservations.length === 0 ? (
          <p className="rounded-2xl border border-line bg-white p-5 text-sm leading-7">
            Aún no hay reservas con este correo. Si acabas de reservar, entra con el mismo correo del conductor y la reserva aparecerá aquí.
          </p>
        ) : (
          <ul className="grid gap-4">
            {reservations.map((reservation) => (
              <li key={reservation.id} className="rounded-2xl border border-line bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-brand">{reservation.reservation_number}</p>
                    <h2 className="text-xl font-semibold text-brand-dark">{reservation.vehicle_name || "Vehículo"}</h2>
                    {reservation.vehicle_plate ? <p className="text-sm text-muted">Placa {reservation.vehicle_plate}</p> : null}
                  </div>
                  <p
                    className={`rounded-full px-3 py-1 text-sm font-semibold ${
                      reservation.active ? "bg-emerald-100 text-emerald-900" : "bg-surface text-brand-dark"
                    }`}
                  >
                    {reservation.active ? "Activa" : reservation.status_label}
                  </p>
                </div>
                <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="font-medium">Entrega</dt>
                    <dd>
                      {formatWhen(reservation.start_datetime)}
                      {reservation.pickup_branch ? ` · ${reservation.pickup_branch}` : ""}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium">Devolución</dt>
                    <dd>
                      {formatWhen(reservation.end_datetime)}
                      {reservation.return_branch ? ` · ${reservation.return_branch}` : ""}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium">Total estimado</dt>
                    <dd>
                      {reservation.currency} {reservation.estimated_total}
                    </dd>
                  </div>
                </dl>
                <div className="mt-4">
                  <h3 className="text-sm font-semibold">Gestión de la reserva</h3>
                  {reservation.updates.length === 0 ? (
                    <p className="mt-1 text-sm text-muted">No hay novedades nuevas en la gestión de esta reserva.</p>
                  ) : (
                    <ul className="mt-2 grid gap-2">
                      {reservation.updates.map((update) => (
                        <li key={`${update.at}-${update.message}`} className="text-sm">
                          <span className="text-muted">{formatWhen(update.at)}. </span>
                          {update.message}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        {error ? (
          <p role="alert" className="text-sm font-medium text-red-700">
            {error}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="mx-auto grid max-w-xl gap-4 px-4 py-10">
      <div className="flex gap-2" role="tablist" aria-label="Cuenta">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "entrar"}
          className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === "entrar" ? "bg-brand text-white" : "border border-line"}`}
          onClick={() => {
            setTab("entrar");
            setError("");
          }}
        >
          Iniciar sesión
        </button>
        <button
          type="button"
          id="registro"
          role="tab"
          aria-selected={tab === "registro"}
          className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === "registro" ? "bg-brand text-white" : "border border-line"}`}
          onClick={() => {
            setTab("registro");
            setError("");
          }}
        >
          Registrarse
        </button>
      </div>
      {error ? (
        <p role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      ) : null}
      {tab === "entrar" ? (
        <form onSubmit={enter} className="grid gap-4 rounded-2xl border border-line bg-white p-5">
          <label className="grid gap-1 text-sm font-medium">
            Correo
            <input name="email" type="email" required autoComplete="email" className={fieldClass} />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Contraseña
            <input name="password" type="password" required autoComplete="current-password" minLength={8} className={fieldClass} />
          </label>
          <button type="submit" className="rounded-full bg-brand px-5 py-3 font-semibold text-white" disabled={submitting}>
            {submitting ? "Entrando…" : "Iniciar sesión"}
          </button>
        </form>
      ) : (
        <form onSubmit={register} className="grid gap-4 rounded-2xl border border-line bg-white p-5">
          <p className="text-sm leading-6 text-muted">
            La cuenta es para clientes que se registran en este sitio. Si ya reservaste, usa el mismo correo del conductor.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-medium">
              Nombre
              <input name="first_name" required autoComplete="given-name" className={fieldClass} />
            </label>
            <label className="grid gap-1 text-sm font-medium">
              Apellido
              <input name="last_name" required autoComplete="family-name" className={fieldClass} />
            </label>
          </div>
          <label className="grid gap-1 text-sm font-medium">
            Fecha de nacimiento
            <input
              name="birth_date"
              type="date"
              required
              min={limits.min}
              max={limits.max}
              value={birthDate}
              onChange={(event) => setBirthDate(event.target.value)}
              className={fieldClass}
            />
            <span className="font-normal text-muted">Tienes que tener 18 años o más.</span>
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Correo
            <input name="email" type="email" required autoComplete="email" className={fieldClass} />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1 text-sm font-medium">
              Teléfono
              <input name="phone" type="tel" required autoComplete="tel" className={fieldClass} />
            </label>
            <label className="grid gap-1 text-sm font-medium">
              Celular
              <input name="mobile" type="tel" required autoComplete="tel" className={fieldClass} />
            </label>
          </div>
          <label className="grid gap-1 text-sm font-medium">
            Contraseña
            <input name="password" type="password" required autoComplete="new-password" minLength={8} className={fieldClass} />
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Confirmar contraseña
            <input name="password_confirm" type="password" required autoComplete="new-password" minLength={8} className={fieldClass} />
          </label>
          <label className="flex items-start gap-2 text-sm">
            <input name="privacidad" type="checkbox" required className="mt-1" />
            <span>
              Acepto la{" "}
              <Link href="/es/politica-de-privacidad/" className="text-brand hover:underline">
                política de privacidad
              </Link>{" "}
              y que Grupo Cáceres guarde estos datos para gestionar mi cuenta y mis reservas.
            </span>
          </label>
          <button type="submit" className="rounded-full bg-brand px-5 py-3 font-semibold text-white" disabled={submitting}>
            {submitting ? "Creando cuenta…" : "Crear cuenta"}
          </button>
        </form>
      )}
    </div>
  );
}
