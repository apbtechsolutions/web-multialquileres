import Link from "next/link";
import { branches } from "@/data/branches";
import type { Branch } from "@/types/content";

const displayOrder = ["oficina-via-veneto", "plaza-granada", "david-chiriqui"];

const labels: Record<string, { eyebrow: string; title: string; pin: string }> = {
  "oficina-via-veneto": { eyebrow: "Oficina principal", title: "Vía Veneto", pin: "Vía Veneto" },
  "plaza-granada": { eyebrow: "Sucursal Plaza Granada", title: "El Cangrejo", pin: "Plaza Granada" },
  "david-chiriqui": { eyebrow: "Sucursal David", title: "Chiriquí", pin: "Chiriquí" },
};

export function OfficeColumn() {
  const offices = displayOrder.flatMap((slug) => {
    const branch = branches.find((item) => item.slug === slug);
    return branch ? [branch] : [];
  });

  return (
    <section aria-label="Nuestras oficinas">
      <div className="flex items-start gap-2">
        <PinIcon className="mt-1 h-5 w-5 text-brand" />
        <div>
          <h2 className="text-xl font-semibold text-brand-dark">Nuestras oficinas</h2>
          <p className="mt-1 text-sm text-muted">Visítanos o llámanos directamente.</p>
        </div>
      </div>
      <ul className="mt-4 grid gap-3">
        {offices.map((branch) => (
          <li key={branch.slug}>
            <OfficeCard branch={branch} />
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-muted">
        También entregamos en el{" "}
        <Link href="/es/sucursales/aeropuerto-tocumen/" className="font-semibold text-brand hover:underline">
          aeropuerto de Tocumen
        </Link>{" "}
        y en{" "}
        <Link href="/es/sucursales/aeropuerto-panama-pacifico/" className="font-semibold text-brand hover:underline">
          Panamá Pacífico
        </Link>
        .
      </p>
    </section>
  );
}

function OfficeCard({ branch }: { branch: Branch }) {
  const label = labels[branch.slug] ?? { eyebrow: branch.category, title: branch.name, pin: branch.name };
  const query = branch.lat != null && branch.lng != null ? `${branch.lat},${branch.lng}` : branch.address;
  const directions = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  const numbers = [...branch.phones];
  if (branch.landline && !numbers.includes(branch.landline)) numbers.push(branch.landline);
  const tile = branch.lat != null && branch.lng != null ? mapTile(branch.lat, branch.lng) : null;

  return (
    <article className="grid overflow-hidden rounded-2xl border border-line bg-white shadow-sm lg:grid-cols-[minmax(0,1fr)_10.5rem]">
      <div className="min-w-0 p-4">
        <div className="flex items-start gap-2">
          <PinIcon className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-wide text-brand uppercase">{label.eyebrow}</p>
            <h3 className="text-lg font-semibold text-brand-dark">{label.title}</h3>
          </div>
        </div>
        <p className="mt-2 flex gap-1.5 text-sm leading-5 text-muted">
          <PinIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-500" />
          <span className="min-w-0">{branch.address}</span>
        </p>
        <ul className="mt-2 grid gap-1 text-sm text-ink">
          {numbers.map((phone) => (
            <li key={phone}>
              <a href={`tel:${phone.replace(/[^\d+]/g, "")}`} className="inline-flex items-center gap-1.5 hover:underline">
                <PhoneIcon />
                <PanamaFlag />
                {phone}
              </a>
            </li>
          ))}
        </ul>
      </div>
      <div className="relative h-36 overflow-hidden bg-sky-50 lg:h-auto lg:min-h-full">
        {tile ? (
          // Miniatura estática: un recorte, sin el visor de OpenStreetMap.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={tile.src}
            alt=""
            width={256}
            height={256}
            decoding="async"
            className="absolute max-w-none"
            style={{ width: tile.size, height: tile.size, left: `calc(50% - ${tile.fx * tile.size}px)`, top: `calc(50% - ${tile.fy * tile.size}px)` }}
          />
        ) : null}
        <a
          href={directions}
          target="_blank"
          rel="noopener noreferrer"
          className="absolute inset-0"
          aria-label={`Cómo llegar a ${label.title}`}
        >
          <span className="pointer-events-none absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-full items-start gap-1">
            <MapPin />
            <span className="mt-1 max-w-28 truncate rounded bg-white/90 px-1 text-[11px] font-semibold text-red-600 shadow-sm">{label.pin}</span>
          </span>
        </a>
      </div>
    </article>
  );
}

function mapTile(lat: number, lng: number) {
  let best = { zoom: 16, score: Number.POSITIVE_INFINITY, fx: 0, fy: 0, tileX: 0, tileY: 0 };
  for (let zoom = 15; zoom <= 17; zoom += 1) {
    const scale = 2 ** zoom;
    const x = ((lng + 180) / 360) * scale;
    const latRad = (lat * Math.PI) / 180;
    const y = (1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2 * scale;
    const tileX = Math.floor(x);
    const tileY = Math.floor(y);
    const fx = x - tileX;
    const fy = y - tileY;
    const score = Math.abs(fx - 0.5) + Math.abs(fy - 0.5);
    if (score < best.score) best = { zoom, score, fx, fy, tileX, tileY };
  }
  return {
    src: `https://a.tile.openstreetmap.org/${best.zoom}/${best.tileX}/${best.tileY}.png`,
    fx: best.fx,
    fy: best.fy,
    size: 840,
  };
}

function PanamaFlag() {
  return (
    <svg viewBox="0 0 20 14" className="h-3 w-4 shrink-0 rounded-[2px] ring-1 ring-black/10" aria-hidden="true">
      <rect width="20" height="14" fill="#fff" />
      <rect x="10" width="10" height="7" fill="#d21034" />
      <rect y="7" width="10" height="7" fill="#005293" />
      <path d="m5 1.6.45 1.25h1.35l-1.1.8.42 1.25L5 4.1l-1.12.8.42-1.25-1.1-.8H4.55z" fill="#005293" />
      <path d="m15 8.6.45 1.25h1.35l-1.1.8.42 1.25-1.12-.8-1.12.8.42-1.25-1.1-.8h1.35z" fill="#d21034" />
    </svg>
  );
}

function PinIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z" />
      <circle cx="12" cy="10" r="2.2" />
    </svg>
  );
}

function MapPin() {
  return (
    <svg viewBox="0 0 24 24" className="h-7 w-7 text-red-600 drop-shadow" fill="currentColor" aria-hidden="true">
      <path d="M12 22s7-6.4 7-12a7 7 0 1 0-14 0c0 5.6 7 12 7 12z" />
      <circle cx="12" cy="10" r="2.3" fill="#fff" />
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
