"use client";

import { FormEvent, useEffect, useState } from "react";
import { branches } from "@/data/branches";
import { whatsappComposeHref, whatsappHref } from "@/lib/site";
import type { Vehicle } from "@/types/content";

type RequestFormProps = {
  intent: "cotizacion" | "contacto" | "corporativo";
  vehicles?: Vehicle[];
  defaultVehicle?: string;
  defaults?: Record<string, string>;
};

type OfficialPrice = {
  daily_rate?: string;
  days?: number;
  total?: string;
  currency?: string;
  rate_source?: string;
};

type LiveQuote = {
  status: "idle" | "checking" | "available" | "unavailable" | "error";
  detail: string;
  pricing: OfficialPrice | null;
};

const consent =
  "Acepto que Grupo Cáceres procese mi información de contacto con el fin de contactar conmigo con fines comerciales para presentar ofertas publicitarias. Grupo Cáceres guardará mis datos personales durante el tiempo necesario, que será inferior a 2 años de inactividad. Puedo ejercer mis derechos de titular de los datos en cualquier momento, tales como solicitar el acceso y la eliminación de la información.";

const idleLive: LiveQuote = { status: "idle", detail: "", pricing: null };

function tripIsOrdered(desde: string, horaDesde: string, hasta: string, horaHasta: string) {
  if (!desde || !hasta) return false;
  if (hasta > desde) return true;
  if (hasta < desde) return false;
  return horaHasta > horaDesde;
}

function priceText(pricing: OfficialPrice) {
  const currency = pricing.currency || "USD";
  const source =
    pricing.rate_source === "vehicle"
      ? "No hay tarifa web para este modelo. Se usa la tarifa del vehículo."
      : pricing.rate_source === "rate_plan"
        ? "Tarifa web confirmada."
        : "Tarifa confirmada en APBHUB360.";
  return `${source} ${currency} ${pricing.daily_rate || "—"} por día · ${pricing.days ?? "—"} días · total ${currency} ${pricing.total || "—"}.`;
}

export function RequestForm({ intent, vehicles = [], defaultVehicle = "", defaults = {} }: RequestFormProps) {
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [readyLink, setReadyLink] = useState("");
  const [sending, setSending] = useState<"" | "correo" | "whatsapp">("");
  const [vehiculo, setVehiculo] = useState(defaultVehicle);
  const [entrega, setEntrega] = useState(defaults.entrega || "oficina-via-veneto");
  const [devolucion, setDevolucion] = useState(defaults.devolucion || defaults.entrega || "oficina-via-veneto");
  const [desde, setDesde] = useState(defaults.desde || "");
  const [hasta, setHasta] = useState(defaults.hasta || "");
  const [horaDesde, setHoraDesde] = useState(defaults.horaDesde || "09:00");
  const [horaHasta, setHoraHasta] = useState(defaults.horaHasta || "09:00");
  const [live, setLive] = useState<LiveQuote>(idleLive);

  useEffect(() => {
    if (intent !== "cotizacion") return;
    if (!vehiculo || !entrega || !devolucion || !desde || !hasta || !horaDesde || !horaHasta) {
      setLive(idleLive);
      return;
    }
    if (!tripIsOrdered(desde, horaDesde, hasta, horaHasta)) {
      setLive({
        status: "error",
        detail: "La devolución tiene que ser posterior a la entrega.",
        pricing: null,
      });
      return;
    }
    const vehicle = vehicles.find((item) => item.slug === vehiculo);
    if (!vehicle) {
      setLive(idleLive);
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setLive({ status: "checking", detail: "Consultando disponibilidad y tarifa…", pricing: null });
      void fetch("/api/disponibilidad/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          trip: { entrega, devolucion, desde, hasta, horaDesde, horaHasta, vehiculo },
          vehiculo: { slug: vehicle.slug, name: vehicle.name },
        }),
      })
        .then(async (response) => {
          const payload = (await response.json().catch(() => null)) as {
            ok?: boolean;
            available?: boolean;
            pricing?: OfficialPrice | null;
            detail?: string;
          } | null;
          if (!response.ok || !payload?.ok) {
            setLive({
              status: "error",
              detail: payload?.detail || "No pudimos consultar APBHUB360. Inténtalo de nuevo.",
              pricing: null,
            });
            return;
          }
          if (!payload.available || !payload.pricing) {
            setLive({
              status: "unavailable",
              detail: "No hay disponibilidad para esas fechas con este modelo.",
              pricing: null,
            });
            return;
          }
          setLive({ status: "available", detail: priceText(payload.pricing), pricing: payload.pricing });
        })
        .catch((reason: unknown) => {
          if (reason instanceof DOMException && reason.name === "AbortError") return;
          setLive({ status: "error", detail: "No pudimos consultar APBHUB360. Inténtalo de nuevo.", pricing: null });
        });
    }, 200);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [intent, vehiculo, entrega, devolucion, desde, hasta, horaDesde, horaHasta, vehicles]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const nombre = String(data.get("nombre") || "").trim();
    const email = String(data.get("email") || "").trim();
    const telefono = String(data.get("telefono") || "").trim();
    const mensaje = String(data.get("mensaje") || "").trim();
    const human = data.get("humano") === "on";
    const accepted = intent === "cotizacion" ? human : data.get("consentimiento") === "on";
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const canal = submitter instanceof HTMLButtonElement && submitter.value === "whatsapp" ? "whatsapp" : "correo";

    if (!accepted) {
      setError(intent === "cotizacion" ? "Confirma que no eres un robot." : "Necesitamos tu autorización para usar los datos de esta solicitud.");
      setReadyLink("");
      setSuccess("");
      return;
    }
    if (intent === "cotizacion" && !tripIsOrdered(desde, horaDesde, hasta, horaHasta)) {
      setError("La devolución tiene que ser posterior a la entrega.");
      setSuccess("");
      return;
    }
    if (intent === "cotizacion" && live.status !== "available") {
      setError(live.detail || "Espera la confirmación de disponibilidad y tarifa antes de enviar.");
      setSuccess("");
      return;
    }

    const entregaBranch = branches.find((branch) => branch.slug === (intent === "cotizacion" ? entrega : String(data.get("entrega") || "")));
    const devolucionBranch = branches.find((branch) => branch.slug === (intent === "cotizacion" ? devolucion : String(data.get("devolucion") || "")));
    const vehicle = vehicles.find((item) => item.slug === (intent === "cotizacion" ? vehiculo : String(data.get("vehiculo") || "")));
    const empresa = String(data.get("empresa") || "").trim();
    const lines = [
      intent === "corporativo"
        ? "Solicitud de renta corporativa — Multialquileres Panamá"
        : intent === "contacto"
          ? "Mensaje de contacto — Multialquileres Panamá"
          : "Cotización — Multialquileres Panamá",
      `Nombre: ${nombre}`,
      empresa ? `Empresa: ${empresa}` : "",
      `Correo: ${email}`,
      `Teléfono: ${telefono}`,
      vehicle ? `Vehículo: ${vehicle.name}` : "",
      entregaBranch ? `Entrega: ${entregaBranch.name}` : "",
      devolucionBranch ? `Devolución: ${devolucionBranch.name}` : "",
      intent === "cotizacion" && desde ? `Desde: ${desde} ${horaDesde}` : "",
      intent === "cotizacion" && hasta ? `Hasta: ${hasta} ${horaHasta}` : "",
      live.pricing?.daily_rate ? `Tarifa por día: USD ${live.pricing.daily_rate}` : "",
      live.pricing?.total ? `Total de referencia: USD ${live.pricing.total}` : "",
      mensaje ? `Mensaje: ${mensaje}` : "",
      "El equipo continúa la gestión. Esta cotización no cobra.",
    ].filter(Boolean);
    const summary = lines.join("\n");

    if (intent !== "cotizacion") {
      setError("");
      setSuccess("");
      setReadyLink(whatsappHref(summary));
      return;
    }

    const popup = canal === "whatsapp" ? window.open("", "_blank") : null;
    setSending(canal);
    setError("");
    setSuccess("");
    setReadyLink("");
    try {
      const [firstName, ...rest] = nombre.split(/\s+/);
      const response = await fetch("/api/cotizaciones/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trip: { entrega, devolucion, desde, hasta, horaDesde, horaHasta, vehiculo },
          vehiculo: vehicle ? { slug: vehicle.slug, name: vehicle.name } : undefined,
          notes: mensaje,
          deliver_email: canal === "correo",
          deliver_whatsapp: canal === "whatsapp",
          idempotency_key: crypto.randomUUID(),
          conductor: {
            nombre: firstName || nombre,
            apellido: rest.join(" ") || nombre,
            email,
            telefono,
            documentoTipo: "Cédula",
            documento: telefono || email,
          },
        }),
      });
      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        detail?: string;
        email_sent?: boolean;
        quote?: { quote_number?: string; daily_rate?: string; total?: string };
      } | null;
      if (!response.ok || !payload?.ok) {
        popup?.close();
        setError(payload?.detail || "No se pudo registrar la cotización. Inténtalo de nuevo.");
        return;
      }
      const quoteNo = payload.quote?.quote_number ? ` ${payload.quote.quote_number}` : "";
      if (canal === "whatsapp") {
        const href = whatsappComposeHref(summary);
        if (popup) popup.location.href = href;
        else setReadyLink(href);
        setSuccess(`Registramos la cotización${quoteNo}. WhatsApp abre el resumen para que lo envíes.`);
        return;
      }
      if (payload.email_sent) {
        setSuccess(`Enviamos la cotización${quoteNo} a ${email}. El equipo ya la tiene.`);
        return;
      }
      window.location.href = `mailto:${email}?subject=${encodeURIComponent(`Cotización${quoteNo} — Multialquileres`)}&body=${encodeURIComponent(summary)}`;
      setSuccess(`Registramos la cotización${quoteNo}. Abrimos tu correo para que te envíes el resumen. El equipo ya la tiene.`);
    } catch {
      popup?.close();
      setError("No se pudo registrar la cotización. Inténtalo de nuevo.");
    } finally {
      setSending("");
    }
  }

  const canSend = intent !== "cotizacion" || (live.status === "available" && sending === "");

  return (
    <form onSubmit={onSubmit} className="grid gap-4 rounded-2xl border border-line bg-white p-5">
      {intent === "corporativo" ? <Field label="Empresa" name="empresa" required /> : null}
      <Field label="Nombre" name="nombre" required autoComplete="name" />
      <Field label="Correo" name="email" type="email" required autoComplete="email" />
      <Field label="Teléfono" name="telefono" type="tel" required autoComplete="tel" />
      {intent !== "contacto" ? (
        <label className="grid gap-1 text-sm font-medium">
          Vehículo
          <select
            name="vehiculo"
            required={intent === "cotizacion"}
            value={intent === "cotizacion" ? vehiculo : undefined}
            defaultValue={intent === "cotizacion" ? undefined : defaultVehicle}
            onChange={intent === "cotizacion" ? (event) => setVehiculo(event.target.value) : undefined}
            className="rounded-lg border border-line px-3 py-2"
          >
            <option value="">{intent === "cotizacion" ? "Elige un modelo" : "Sin modelo definido"}</option>
            {vehicles.map((vehicle) => (
              <option key={vehicle.slug} value={vehicle.slug}>
                {vehicle.name}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {intent === "cotizacion" ? (
        <>
          <PlaceSelect label="Lugar de entrega" name="entrega" value={entrega} onChange={setEntrega} />
          <PlaceSelect label="Lugar de devolución" name="devolucion" value={devolucion} onChange={setDevolucion} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Fecha de entrega" name="desde" type="date" required value={desde} onChange={setDesde} />
            <Field label="Hora de entrega" name="horaDesde" type="time" required value={horaDesde} onChange={setHoraDesde} />
            <Field label="Fecha de devolución" name="hasta" type="date" required value={hasta} onChange={setHasta} />
            <Field label="Hora de devolución" name="horaHasta" type="time" required value={horaHasta} onChange={setHoraHasta} />
          </div>
          <p role="status" className={`text-sm ${live.status === "unavailable" || live.status === "error" ? "font-medium text-red-700" : "text-ink"}`}>
            {live.status === "idle"
              ? "Elige el modelo y completa lugar, fechas y horas para ver disponibilidad y tarifa."
              : live.detail}
          </p>
        </>
      ) : null}
      <label className="grid gap-1 text-sm font-medium">
        Mensaje
        <textarea name="mensaje" rows={4} className="rounded-lg border border-line px-3 py-2" />
      </label>
      {intent === "cotizacion" ? (
        <>
          <label className="flex w-fit items-center gap-3 rounded-md border border-[#d3d3d3] bg-[#f9f9f9] px-3 py-2.5 shadow-sm">
            <input name="humano" type="checkbox" required className="h-7 w-7" />
            <span className="text-sm">No soy un robot</span>
          </label>
          <p className="text-xs leading-relaxed text-ink">{consent}</p>
        </>
      ) : (
        <label className="flex items-start gap-2 text-sm">
          <input name="consentimiento" type="checkbox" required className="mt-1" />
          <span>Acepto que Grupo Cáceres procese mi información de contacto para responder esta solicitud. Puedo pedir acceso o eliminación de mis datos.</span>
        </label>
      )}
      {error ? (
        <p role="alert" className="text-sm font-medium text-red-700">
          {error}
        </p>
      ) : null}
      {success ? (
        <p role="status" className="text-sm font-medium text-emerald-800">
          {success}
        </p>
      ) : null}
      {intent === "cotizacion" ? (
        <div className="grid gap-2 sm:grid-cols-2">
          <button
            type="submit"
            name="canal"
            value="correo"
            disabled={!canSend}
            className="rounded-full bg-brand px-4 py-3 font-semibold text-white hover:bg-brand-dark disabled:cursor-not-allowed disabled:opacity-60"
          >
            {sending === "correo" ? "Enviando…" : "Enviar por correo"}
          </button>
          <button
            type="submit"
            name="canal"
            value="whatsapp"
            disabled={!canSend}
            className="rounded-full bg-[#128C7E] px-4 py-3 font-semibold text-white hover:bg-[#0d6e63] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {sending === "whatsapp" ? "Enviando…" : "Enviar por WhatsApp"}
          </button>
        </div>
      ) : (
        <button type="submit" className="rounded-full bg-brand px-4 py-3 font-semibold text-white hover:bg-brand-dark">
          Preparar mensaje de WhatsApp
        </button>
      )}
      {readyLink ? (
        <a href={readyLink} className="rounded-full bg-[#128C7E] px-4 py-3 text-center font-semibold text-white" target="_blank" rel="noopener noreferrer">
          {intent === "cotizacion" ? "Abrir WhatsApp con tu resumen" : "Abrir WhatsApp con la solicitud"}
        </a>
      ) : null}
    </form>
  );
}

function Field({
  label,
  name,
  type = "text",
  required = false,
  autoComplete,
  defaultValue,
  value,
  onChange,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  autoComplete?: string;
  defaultValue?: string;
  value?: string;
  onChange?: (value: string) => void;
}) {
  return (
    <label className="grid gap-1 text-sm font-medium">
      {label}
      <input
        name={name}
        type={type}
        required={required}
        autoComplete={autoComplete}
        defaultValue={onChange ? undefined : defaultValue}
        value={onChange ? value : undefined}
        onChange={onChange ? (event) => onChange(event.target.value) : undefined}
        className="rounded-lg border border-line px-3 py-2"
      />
    </label>
  );
}

function PlaceSelect({
  label,
  name,
  value,
  onChange,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="grid gap-1 text-sm font-medium">
      {label}
      <select name={name} required value={value} onChange={(event) => onChange(event.target.value)} className="rounded-lg border border-line px-3 py-2">
        {branches.map((branch) => (
          <option key={branch.slug} value={branch.slug}>
            {branch.name}
          </option>
        ))}
      </select>
    </label>
  );
}
