"use client";

import { FormEvent, useState } from "react";

const DIAL_CODES = [
  { flag: "🇵🇦", dial: "+507", name: "Panamá" },
  { flag: "🇺🇸", dial: "+1", name: "Estados Unidos" },
  { flag: "🇨🇴", dial: "+57", name: "Colombia" },
  { flag: "🇨🇷", dial: "+506", name: "Costa Rica" },
  { flag: "🇪🇸", dial: "+34", name: "España" },
];

export function ContactForm() {
  const [error, setError] = useState("");
  const [dial, setDial] = useState("+507");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const nombre = String(data.get("nombre") || "").trim();
    const apellido = String(data.get("apellido") || "").trim();
    const email = String(data.get("email") || "").trim();
    const rawPhone = String(data.get("telefono") || "").trim();
    const mensaje = String(data.get("mensaje") || "").trim();
    if (data.get("consentimiento") !== "on") {
      setError("Necesitamos tu autorización para usar los datos de esta consulta.");
      return;
    }
    if (!nombre || !apellido || !email || !mensaje) {
      setError("Completa nombre, apellido, correo y mensaje.");
      return;
    }
    const telefono = rawPhone ? (rawPhone.startsWith("+") ? rawPhone : `${dial} ${rawPhone}`) : "";
    setError("");
    setSending(true);
    try {
      const response = await fetch("/api/contacto/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre,
          apellido,
          email,
          telefono,
          mensaje,
          consentimiento: true,
        }),
      });
      const payload = (await response.json().catch(() => null)) as { detail?: string } | null;
      if (!response.ok) {
        setError(payload?.detail || "No pudimos registrar tu autorización. Inténtalo de nuevo.");
        return;
      }
      form.reset();
      setDial("+507");
      setSent(true);
    } catch {
      setError("No pudimos registrar tu autorización. Revisa tu conexión e inténtalo de nuevo.");
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="rounded-[28px] border border-white bg-white p-5 shadow-[0_12px_40px_rgba(37,78,160,0.08)] sm:p-7">
      <div className="flex items-start gap-3">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand text-white">
          <ChatIcon />
        </span>
        <div>
          <h2 className="text-xl font-semibold text-brand-dark">Cuéntanos cómo podemos ayudarte</h2>
          <p className="mt-1 text-sm text-muted">Completa el formulario y envíanos tu consulta por correo.</p>
        </div>
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Field label="Nombre" name="nombre" required placeholder="Tu nombre" autoComplete="given-name" />
        <Field label="Apellido" name="apellido" required placeholder="Tu apellido" autoComplete="family-name" />
        <Field label="Correo electrónico" name="email" type="email" required placeholder="nombre@correo.com" autoComplete="email" />
        <label className="grid gap-1 text-sm font-medium">
          <span>
            Teléfono <span className="font-normal text-muted">(opcional)</span>
          </span>
          <span className="flex overflow-hidden rounded-xl border border-line bg-white focus-within:border-brand">
            <select
              aria-label="Código de país"
              value={dial}
              onChange={(event) => setDial(event.target.value)}
              className="border-r border-line bg-white px-2 text-sm font-normal"
            >
              {DIAL_CODES.map((item) => (
                <option key={item.dial} value={item.dial}>
                  {item.flag} {item.dial}
                </option>
              ))}
            </select>
            <input
              name="telefono"
              type="tel"
              inputMode="tel"
              placeholder="6000-0000"
              autoComplete="tel-national"
              className="min-w-0 flex-1 px-3 py-2.5 font-normal outline-none"
            />
          </span>
        </label>
      </div>
      <label className="mt-4 grid gap-1 text-sm font-medium">
        <span>
          Mensaje <span className="text-red-600">*</span>
        </span>
        <textarea
          name="mensaje"
          required
          rows={5}
          placeholder="Escribe aquí tu consulta..."
          className="rounded-xl border border-line px-3 py-2 font-normal"
        />
      </label>
      <label className="relative mt-4 flex items-start gap-2 text-sm">
        <input name="consentimiento" type="checkbox" required className="relative mt-1 h-4 w-4 shrink-0 accent-brand" />
        <span>Acepto que Grupo Cáceres use mis datos para responder esta solicitud.</span>
      </label>
      {error ? (
        <p role="alert" className="mt-3 text-sm font-medium text-red-700">
          {error}
        </p>
      ) : null}
      {sent ? (
        <p role="status" className="mt-4 text-sm font-medium text-brand-dark">
          Recibimos tu consulta y quedó registrada tu autorización para responderte por correo.
        </p>
      ) : null}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={sending}
          className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-3 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
        >
          <SendIcon />
          {sending ? "Enviando…" : "Enviar por correo"}
        </button>
        <p className="inline-flex items-center gap-1.5 text-xs text-muted">
          <LockIcon />
          Tu información está segura con nosotros.
        </p>
      </div>
    </form>
  );
}

function Field({
  label,
  name,
  type = "text",
  required = false,
  placeholder,
  autoComplete,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  placeholder: string;
  autoComplete: string;
}) {
  return (
    <label className="grid gap-1 text-sm font-medium">
      <span>
        {label} {required ? <span className="text-red-600">*</span> : null}
      </span>
      <input
        name={name}
        type={type}
        required={required}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className="rounded-xl border border-line px-3 py-2.5 font-normal"
      />
    </label>
  );
}

function ChatIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M6 16.5 4 20l4.2-1.4A8 8 0 1 0 6 16.5Z" strokeLinejoin="round" />
      <path d="M9 11h.01M12 11h.01M15 11h.01" strokeLinecap="round" />
    </svg>
  );
}

function SendIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m21 4-8 17-2.5-6.5L4 12 21 4z" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="6" y="10" width="12" height="9" rx="2" />
      <path d="M8.5 10V8a3.5 3.5 0 0 1 7 0v2" />
    </svg>
  );
}
