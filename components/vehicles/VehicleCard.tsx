import type { ReactNode } from "react";
import Link from "next/link";
import { formatUsd } from "@/lib/site";
import { vehiclePath } from "@/lib/fleet";
import type { Vehicle } from "@/types/content";

export function VehicleCard({
  vehicle,
  quoteHref = `/es/cotizar/?vehiculo=${vehicle.slug}`,
  reserveHref = `/es/reservar/?vehiculo=${vehicle.slug}`,
}: {
  vehicle: Vehicle;
  quoteHref?: string;
  reserveHref?: string;
}) {
  const price = vehicle.fromPrice != null ? `Desde ${formatUsd(vehicle.fromPrice)} por día` : "Tarifa a consultar";

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#e6ebf2] bg-white shadow-[0_8px_24px_rgba(25,37,119,0.06)]">
      <Link href={vehiclePath(vehicle)} className="block bg-[#f7f9fc]" aria-label={`Ver ${vehicle.name}`}>
        <div className="relative aspect-[5/3]">
          {vehicle.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={vehicle.image}
              alt={`${vehicle.name} del catálogo de Multialquileres Panamá`}
              width={640}
              height={384}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-contain p-3"
            />
          ) : (
            <div className="flex h-full items-center justify-center px-4 text-center text-sm text-muted">
              Foto no publicada para {vehicle.name}
            </div>
          )}
        </div>
      </Link>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <h3 className="text-lg font-semibold leading-6 text-brand-dark">
          <Link href={vehiclePath(vehicle)} className="hover:underline">
            {vehicle.name}
          </Link>
        </h3>
        <VehicleSpecs vehicle={vehicle} />
        <p className="text-sm">
          {vehicle.fromPrice != null ? (
            <>
              <span className="font-semibold text-ink">Desde {formatUsd(vehicle.fromPrice)}</span> por día
            </>
          ) : (
            "Tarifa no publicada"
          )}
        </p>
        {vehicle.deposit != null && vehicle.deposit > 0 ? (
          <p className="text-sm text-muted">Depósito de referencia: {formatUsd(vehicle.deposit)}</p>
        ) : null}
        <div className="mt-auto flex flex-wrap gap-2 pt-1">
          <Link href={vehiclePath(vehicle)} className="rounded-full border border-brand px-3 py-1.5 text-sm font-semibold text-brand hover:bg-surface">
            Ver ficha
          </Link>
          <Link href={quoteHref} className="rounded-full border border-brand px-3 py-1.5 text-sm font-semibold text-brand hover:bg-surface" aria-label={`Cotizar ${vehicle.name}, ${price}`}>
            Cotizar
          </Link>
          <Link href={reserveHref} className="rounded-full bg-brand px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-dark">
            Reservar ahora
          </Link>
        </div>
      </div>
    </article>
  );
}

function VehicleSpecs({ vehicle }: { vehicle: Vehicle }) {
  const items: { icon: ReactNode; value: string; label: string }[] = [];
  if (vehicle.passengers != null) {
    items.push({ icon: <PersonIcon />, value: String(vehicle.passengers), label: `${vehicle.passengers} pasajeros` });
  }
  if (vehicle.bigLuggage != null) {
    items.push({ icon: <SuitcaseIcon />, value: String(vehicle.bigLuggage), label: `${vehicle.bigLuggage} maletas grandes` });
  }
  if (vehicle.smallLuggage != null) {
    items.push({ icon: <BagIcon />, value: String(vehicle.smallLuggage), label: `${vehicle.smallLuggage} maletas pequeñas` });
  }
  if (vehicle.transmission) {
    items.push({ icon: <GearIcon />, value: vehicle.transmission, label: `Transmisión ${vehicle.transmission}` });
  }
  if (vehicle.airConditioner) {
    items.push({ icon: <SnowflakeIcon />, value: "Sí", label: "Aire acondicionado" });
  }
  if (vehicle.fuel) {
    items.push({ icon: <FuelIcon />, value: vehicle.fuel, label: `Combustible ${vehicle.fuel}` });
  }

  if (!items.length) return null;

  return (
    <ul className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs leading-4 text-brand" aria-label="Características del vehículo">
      {items.map((item) => (
        <li key={item.label} className="inline-flex items-center gap-1" title={item.label} aria-label={item.label}>
          {item.icon}
          <span aria-hidden="true">{item.value}</span>
        </li>
      ))}
    </ul>
  );
}

function PersonIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <circle cx="12" cy="8" r="3" />
      <path d="M6 19c.8-2.8 3-4.2 6-4.2s5.2 1.4 6 4.2" />
    </svg>
  );
}

function SuitcaseIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="5" y="7" width="14" height="12" rx="2" />
      <path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M5 12h14" />
    </svg>
  );
}

function BagIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M7 8h10l1 12H6L7 8Z" />
      <path d="M9 8V6.5A3 3 0 0 1 12 3.5 3 3 0 0 1 15 6.5V8" />
    </svg>
  );
}

function GearIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6.1 6.1l1.6 1.6M16.3 16.3l1.6 1.6M17.9 6.1l-1.6 1.6M7.7 16.3l-1.6 1.6" />
    </svg>
  );
}

function SnowflakeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M12 3v18M4.5 7.5l15 9M19.5 7.5l-15 9" />
    </svg>
  );
}

function FuelIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M7 20V6.5A1.5 1.5 0 0 1 8.5 5h5A1.5 1.5 0 0 1 15 6.5V20M7 20h8M6 20h10" />
      <path d="M15 10h1.2a2 2 0 0 1 2 2v3.2a1.3 1.3 0 1 0 2.6 0V9.2L18.5 7" />
    </svg>
  );
}
