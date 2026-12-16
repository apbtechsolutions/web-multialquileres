"use client";

import { FormEvent, useState } from "react";
import { site } from "@/lib/site";

export function ContactForm() {
  const [error, setError] = useState("");

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const nombre = String(data.get("nombre") || "").trim();
    const apellido = String(data.get("apellido") || "").trim();
    const email = String(data.get("email") || "").trim();
    const telefono = String(data.get("telefono") || "").trim();
    const mensaje = String(data.get("mensaje") || "").trim();
    if (data.get("consentimiento") !== "on") {
      setError("Necesitamos tu autorización para usar los datos de esta consulta.");
      return;
    }
    if (!nombre || !apellido || !email || !mensaje) {
      setError("Completa nombre, apellido, correo y mensaje.");
      return;
    }
    const body = [
      `Nombre: ${nombre} ${apellido}`,
      `Correo: ${email}`,
      `Teléfono: ${telefono || "No indicado"}`,
      "",
      mensaje,
    ].join("\n");
    setError("");
    window.location.href = `mailto:${site.email}?subject=${encodeURIComponent("Consulta — Multialquileres Panamá")}&body=${encodeURIComponent(body)}`;
  }

  return (
    <form onSubmit={onSubmit} className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
      <h2 className="text-xl font-semibold text-brand-dark">Cuéntanos cómo podemos ayudarte</h2>
      <p className="mt-1 text-sm text-muted">Completa el formulario y envíanos tu consulta por correo.</p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Field label="Nombre" name="nombre" required placeholder="Tu nombre" autoComplete="given-name" />
        <Field label="Apellido" name="apellido" required placeholder="Tu apellido" autoComplete="family-name" />
        <Field label="Correo electrónico" name="email" type="email" required placeholder="nombre@correo.com" autoComplete="email" />
        <Field label="Teléfono" name="telefono" type="tel" placeholder="+507 6000-0000" autoComplete="tel" optional />
      </div>
      <label className="mt-4 grid gap-1 text-sm font-medium">
        <span>
          Mensaje <span className="text-brand">*</span>
        </span>
        <textarea
          name="mensaje"
          required
          rows={4}
          placeholder="Escribe aquí tu consulta..."
          className="rounded-xl border border-line px-3 py-2 font-normal"
        />
      </label>
      <label className="mt-4 flex items-start gap-2 text-sm">
        <input name="consentimiento" type="checkbox" required className="mt-1" />
        <span>Acepto que Grupo Cáceres use mis datos para responder esta solicitud.</span>
      </label>
      {error ? (
        <p role="alert" className="mt-3 text-sm font-medium text-red-700">
          {error}
        </p>
      ) : null}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button type="submit" className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-3 text-sm font-semibold text-white hover:bg-brand-dark">
          <SendIcon />
          Enviar por correo
        </button>
        <p className="text-xs text-muted">Se abrirá tu aplicación de correo para completar el envío.</p>
      </div>
    </form>
  );
}

function Field({
  label,
  name,
  type = "text",
  required = false,
  optional = false,
  placeholder,
  autoComplete,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  optional?: boolean;
  placeholder: string;
  autoComplete: string;
}) {
  return (
    <label className="grid gap-1 text-sm font-medium">
      <span>
        {label} {required ? <span className="text-brand">*</span> : null}
        {optional ? <span className="font-normal text-muted"> (opcional)</span> : null}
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

function SendIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 4 11 14" />
      <path d="m21 4-7 17-4-7-7-4 18-6z" />
    </svg>
  );
}
