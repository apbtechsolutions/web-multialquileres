import Link from "next/link";
import type { ReactNode } from "react";

const reasons: { title: string; text: string; icon: ReactNode }[] = [
  {
    title: "Retira en un punto, devuelve en otro",
    text: "Entrega y devolución entre nuestras oficinas, los aeropuertos y David.",
    icon: <SwapIcon />,
  },
  {
    title: "Protección básica incluida",
    text: "Cubre daños por accidente, robo total y responsabilidad civil frente a terceros.",
    icon: <ShieldIcon />,
  },
  {
    title: "Asistencia durante todo el alquiler",
    text: "Nos escribes por WhatsApp o nos llamas, y te acompañamos en cada etapa.",
    icon: <HeadsetIcon />,
  },
  {
    title: "Paga como te convenga",
    text: "Efectivo o tarjeta en sucursal; transferencia, link de pago o Visa y Mastercard en línea.",
    icon: <CardIcon />,
  },
  {
    title: "Extras para tu viaje",
    text: "Sillas para niños, GPS, WiFi portátil, traslados y chofer bilingüe, según disponibilidad.",
    icon: <PlusIcon />,
  },
];

export function WhyChooseUs() {
  return (
    <section aria-labelledby="why-us-title" className="bg-surface">
      <div className="mx-auto grid max-w-6xl items-center gap-4 px-4 py-6 sm:gap-6 sm:py-7 lg:grid-cols-[minmax(220px,300px)_minmax(0,1fr)]">
        <figure className="relative mx-auto w-full max-w-[300px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/home/entrega-llaves.jpg"
            alt="Asesora de Multialquileres entrega las llaves de un auto a un cliente"
            width={478}
            height={472}
            className="aspect-[4/3] w-full rounded-2xl object-cover object-[center_18%] sm:aspect-[5/6]"
          />
          <figcaption className="absolute inset-x-2.5 bottom-2.5 rounded-lg bg-white/95 px-2.5 py-1.5 shadow-[0_6px_16px_rgba(25,37,119,0.14)]">
            <p className="text-[13px] font-semibold leading-4 text-brand-dark">“El carro nuevo e impecable”</p>
            <p className="text-[11px] leading-4 text-muted">Pedro Sanchez, cliente</p>
          </figcaption>
        </figure>

        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-brand-dark">
            <span className="h-1.5 w-1.5 rounded-full bg-[#e23b4a]" aria-hidden="true" />
            Por qué elegirnos
          </p>
          <h2 id="why-us-title" className="mt-1 text-2xl font-semibold leading-tight text-brand-dark">
            Menos trámites, más camino
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-5 text-muted">
            Una empresa panameña que te atiende de persona a persona, con todo claro desde el inicio.
          </p>
          <ul className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {reasons.map((item) => (
              <li key={item.title} className="flex gap-2.5">
                <span className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#eef1fb] text-brand">
                  {item.icon}
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold leading-5 text-brand-dark">{item.title}</span>
                  <span className="block text-xs leading-4 text-muted">{item.text}</span>
                </span>
              </li>
            ))}
          </ul>
          <Link href="/es/nosotros/" className="mt-3 inline-flex text-sm font-semibold text-brand hover:underline">
            Conoce a Multialquileres
            <span aria-hidden="true"> →</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

function SwapIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M7 7h11M15 4l3 3-3 3M17 17H6M9 14l-3 3 3 3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M12 3.5 19 6.2v5.6c0 4.2-2.8 7-7 8.7-4.2-1.7-7-4.5-7-8.7V6.2L12 3.5Z" strokeLinejoin="round" />
    </svg>
  );
}

function HeadsetIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M4.5 13a7.5 7.5 0 0 1 15 0" strokeLinecap="round" />
      <path d="M4.5 13v3.5A2 2 0 0 0 6.5 18.5H8v-6H6.2A1.7 1.7 0 0 0 4.5 14.2V13ZM19.5 13v3.5a2 2 0 0 1-2 2H16v-6h1.8a1.7 1.7 0 0 1 1.7 1.7V13Z" strokeLinejoin="round" />
    </svg>
  );
}

function CardIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="3" y="6" width="18" height="12" rx="2" />
      <path d="M3 10h18" strokeLinecap="round" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <circle cx="12" cy="12" r="7.5" />
      <path d="M12 9v6M9 12h6" strokeLinecap="round" />
    </svg>
  );
}
