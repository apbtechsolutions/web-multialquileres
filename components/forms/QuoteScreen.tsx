"use client";

import { FormEvent, ReactNode, useEffect, useMemo, useState } from "react";
import { branches } from "@/data/branches";
import { whatsappComposeHref } from "@/lib/site";

type QuoteVehicle = {
  slug: string;
  brand: string;
  model: string;
  name: string;
  category: string;
  passengers: number | null;
  bigLuggage: number | null;
  transmission: string | null;
  airConditioner: boolean;
  image: string | null;
};

type QuoteDefaults = {
  entrega?: string;
  devolucion?: string;
  desde?: string;
  hasta?: string;
  horaDesde?: string;
  horaHasta?: string;
};

const consentDetail =
  "Acepto que Grupo Cáceres procese mi información de contacto con el fin de contactar conmigo con fines comerciales para presentar ofertas publicitarias. Grupo Cáceres guardará mis datos personales durante el tiempo necesario, que será inferior a 2 años de inactividad. Puedo ejercer mis derechos de titular de los datos en cualquier momento, tales como solicitar el acceso y la eliminación de la información.";

const controlClass =
  "box-border w-full min-w-0 max-w-full rounded-xl border border-line bg-white px-3 py-2 text-sm";

const dials = [
  { code: "PA", dial: "+507" },
  { code: "US", dial: "+1" },
  { code: "CO", dial: "+57" },
  { code: "CR", dial: "+506" },
  { code: "MX", dial: "+52" },
];

function labelFromSlug(slug: string) {
  if (!slug) return "Tu vehículo";
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function formatDay(value: string) {
  if (!value) return "Por confirmar";
  const date = new Date(`${value}T12:00:00`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("es-PA", { day: "numeric", month: "short", year: "numeric" }).format(date);
}

function branchName(slug: string) {
  return branches.find((branch) => branch.slug === slug)?.name || "Por confirmar";
}

export function QuoteScreen({ vehicleSlug = "", defaults = {} }: { vehicleSlug?: string; defaults?: QuoteDefaults }) {
  const [vehicles, setVehicles] = useState<QuoteVehicle[]>([]);
  const [vehiculo, setVehiculo] = useState(vehicleSlug);
  const [entrega, setEntrega] = useState(defaults.entrega || "oficina-via-veneto");
  const [devolucion, setDevolucion] = useState(defaults.devolucion || defaults.entrega || "oficina-via-veneto");
  const [desde, setDesde] = useState(defaults.desde || "");
  const [hasta, setHasta] = useState(defaults.hasta || "");
  const [horaDesde, setHoraDesde] = useState(defaults.horaDesde || "09:00");
  const [horaHasta, setHoraHasta] = useState(defaults.horaHasta || "09:00");
  const [dial, setDial] = useState("PA");
  const [editing, setEditing] = useState(!vehicleSlug);
  const [detailOpen, setDetailOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [sending, setSending] = useState<"" | "correo" | "whatsapp">("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [readyLink, setReadyLink] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/flota/", { signal: controller.signal })
      .then(async (response) => {
        const payload = (await response.json().catch(() => null)) as { vehicles?: QuoteVehicle[] } | null;
        if (response.ok && payload?.vehicles) setVehicles(payload.vehicles);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  const vehicle = useMemo(
    () => vehicles.find((item) => item.slug === vehiculo) || null,
    [vehicles, vehiculo],
  );
  const title = vehicle?.name || labelFromSlug(vehiculo);
  const brand = vehicle?.brand || "";
  const category = vehicle?.category || "Auto";
  const facts = [
    vehicle?.passengers ? `${vehicle.passengers} pasajeros` : "Espaciosa",
    vehicle?.airConditioner ? "Comodidad" : vehicle?.transmission || "Comodidad",
    vehicle?.bigLuggage != null ? "Para tu equipaje" : "Para tu equipaje",
    category,
  ];
  const keptTrip = Boolean(defaults.desde && defaults.hasta && defaults.entrega);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const nombre = String(data.get("nombre") || "").trim();
    const apellido = String(data.get("apellido") || "").trim();
    const email = String(data.get("email") || "").trim();
    const telefonoLocal = String(data.get("telefono") || "").trim();
    const mensaje = String(data.get("mensaje") || "").trim();
    const accepted = data.get("consentimiento") === "on";
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const canal = submitter instanceof HTMLButtonElement && submitter.value === "whatsapp" ? "whatsapp" : "correo";
    if (!accepted) {
      setError("Necesitamos tu autorización para contactarte.");
      return;
    }
    if (!vehiculo) {
      setError("Elige el vehículo de la cotización.");
      setEditing(true);
      return;
    }
    if (!desde || !hasta || (hasta === desde ? horaHasta <= horaDesde : hasta < desde)) {
      setError("La devolución tiene que ser posterior a la entrega.");
      setEditing(true);
      return;
    }
    const dialCode = dials.find((item) => item.code === dial)?.dial || "+507";
    const telefono = `${dialCode} ${telefonoLocal}`.trim();
    const entregaBranch = branchName(entrega);
    const devolucionBranch = branchName(devolucion);
    const lines = [
      "Cotización — Multialquileres Panamá",
      `Nombre: ${nombre} ${apellido}`.trim(),
      `Correo: ${email}`,
      `Teléfono: ${telefono}`,
      `Vehículo: ${title}`,
      `Entrega: ${entregaBranch}`,
      `Devolución: ${devolucionBranch}`,
      `Desde: ${desde} ${horaDesde}`,
      `Hasta: ${hasta} ${horaHasta}`,
      mensaje ? `Mensaje: ${mensaje}` : "",
      "El equipo continúa la gestión. Esta cotización no cobra.",
    ].filter(Boolean);
    const summary = lines.join("\n");
    const popup = canal === "whatsapp" ? window.open("", "_blank") : null;
    setSending(canal);
    setError("");
    setSuccess("");
    setReadyLink("");
    try {
      const response = await fetch("/api/cotizaciones/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trip: { entrega, devolucion, desde, hasta, horaDesde, horaHasta, vehiculo },
          vehiculo: { slug: vehiculo, name: title },
          notes: mensaje,
          deliver_email: canal === "correo",
          deliver_whatsapp: canal === "whatsapp",
          idempotency_key: crypto.randomUUID(),
          conductor: {
            nombre,
            apellido,
            email,
            telefono,
            documentoTipo: "Cédula",
            documento: telefonoLocal || email,
          },
        }),
      });
      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        detail?: string;
        email_sent?: boolean;
        quote?: { quote_number?: string };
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
      window.location.href = `mailto:${email}?subject=${encodeURIComponent(`Cotización${quoteNo} — Multialquileres Panamá`)}&body=${encodeURIComponent(summary)}`;
      setSuccess(`Registramos la cotización${quoteNo}. Abrimos tu correo para que te envíes el resumen. El equipo ya la tiene.`);
    } catch {
      popup?.close();
      setError("No se pudo registrar la cotización. Inténtalo de nuevo.");
    } finally {
      setSending("");
    }
  }

  return (
    <form onSubmit={onSubmit} className="overflow-x-clip bg-[#f6f5f1] pb-24 text-ink">
      <div className="mx-auto max-w-6xl px-4 py-8">
        <header className="max-w-xl">
          <p className="text-xs font-semibold tracking-[0.16em] text-[#6d4dff] uppercase">Un paso más y estás en camino</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[#1d2433] sm:text-4xl">Tu próximo viaje empieza aquí.</h1>
          <p className="mt-2 text-sm text-muted">
            {vehiculo ? "Tu carro ya está elegido. Solo faltan tus datos y revisar los detalles." : "Indica tus datos y revisa el viaje."}
          </p>
        </header>
        <div className="mt-6 grid items-stretch gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(240px,22rem)] lg:gap-6">
        <div className="min-w-0">
          <section className="rounded-3xl border border-[#e7e4dc] bg-white p-4 shadow-sm sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-[#f3eeff] text-[#6d4dff]" aria-hidden>
                  <UserIcon />
                </span>
                <div>
                  <h2 className="font-semibold">Tus datos de contacto</h2>
                  <p className="text-sm text-muted">Para acompañarte en cada paso de tu reserva.</p>
                </div>
              </div>
              <span className="text-sm font-semibold text-[#c5c1d4]">01</span>
            </div>
            <div className="mt-5 grid min-w-0 gap-3 sm:grid-cols-2">
              <TextField label="Nombre" name="nombre" placeholder="Tu nombre" autoComplete="given-name" required />
              <TextField label="Apellido" name="apellido" placeholder="Tu apellido" autoComplete="family-name" required />
              <TextField label="Correo electrónico" name="email" type="email" placeholder="nombre@correo.com" autoComplete="email" required icon={<MailIcon />} />
              <div className="grid min-w-0 grid-cols-1 gap-2 min-[420px]:grid-cols-[5.5rem_minmax(0,1fr)]">
                <label className="grid min-w-0 gap-1 text-sm font-medium">
                  País
                  <select value={dial} onChange={(event) => setDial(event.target.value)} className={controlClass} aria-label="Código de país">
                    {dials.map((item) => (
                      <option key={item.code} value={item.code}>
                        {item.code} {item.dial}
                      </option>
                    ))}
                  </select>
                </label>
                <TextField label="Teléfono" name="telefono" type="tel" placeholder="Número de teléfono" autoComplete="tel" required icon={<PhoneIcon />} />
              </div>
            </div>
          </section>

          <section className="mt-4 min-w-0 overflow-hidden rounded-3xl border border-[#e7e4dc] bg-white p-4 shadow-sm sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-[#f3eeff] text-[#6d4dff]" aria-hidden>
                  <PinIcon />
                </span>
                <div>
                  <h2 className="font-semibold">Los detalles de tu viaje</h2>
                  <p className="text-sm text-muted">Todo listo. Puedes cambiar lo que necesites.</p>
                </div>
              </div>
              <button type="button" onClick={() => setEditing((value) => !value)} className="inline-flex items-center gap-1 rounded-full border border-line px-3 py-1.5 text-sm font-semibold text-[#6d4dff]">
                <PencilIcon /> {editing ? "Listo" : "Editar"}
              </button>
            </div>
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <TripPoint kind="Entrega" place={branchName(entrega)} day={formatDay(desde)} time={horaDesde} badge="Recogida" />
              <TripPoint kind="Devolución" place={branchName(devolucion)} day={formatDay(hasta)} time={horaHasta} />
            </div>
            {keptTrip ? (
              <p className="mt-4 rounded-xl bg-[#e8f7ee] px-3 py-3 text-sm text-[#146c43]">Hemos conservado los detalles de tu selección.</p>
            ) : null}
            {editing ? (
              <div className="mt-4 grid min-w-0 gap-3 sm:grid-cols-2">
                <label className="grid min-w-0 gap-1 text-sm font-medium sm:col-span-2">
                  Vehículo
                  <select value={vehiculo} onChange={(event) => setVehiculo(event.target.value)} className={controlClass}>
                    <option value="">Elige un modelo</option>
                    {vehicles.map((item) => (
                      <option key={item.slug} value={item.slug}>
                        {item.name}
                      </option>
                    ))}
                    {vehiculo && !vehicles.some((item) => item.slug === vehiculo) ? <option value={vehiculo}>{title}</option> : null}
                  </select>
                </label>
                <PlaceField label="Lugar de entrega" value={entrega} onChange={setEntrega} />
                <PlaceField label="Lugar de devolución" value={devolucion} onChange={setDevolucion} />
                <TextField label="Fecha de entrega" name="desde-edit" type="date" value={desde} onChange={setDesde} required />
                <TextField label="Hora de entrega" name="hora-desde-edit" type="time" value={horaDesde} onChange={setHoraDesde} required />
                <TextField label="Fecha de devolución" name="hasta-edit" type="date" value={hasta} onChange={setHasta} required />
                <TextField label="Hora de devolución" name="hora-hasta-edit" type="time" value={horaHasta} onChange={setHoraHasta} required />
              </div>
            ) : null}
          </section>

          <section className="mt-4 rounded-3xl border border-[#e7e4dc] bg-white shadow-sm">
            <button type="button" className="flex w-full items-center justify-between px-5 py-4 text-left" onClick={() => setNoteOpen((value) => !value)} aria-expanded={noteOpen}>
              <span>
                <span className="block font-semibold">¿Algo más que debamos saber?</span>
                <span className="text-sm text-muted">Agrega un mensaje · Opcional</span>
              </span>
              <span className="text-xl text-muted" aria-hidden>{noteOpen ? "–" : "+"}</span>
            </button>
            {noteOpen ? (
              <div className="px-5 pb-5">
                <textarea name="mensaje" rows={3} className="w-full rounded-xl border border-line px-3 py-2" placeholder="Cuéntanos un detalle del viaje" />
              </div>
            ) : (
              <input type="hidden" name="mensaje" value="" />
            )}
          </section>

          <label className="mt-4 flex items-start gap-2 text-sm">
            <input name="consentimiento" type="checkbox" required className="mt-1" />
            <span>
              Acepto que Multialquileres Panamá me contacte sobre mi solicitud y el tratamiento de mis datos personales.{" "}
              <button type="button" className="font-semibold text-[#6d4dff]" onClick={() => setDetailOpen((value) => !value)}>
                Ver detalle
              </button>
            </span>
          </label>
          {detailOpen ? <p className="mt-2 text-xs leading-relaxed text-muted">{consentDetail}</p> : null}

          {error ? <p role="alert" className="mt-3 text-sm font-medium text-red-700">{error}</p> : null}
          {success ? <p role="status" className="mt-3 text-sm font-medium text-emerald-800">{success}</p> : null}

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <button type="submit" name="canal" value="correo" disabled={sending !== ""} className="inline-flex items-center justify-center gap-2 rounded-2xl bg-[#6d4dff] px-4 py-3.5 font-semibold text-white hover:bg-[#5a3df0] disabled:opacity-60">
              <MailIcon /> {sending === "correo" ? "Enviando…" : "Enviar por correo"} <span aria-hidden>→</span>
            </button>
            <button type="submit" name="canal" value="whatsapp" disabled={sending !== ""} className="inline-flex items-center justify-center gap-2 rounded-2xl border border-[#159a6a] bg-white px-4 py-3.5 font-semibold text-[#159a6a] hover:bg-[#f3fbf7] disabled:opacity-60">
              <ChatIcon /> {sending === "whatsapp" ? "Enviando…" : "Enviar por WhatsApp"} <span aria-hidden>→</span>
            </button>
          </div>
          {readyLink ? (
            <a href={readyLink} className="mt-3 inline-flex rounded-full bg-[#159a6a] px-4 py-3 font-semibold text-white" target="_blank" rel="noopener noreferrer">
              Abrir WhatsApp con tu resumen
            </a>
          ) : null}
          <p className="mt-6 text-center text-sm text-muted">
            Menos trámites. Más camino. · Multialquileres Panamá
            <span className="mt-1 block">Una experiencia libre de complicaciones</span>
          </p>
        </div>

        <aside className="flex min-w-0 flex-col gap-4">
          <section className="rounded-3xl border border-[#e7e4dc] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-semibold tracking-wide text-muted uppercase">
              <span>Tu vehículo seleccionado</span>
              <span className="rounded-full bg-[#f3eeff] px-2 py-1 text-[#6d4dff]">{category}</span>
            </div>
            <div className="mt-3 grid h-44 place-items-center rounded-2xl bg-[#f7f7f8]">
              {vehicle?.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={vehicle.image} alt="" className="max-h-40 w-full object-contain" />
              ) : (
                <span className="text-sm text-muted">Foto del modelo</span>
              )}
            </div>
            {brand ? <p className="mt-4 text-xs font-semibold tracking-[0.14em] text-muted uppercase">{brand}</p> : null}
            <h2 className="text-3xl font-semibold">{title}</h2>
            <p className="mt-1 text-sm text-muted">Listo para tu viaje en Panamá.</p>
            <ul className="mt-4 grid grid-cols-2 gap-2 text-sm">
              {facts.map((fact, index) => (
                <li key={`${fact}-${index}`} className="rounded-xl bg-[#f7f6f3] px-3 py-2">{fact}</li>
              ))}
            </ul>
            {vehiculo ? (
              <p className="mt-4 rounded-xl bg-[#e8f7ee] px-3 py-3 text-sm text-[#146c43]">
                <span className="block font-semibold">Una cosa menos por decidir</span>
                Tu vehículo viene de tu selección anterior.
              </p>
            ) : null}
          </section>
          <section className="mt-auto rounded-3xl bg-[#f3eeff] p-5">
            <h2 className="text-lg font-semibold">¿Qué sigue?</h2>
            <p className="mt-2 text-sm leading-6">Envía tu solicitud para consultar la disponibilidad y la tarifa de tu viaje.</p>
            <p className="mt-4 text-sm text-muted">La atención que necesitas, sin complicaciones.</p>
          </section>
        </aside>
        </div>
      </div>
    </form>
  );
}

function TripPoint({ kind, place, day, time, badge }: { kind: string; place: string; day: string; time: string; badge?: string }) {
  return (
    <div>
      <p className="text-xs font-semibold tracking-wide text-muted uppercase">{kind}</p>
      <p className="mt-1 font-semibold break-words">{place}</p>
      <p className="mt-1 text-sm text-muted">{day} · {time}</p>
      {badge ? <span className="mt-2 inline-flex rounded-full bg-[#f3eeff] px-2 py-0.5 text-xs font-semibold text-[#6d4dff]">{badge}</span> : null}
    </div>
  );
}

function PlaceField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="grid min-w-0 gap-1 text-sm font-medium">
      {label}
      <select value={value} onChange={(event) => onChange(event.target.value)} className={controlClass}>
        {branches.map((branch) => (
          <option key={branch.slug} value={branch.slug}>
            {branch.name}
          </option>
        ))}
      </select>
    </label>
  );
}

function TextField({
  label,
  name,
  type = "text",
  placeholder,
  autoComplete,
  required,
  icon,
  value,
  onChange,
}: {
  label: string;
  name: string;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
  icon?: ReactNode;
  value?: string;
  onChange?: (value: string) => void;
}) {
  return (
    <label className="grid min-w-0 gap-1 text-sm font-medium">
      {label}
      <span className="flex min-w-0 items-center gap-2 rounded-xl border border-line bg-white px-3">
        {icon}
        <input
          name={name}
          type={type}
          required={required}
          placeholder={placeholder}
          autoComplete={autoComplete}
          value={onChange ? value : undefined}
          onChange={onChange ? (event) => onChange(event.target.value) : undefined}
          className="min-w-0 w-full max-w-full bg-transparent py-2 text-sm outline-none"
        />
      </span>
    </label>
  );
}

function UserIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <circle cx="12" cy="8" r="3.2" />
      <path d="M5 19c1.4-3 3.8-4.5 7-4.5S17.6 16 19 19" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M7 3h3l1.5 4-2 1.5a12 12 0 0 0 6 6L17 13l4 1.5V18a2 2 0 0 1-2 2A15 15 0 0 1 4 5a2 2 0 0 1 2-2Z" />
    </svg>
  );
}

function PinIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z" />
      <circle cx="12" cy="10" r="2.2" />
    </svg>
  );
}

function PencilIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M4 20h4l10-10-4-4L4 16v4Z" />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
      <path d="M5 16.5 3 20l4-1.2A9 9 0 1 0 5 16.5Z" />
    </svg>
  );
}
