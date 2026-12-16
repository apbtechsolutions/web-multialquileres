"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { mainNav } from "@/data/navigation";
import { site } from "@/lib/site";

const homeHref = "/es/";

type FleetLink = {
  name: string;
  category: string;
  categorySlug: string;
  href: string;
};

export function Header({ initialLinks = [] }: { initialLinks?: FleetLink[] }) {
  const [open, setOpen] = useState(false);
  const [accountLabel, setAccountLabel] = useState("Iniciar sesión");
  const fleet = useFleetLinks(initialLinks);

  useEffect(() => {
    if (document.cookie.split("; ").some((item) => item.startsWith("ma_cuenta=1"))) {
      setAccountLabel("Mi cuenta");
    }
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href={homeHref} className="flex items-center gap-3" aria-label={`${site.name}, inicio`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={site.logo} alt="" width={148} height={49} className="h-12 w-auto" />
        </Link>
        <nav aria-label="Principal" className="hidden items-center gap-5 lg:flex">
          {mainNav.map((item) =>
            item.href === "/es/vehiculos/" ? (
              <FleetMenu key={item.href} links={fleet} />
            ) : (
              <Link
                key={item.href}
                href={item.label === "Inicio" ? homeHref : item.href}
                className="text-sm font-medium text-ink hover:text-brand"
              >
                {item.label}
              </Link>
            ),
          )}
          <Link href="/es/iniciar-sesion/" className="text-sm font-semibold text-brand-dark hover:text-brand">
            {accountLabel}
          </Link>
          <Link href="/es/cotizar/" className="rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark">
            Solicitar cotización
          </Link>
        </nav>
        <button
          type="button"
          className="rounded-md border border-line px-3 py-2 text-sm font-semibold lg:hidden"
          aria-expanded={open}
          aria-controls="menu-movil"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? "Cerrar" : "Menú"}
        </button>
      </div>
      {open ? (
        <nav id="menu-movil" aria-label="Móvil" className="border-t border-line bg-white px-4 py-3 lg:hidden">
          <ul className="grid gap-2">
            {mainNav.map((item) =>
              item.href === "/es/vehiculos/" ? (
                <li key={item.href}>
                  <Link href="/es/vehiculos/" className="block rounded-md px-2 py-2 font-medium hover:bg-surface" onClick={() => setOpen(false)}>
                    Vehículos
                  </Link>
                  <FleetLinks links={fleet} onNavigate={() => setOpen(false)} />
                </li>
              ) : (
                <li key={item.href}>
                  <Link
                    href={item.label === "Inicio" ? homeHref : item.href}
                    className="block rounded-md px-2 py-2 hover:bg-surface"
                    onClick={() => setOpen(false)}
                  >
                    {item.label}
                  </Link>
                </li>
              ),
            )}
            <li>
              <Link href="/es/iniciar-sesion/" className="block rounded-md px-2 py-2 hover:bg-surface" onClick={() => setOpen(false)}>
                {accountLabel}
              </Link>
            </li>
            <li>
              <Link href="/es/cotizar/" className="mt-1 block rounded-full bg-brand px-4 py-3 text-center font-semibold text-white" onClick={() => setOpen(false)}>
                Solicitar cotización
              </Link>
            </li>
          </ul>
        </nav>
      ) : null}
    </header>
  );
}

function FleetMenu({ links }: { links: FleetLink[] }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      <Link
        href="/es/vehiculos/"
        className="text-sm font-medium text-ink hover:text-brand"
        aria-expanded={open}
        aria-controls="menu-flota"
        onFocus={() => setOpen(true)}
      >
        Vehículos
      </Link>
      {open ? (
        <div id="menu-flota" className="absolute left-0 top-full z-50 w-80 pt-2">
          <div className="max-h-96 overflow-auto rounded-xl border border-line bg-white p-3 shadow-lg">
            <Link href="/es/vehiculos/" className="block rounded-md px-2 py-2 text-sm font-semibold text-brand hover:bg-surface">
              Ver toda la flota
            </Link>
            <FleetLinks links={links} />
          </div>
        </div>
      ) : null}
    </div>
  );
}

function FleetLinks({ links, onNavigate }: { links: FleetLink[]; onNavigate?: () => void }) {
  const groups = new Map<string, FleetLink[]>();
  for (const link of links) {
    const current = groups.get(link.category) ?? [];
    current.push(link);
    groups.set(link.category, current);
  }

  if (!links.length) {
    return <p className="px-2 py-1 text-sm text-muted">La flota publicada aparece en el catálogo.</p>;
  }

  return (
    <div className="grid gap-3 px-2 py-2">
      {[...groups.entries()].map(([category, items]) => (
        <div key={category}>
          <Link
            href={`/es/vehiculos/${items[0].categorySlug}/`}
            className="text-xs font-semibold tracking-wide text-brand uppercase hover:underline"
            onClick={onNavigate}
          >
            {category}
          </Link>
          <ul className="mt-1 grid">
            {items.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="block rounded-md px-1 py-1 text-sm hover:bg-surface" onClick={onNavigate}>
                  {item.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

const FLEET_LINKS_KEY = "ma-flota-menu";

function readFleetLinks(): FleetLink[] {
  try {
    const raw = sessionStorage.getItem(FLEET_LINKS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as { at?: number; links?: FleetLink[] };
    if (!parsed.links || !parsed.at || Date.now() - parsed.at > 15 * 60_000) return [];
    return parsed.links;
  } catch {
    return [];
  }
}

function useFleetLinks(initialLinks: FleetLink[]) {
  const [links, setLinks] = useState<FleetLink[]>(initialLinks);
  const initialKey = initialLinks.map((item) => item.href).join("|");

  useEffect(() => {
    if (initialLinks.length) {
      setLinks(initialLinks);
      try {
        sessionStorage.setItem(FLEET_LINKS_KEY, JSON.stringify({ at: Date.now(), links: initialLinks }));
      } catch {
        /* el navegador puede bloquear el almacenamiento */
      }
      return;
    }
    const cached = readFleetLinks();
    if (cached.length) setLinks(cached);
    const controller = new AbortController();
    void fetch("/api/flota/", { signal: controller.signal })
      .then(async (response) => {
        const payload = (await response.json().catch(() => null)) as {
          vehicles?: Array<{ name?: string; category?: string; categorySlug?: string; slug?: string }>;
        } | null;
        if (!response.ok || !payload?.vehicles) return;
        const next = payload.vehicles.flatMap((vehicle) => {
          if (!vehicle.slug || !vehicle.categorySlug || !vehicle.name) return [];
          return [
            {
              name: vehicle.name,
              category: vehicle.category || "Flota",
              categorySlug: vehicle.categorySlug,
              href: `/es/vehiculos/${vehicle.categorySlug}/${vehicle.slug}/`,
            },
          ];
        });
        setLinks(next);
        try {
          sessionStorage.setItem(FLEET_LINKS_KEY, JSON.stringify({ at: Date.now(), links: next }));
        } catch {
          /* el navegador puede bloquear el almacenamiento */
        }
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [initialKey, initialLinks]);

  return links;
}
