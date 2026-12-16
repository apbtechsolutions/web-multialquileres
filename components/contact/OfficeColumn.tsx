"use client";

import { useState } from "react";
import { branches } from "@/data/branches";
import type { Branch } from "@/types/content";

const displayOrder = [
  "oficina-via-veneto",
  "plaza-granada",
  "david-chiriqui",
  "aeropuerto-tocumen",
  "aeropuerto-panama-pacifico",
];

const labels: Record<string, { eyebrow: string; title: string }> = {
  "oficina-via-veneto": { eyebrow: "Oficina principal", title: "Vía Veneto" },
  "plaza-granada": { eyebrow: "Sucursal Plaza Granada", title: "El Cangrejo" },
  "david-chiriqui": { eyebrow: "Sucursal David", title: "Chiriquí" },
  "aeropuerto-tocumen": { eyebrow: "Aeropuerto", title: "Tocumen" },
  "aeropuerto-panama-pacifico": { eyebrow: "Aeropuerto", title: "Panamá Pacífico" },
};

export function OfficeColumn() {
  const [openSlug, setOpenSlug] = useState<string | null>(null);
  const offices = [...branches].sort(
    (left, right) => displayOrder.indexOf(left.slug) - displayOrder.indexOf(right.slug),
  );

  return (
    <section aria-label="Nuestras oficinas">
      <h2 className="text-xl font-semibold text-brand-dark">Nuestras oficinas</h2>
      <p className="mt-1 text-sm text-muted">Visítanos o llámanos directamente.</p>
      <ul className="mt-4 grid gap-3">
        {offices.map((branch) => (
          <li key={branch.slug}>
            <OfficeCard
              branch={branch}
              open={openSlug === branch.slug}
              onToggle={() => setOpenSlug((current) => (current === branch.slug ? null : branch.slug))}
            />
          </li>
        ))}
      </ul>
      <p className="mt-4 flex items-center gap-2 text-sm text-muted">
        <ClockIcon />
        Atención disponible en horario de oficina.
      </p>
    </section>
  );
}

function OfficeCard({ branch, open, onToggle }: { branch: Branch; open: boolean; onToggle: () => void }) {
  const label = labels[branch.slug] ?? { eyebrow: branch.category, title: branch.name };
  const mapId = `mapa-${branch.slug}`;
  const query = branch.lat != null && branch.lng != null ? `${branch.lat},${branch.lng}` : branch.address;
  const mapSrc = `https://www.google.com/maps?q=${encodeURIComponent(query)}&z=16&hl=es&output=embed`;
  const directions = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;

  return (
    <article className="rounded-2xl border border-line bg-white p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <button
          type="button"
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${open ? "bg-brand text-white" : "bg-sky-50 text-sky-600"}`}
          aria-expanded={open}
          aria-controls={mapId}
          onClick={onToggle}
        >
          <PinIcon />
          <span className="sr-only">{open ? `Ocultar mapa de ${label.title}` : `Ver mapa de ${label.title}`}</span>
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold tracking-wide text-brand uppercase">{label.eyebrow}</p>
              <h3 className="text-lg font-semibold text-brand-dark">{label.title}</h3>
            </div>
            <a href={directions} target="_blank" rel="noopener noreferrer" className="shrink-0 text-sm font-semibold text-brand hover:underline">
              Cómo llegar <span aria-hidden="true">›</span>
            </a>
          </div>
          {open ? (
            <iframe
              id={mapId}
              title={`Mapa de ${label.title}`}
              src={mapSrc}
              className="mt-3 h-36 w-full rounded-xl border border-line"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          ) : null}
          <p className="mt-2 text-sm leading-6 text-muted">{branch.address}</p>
          <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink">
            {branch.phones.map((phone) => (
              <a key={phone} href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-1 hover:underline">
                <PhoneIcon />
                Móvil: {phone}
              </a>
            ))}
            {branch.landline ? (
              <a href={`tel:${branch.landline.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-1 hover:underline">
                <PhoneIcon />
                Fijo: {branch.landline}
              </a>
            ) : null}
          </p>
        </div>
      </div>
    </article>
  );
}

function PinIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z" />
      <circle cx="12" cy="10" r="2.2" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-sky-600" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 3.5h2.5l1 3-1.7 1a11 11 0 0 0 5.2 5.2l1-1.7 3 1V16a2 2 0 0 1-2.2 2A14.5 14.5 0 0 1 5 7.7 2 2 0 0 1 7 5.5" />
    </svg>
  );
}

function ClockIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v4.5l3 2" />
    </svg>
  );
}
