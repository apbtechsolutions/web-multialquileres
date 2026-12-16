"use client";

import Link from "next/link";
import { ChangeEvent, FormEvent, ReactNode, useEffect, useId, useMemo, useState } from "react";
import { registrationAgeError } from "@/lib/account/age";
import type { AccountProfile, AccountReservation } from "@/lib/account/types";
import { site, whatsappHref } from "@/lib/site";

type Tab = "entrar" | "registro";

const REMEMBER_EMAIL_KEY = "multialquileres.remember_email";

const COUNTRY_CODES = [
  { iso: "PA", code: "+507" },
  { iso: "CO", code: "+57" },
  { iso: "US", code: "+1" },
  { iso: "CR", code: "+506" },
  { iso: "MX", code: "+52" },
  { iso: "VE", code: "+58" },
  { iso: "ES", code: "+34" },
];

const inputClass =
  "box-border h-12 w-full min-w-0 max-w-full rounded-xl border border-line bg-white text-sm text-ink transition placeholder:text-[#98a2b3] focus:border-brand";

const LOGIN_INTRO =
  "Entra con tu cuenta o regístrate. Solo pueden crear cuenta las personas de 18 años o más, y las reservas hechas con el mismo correo aparecen al iniciar sesión.";
const REGISTER_INTRO =
  "La cuenta es para clientes que se registran en este sitio. Si ya reservaste, usa el mismo correo del conductor.";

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

function maskBirthDate(raw: string) {
  const nums = raw.replace(/\D/g, "").slice(0, 8);
  if (nums.length <= 2) return nums;
  if (nums.length <= 4) return `${nums.slice(0, 2)}/${nums.slice(2)}`;
  return `${nums.slice(0, 2)}/${nums.slice(2, 4)}/${nums.slice(4)}`;
}

function isoFromBirthText(value: string) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim());
  if (!match) return "";
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return "";
  return `${match[3]}-${match[2]}-${match[1]}`;
}

function birthTextFromIso(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return "";
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function composePhone(code: string, local: string) {
  const trimmed = local.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("+")) return trimmed;
  return `${code} ${digits(trimmed)}`;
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
  const [email, setEmail] = useState("");
  const [remember, setRemember] = useState(false);
  const [showRecovery, setShowRecovery] = useState(false);
  const limits = useMemo(() => {
    const today = new Date();
    return {
      max: isoDate(new Date(today.getFullYear() - 18, today.getMonth(), today.getDate())),
      min: isoDate(new Date(today.getFullYear() - 110, today.getMonth(), today.getDate())),
    };
  }, []);

  useEffect(() => {
    if (window.location.hash === "#registro") setTab("registro");
    const stored = window.localStorage.getItem(REMEMBER_EMAIL_KEY);
    if (stored) {
      setEmail(stored);
      setRemember(true);
    }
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
        remember,
      }),
    });
    const payload = await response.json().catch(() => null);
    setSubmitting(false);
    if (!response.ok || !payload?.ok) {
      setError(payload?.detail || "No pudimos iniciar sesión.");
      return;
    }
    if (remember) window.localStorage.setItem(REMEMBER_EMAIL_KEY, String(data.get("email") || "").trim().toLowerCase());
    else window.localStorage.removeItem(REMEMBER_EMAIL_KEY);
    window.location.assign("/es/iniciar-sesion/");
  }

  async function register(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const birthText = String(data.get("birth_text") || "");
    const birth = String(data.get("birth_date") || "") || isoFromBirthText(birthText);
    const ageError = birthText.trim() && !birth ? "La fecha de nacimiento no es válida. Usa dd/mm/aaaa." : registrationAgeError(birth);
    const phone = phoneError(composePhone(String(data.get("phone_code") || "+507"), String(data.get("phone") || "")), "El teléfono");
    const mobile = phoneError(composePhone(String(data.get("mobile_code") || "+507"), String(data.get("mobile") || "")), "El celular");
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
        phone: composePhone(String(data.get("phone_code") || "+507"), String(data.get("phone") || "")),
        mobile: composePhone(String(data.get("mobile_code") || "+507"), String(data.get("mobile") || "")),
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

  const recoveryHref = whatsappHref(
    email.trim()
      ? `Hola, olvidé la contraseña de mi cuenta. Mi correo es ${email.trim()}.`
      : "Hola, olvidé la contraseña de mi cuenta.",
  );

  return (
    <div className="mx-auto w-full min-w-0 max-w-3xl overflow-x-clip px-4 pt-4 pb-14">
      <section className="min-w-0 overflow-hidden rounded-[28px] bg-surface px-4 py-7 sm:px-8 sm:py-8">
        <p className="text-xs font-bold tracking-[0.16em] text-brand uppercase">Cuenta</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-brand-dark sm:text-4xl">
          {tab === "entrar" ? "Iniciar sesión" : "Registrarse"}
        </h1>
        <p className="mt-3 text-sm leading-6 text-muted">{tab === "entrar" ? LOGIN_INTRO : REGISTER_INTRO}</p>

        <div className="mt-6 min-w-0 overflow-hidden rounded-3xl border border-white bg-white px-4 py-5 shadow-[0_12px_40px_rgba(25,37,119,0.08)] sm:px-6 sm:py-6">
          <div className="mb-6 flex justify-center gap-2" role="tablist" aria-label="Cuenta">
            <TabButton
              id="entrar"
              selected={tab === "entrar"}
              onClick={() => {
                setTab("entrar");
                setError("");
              }}
            >
              Iniciar sesión
            </TabButton>
            <TabButton
              id="registro"
              selected={tab === "registro"}
              onClick={() => {
                setTab("registro");
                setError("");
                setShowRecovery(false);
              }}
            >
              Registrarse
            </TabButton>
          </div>

          {tab === "entrar" ? (
            <form onSubmit={enter} className="grid min-w-0 gap-4">
              <IconField label="Correo electrónico" name="email" type="email" autoComplete="username" placeholder="ejemplo@correo.com" icon={<MailIcon />} value={email} onChange={setEmail} />
              <PasswordField label="Contraseña" name="password" autoComplete="current-password" placeholder="Ingresa tu contraseña" />
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 text-sm">
                <label className="inline-flex cursor-pointer items-center gap-2 text-ink">
                  <input
                    name="remember"
                    type="checkbox"
                    checked={remember}
                    onChange={(event) => setRemember(event.target.checked)}
                    className="h-4 w-4 rounded border-line accent-brand"
                  />
                  Recordarme
                </label>
                <button type="button" className="font-semibold text-brand hover:underline" onClick={() => setShowRecovery((value) => !value)} aria-expanded={showRecovery}>
                  ¿Olvidaste tu contraseña?
                </button>
              </div>
              {showRecovery ? (
                <p className="rounded-xl bg-surface px-3 py-2 text-sm leading-6 text-muted">
                  El sitio todavía no restablece la contraseña solo. Escríbenos por{" "}
                  <a href={recoveryHref} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand hover:underline">
                    WhatsApp
                  </a>{" "}
                  o a {site.email} con el correo de tu cuenta y te ayudamos a entrar.
                </p>
              ) : null}
              {error ? <FormAlert>{error}</FormAlert> : null}
              <SubmitButton disabled={submitting}>{submitting ? "Entrando…" : "Iniciar sesión"}</SubmitButton>
            </form>
          ) : (
            <form onSubmit={register} className="grid min-w-0 gap-4">
              <div className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
                <IconField label="Nombre" name="first_name" autoComplete="given-name" placeholder="Tu nombre" icon={<UserIcon />} />
                <IconField label="Apellido" name="last_name" autoComplete="family-name" placeholder="Tu apellido" icon={<UserIcon />} />
                <div className="col-span-2 min-w-0 sm:col-span-1">
                  <BirthField value={birthDate} onChange={setBirthDate} min={limits.min} max={limits.max} />
                </div>
              </div>
              <IconField label="Correo electrónico" name="email" type="email" autoComplete="email" placeholder="ejemplo@correo.com" icon={<MailIcon />} />
              <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2">
                <PhoneField label="Teléfono" name="phone" codeName="phone_code" autoComplete="tel" />
                <PhoneField label="Celular" name="mobile" codeName="mobile_code" autoComplete="tel" />
              </div>
              <PasswordField label="Contraseña" name="password" autoComplete="new-password" placeholder="Ingresa tu contraseña" />
              <PasswordField label="Confirmar contraseña" name="password_confirm" autoComplete="new-password" placeholder="Confirma tu contraseña" />
              <label className="flex items-start gap-2 text-sm leading-6 text-ink">
                <input name="privacidad" type="checkbox" required className="mt-1 h-4 w-4 rounded border-line accent-brand" />
                <span>
                  Acepto la{" "}
                  <Link href="/es/politica-de-privacidad/" className="font-semibold text-brand hover:underline">
                    política de privacidad
                  </Link>{" "}
                  y que Grupo Cáceres guarde estos datos para gestionar mi cuenta y mis reservas.
                </span>
              </label>
              {error ? <FormAlert>{error}</FormAlert> : null}
              <SubmitButton disabled={submitting}>{submitting ? "Creando cuenta…" : "Crear cuenta"}</SubmitButton>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}

function TabButton({ id, selected, onClick, children }: { id?: string; selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      id={id}
      role="tab"
      aria-selected={selected}
      className={`cursor-pointer rounded-full px-5 py-2.5 text-sm font-semibold transition ${
        selected ? "bg-brand text-white shadow-sm" : "bg-white text-brand shadow-sm ring-1 ring-line hover:bg-surface"
      }`}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function FormAlert({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
      {children}
    </p>
  );
}

function SubmitButton({ disabled, children }: { disabled: boolean; children: ReactNode }) {
  return (
    <button
      type="submit"
      disabled={disabled}
      className="h-12 w-full cursor-pointer rounded-full bg-brand text-sm font-semibold text-white shadow-[0_10px_24px_rgba(55,75,211,0.28)] transition hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
    >
      {children}
    </button>
  );
}

function IconField({
  label,
  name,
  type = "text",
  autoComplete,
  placeholder,
  icon,
  value,
  onChange,
  min,
  max,
  hint,
}: {
  label: string;
  name: string;
  type?: string;
  autoComplete: string;
  placeholder?: string;
  icon: ReactNode;
  value?: string;
  onChange?: (value: string) => void;
  min?: string;
  max?: string;
  hint?: string;
}) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className="grid min-w-0 gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-brand-dark">
        {label}
      </label>
      <div className="relative min-w-0">
        <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[#7b8798]">{icon}</span>
        <input
          id={id}
          name={name}
          type={type}
          required
          autoComplete={autoComplete}
          placeholder={placeholder}
          min={min}
          max={max}
          aria-describedby={hintId}
          className={`${inputClass} pr-3.5 pl-11`}
          {...(onChange ? { value: value ?? "", onChange: (event: ChangeEvent<HTMLInputElement>) => onChange(event.target.value) } : {})}
        />
      </div>
      {hint ? (
        <p id={hintId} className="text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function BirthField({ value, onChange, min, max }: { value: string; onChange: (iso: string) => void; min: string; max: string }) {
  const id = useId();
  const hintId = `${id}-hint`;
  const [text, setText] = useState(() => birthTextFromIso(value));

  function commit(next: string) {
    const masked = maskBirthDate(next);
    setText(masked);
    onChange(isoFromBirthText(masked));
  }

  return (
    <div className="grid min-w-0 gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-brand-dark">
        Fecha de nacimiento
      </label>
      <div className="relative min-w-0 overflow-hidden">
        <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[#7b8798]">
          <CalendarIcon />
        </span>
        <input
          id={id}
          name="birth_text"
          inputMode="numeric"
          autoComplete="bday"
          required
          placeholder="dd/mm/aaaa"
          value={text}
          onChange={(event) => commit(event.target.value)}
          aria-describedby={hintId}
          className={`${inputClass} pr-12 pl-11`}
        />
        <input
          type="date"
          form="ma-calendario"
          min={min}
          max={max}
          value={value >= min && value <= max ? value : ""}
          tabIndex={-1}
          aria-label="Elegir fecha en el calendario"
          onChange={(event) => {
            onChange(event.target.value);
            setText(birthTextFromIso(event.target.value));
          }}
          className="absolute inset-y-0 right-0 h-full w-11 max-w-11 min-w-0 cursor-pointer opacity-0 [min-inline-size:0]"
        />
        <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-[#7b8798]">
          <CalendarIcon />
        </span>
      </div>
      <input type="hidden" name="birth_date" value={value} />
      <p id={hintId} className="text-xs text-muted">
        Tienes que tener 18 años o más.
      </p>
    </div>
  );
}

function PasswordField({ label, name, autoComplete, placeholder }: { label: string; name: string; autoComplete: string; placeholder: string }) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  return (
    <div className="grid min-w-0 gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-brand-dark">
        {label}
      </label>
      <div className="relative min-w-0">
        <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[#7b8798]">
          <LockIcon />
        </span>
        <input
          id={id}
          name={name}
          type={visible ? "text" : "password"}
          required
          minLength={8}
          autoComplete={autoComplete}
          placeholder={placeholder}
          className={`${inputClass} pr-12 pl-11`}
        />
        <button
          type="button"
          className="absolute inset-y-0 right-2 flex items-center rounded-full px-2 text-[#7b8798] hover:text-brand-dark"
          aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"}
          aria-pressed={visible}
          onClick={() => setVisible((value) => !value)}
        >
          {visible ? <EyeOffIcon /> : <EyeIcon />}
        </button>
      </div>
    </div>
  );
}

function PhoneField({ label, name, codeName, autoComplete }: { label: string; name: string; codeName: string; autoComplete: string }) {
  const id = useId();
  return (
    <div className="grid min-w-0 gap-1.5">
      <label htmlFor={id} className="text-sm font-semibold text-brand-dark">
        {label}
      </label>
      <div className="flex h-12 min-w-0 max-w-full items-center overflow-hidden rounded-xl border border-line bg-white focus-within:border-brand">
        <span className="pointer-events-none pl-3.5 text-[#7b8798]">
          <PhoneIcon />
        </span>
        <select
          name={codeName}
          aria-label={`Indicativo de ${label.toLowerCase()}`}
          defaultValue="+507"
          className="h-full max-w-[6.75rem] shrink-0 cursor-pointer border-0 bg-transparent pr-1 pl-1.5 text-sm font-medium text-brand-dark outline-none"
        >
          {COUNTRY_CODES.map((country) => (
            <option key={`${codeName}-${country.code}`} value={country.code}>
              {country.iso} {country.code}
            </option>
          ))}
        </select>
        <input
          id={id}
          name={name}
          type="tel"
          required
          inputMode="tel"
          autoComplete={autoComplete}
          placeholder="6000 0000"
          className="h-full min-w-0 flex-1 bg-transparent pr-3 text-sm text-ink outline-none placeholder:text-[#98a2b3]"
        />
      </div>
    </div>
  );
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

function MailIcon() {
  return (
    <Icon>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </Icon>
  );
}

function LockIcon() {
  return (
    <Icon>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </Icon>
  );
}

function EyeIcon() {
  return (
    <Icon>
      <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" />
      <circle cx="12" cy="12" r="2.5" />
    </Icon>
  );
}

function EyeOffIcon() {
  return (
    <Icon>
      <path d="M3 3l18 18" />
      <path d="M10.6 6.2A10.7 10.7 0 0 1 12 6c6.5 0 10 6 10 6a18.4 18.4 0 0 1-4.1 4.6" />
      <path d="M6.7 6.8C3.8 8.7 2 12 2 12s3.5 6 10 6c1.4 0 2.7-.3 3.8-.7" />
      <path d="M9.9 9.9a2.5 2.5 0 0 0 3.5 3.5" />
    </Icon>
  );
}

function UserIcon() {
  return (
    <Icon>
      <circle cx="12" cy="8" r="3.2" />
      <path d="M5 19c1.4-3 3.8-4.5 7-4.5S17.6 16 19 19" />
    </Icon>
  );
}

function CalendarIcon() {
  return (
    <Icon>
      <rect x="4" y="5" width="16" height="15" rx="2" />
      <path d="M8 3.5V7M16 3.5V7M4 10h16" />
    </Icon>
  );
}

function PhoneIcon() {
  return (
    <Icon>
      <path d="M6.5 3.5h3l1.5 3.5-2 1.2a12.5 12.5 0 0 0 6.8 6.8l1.2-2 3.5 1.5v3A1.5 1.5 0 0 1 19 19 15.5 15.5 0 0 1 5 5a1.5 1.5 0 0 1 1.5-1.5Z" />
    </Icon>
  );
}
