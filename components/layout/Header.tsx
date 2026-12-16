"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { mainNav } from "@/data/navigation";
import { site } from "@/lib/site";

const homeHref = "/es/";

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [accountLabel, setAccountLabel] = useState("Iniciar sesión");

  useEffect(() => {
    if (document.cookie.split("; ").some((item) => item.startsWith("ma_cuenta=1"))) {
      setAccountLabel("Mi cuenta");
    }
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-1.5">
        <Link href={homeHref} className="flex items-center" aria-label={`${site.name}, inicio`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={site.logo} alt="" width={148} height={49} className="h-9 w-auto" />
        </Link>
        <nav aria-label="Principal" className="hidden items-center gap-0.5 lg:flex">
          {mainNav.map((item) => (
            <NavLink key={item.href} href={item.href} label={item.label} pathname={pathname} />
          ))}
          <Link href="/es/iniciar-sesion/" className="ml-1 rounded-md px-2.5 py-1 text-sm text-ink hover:bg-slate-100">
            {accountLabel}
          </Link>
          <Link href="/es/cotizar/" className="ml-1 rounded-md bg-brand px-3 py-1 text-sm font-medium text-white hover:bg-brand-dark">
            Solicitar cotización
          </Link>
        </nav>
        <button
          type="button"
          className="rounded-md border border-line px-2.5 py-1 text-sm font-medium lg:hidden"
          aria-expanded={open}
          aria-controls="menu-movil"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? "Cerrar" : "Menú"}
        </button>
      </div>
      {open ? (
        <nav id="menu-movil" aria-label="Móvil" className="border-t border-line bg-white px-4 py-2 lg:hidden">
          <ul className="grid gap-1">
            {mainNav.map((item) => {
              const active = isCurrent(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={
                      active
                        ? "flex items-center justify-between rounded-md bg-brand px-3 py-1.5 text-sm font-medium text-white"
                        : "block rounded-md px-3 py-1.5 text-sm text-ink hover:bg-slate-100"
                    }
                    onClick={() => setOpen(false)}
                  >
                    {item.label}
                    {active ? <NavGlyph name={item.href} /> : null}
                  </Link>
                </li>
              );
            })}
            <li>
              <Link href="/es/iniciar-sesion/" className="block rounded-md px-3 py-1.5 text-sm hover:bg-slate-100" onClick={() => setOpen(false)}>
                {accountLabel}
              </Link>
            </li>
            <li>
              <Link href="/es/cotizar/" className="mt-1 block rounded-md bg-brand px-3 py-2 text-center text-sm font-medium text-white" onClick={() => setOpen(false)}>
                Solicitar cotización
              </Link>
            </li>
          </ul>
        </nav>
      ) : null}
    </header>
  );
}

function NavLink({ href, label, pathname }: { href: string; label: string; pathname: string }) {
  const active = isCurrent(pathname, href);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={
        active
          ? "inline-flex items-center gap-1.5 rounded-md bg-brand px-2.5 py-1 text-sm font-medium text-white"
          : "inline-flex items-center rounded-md px-2.5 py-1 text-sm font-medium text-ink/80 hover:bg-slate-100 hover:text-ink"
      }
    >
      {label}
      {active ? <NavGlyph name={href} /> : null}
    </Link>
  );
}

function isCurrent(pathname: string, href: string) {
  const path = pathname.endsWith("/") ? pathname : `${pathname}/`;
  if (href === homeHref) return path === homeHref;
  return path === href || path.startsWith(href);
}

function NavGlyph({ name }: { name: string }) {
  const common = "h-3.5 w-3.5 shrink-0";
  if (name === homeHref) {
    return (
      <svg viewBox="0 0 24 24" className={common} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z" />
      </svg>
    );
  }
  if (name === "/es/vehiculos/") {
    return (
      <svg viewBox="0 0 24 24" className={common} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M4 14h16l-1.2-4.2a2 2 0 0 0-1.9-1.4H7.1a2 2 0 0 0-1.9 1.4L4 14Z" />
        <path d="M6 14v2.2a1 1 0 0 0 1 1h.6a1 1 0 0 0 1-1V16h7.8v1.2a1 1 0 0 0 1 1h.6a1 1 0 0 0 1-1V14" />
        <circle cx="7.5" cy="16.2" r="0.8" fill="currentColor" />
        <circle cx="16.5" cy="16.2" r="0.8" fill="currentColor" />
      </svg>
    );
  }
  if (name === "/es/nosotros/") {
    return (
      <svg viewBox="0 0 24 24" className={common} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <circle cx="9" cy="9" r="2.2" />
        <circle cx="16" cy="10" r="1.8" />
        <path d="M4.8 18c.6-2.2 2.3-3.3 4.2-3.3s3.6 1.1 4.2 3.3" />
        <path d="M13.2 18c.3-1.5 1.4-2.4 2.8-2.4 1.3 0 2.3.8 2.8 2.4" />
      </svg>
    );
  }
  if (name === "/es/como-alquilar/") {
    return (
      <svg viewBox="0 0 24 24" className={common} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <path d="M8 7h11M8 12h11M8 17h11" />
        <path d="M4.5 7h.5M4.5 12h.5M4.5 17h.5" />
      </svg>
    );
  }
  if (name === "/es/preguntas-frecuentes/") {
    return (
      <svg viewBox="0 0 24 24" className={common} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
        <circle cx="12" cy="12" r="8" />
        <path d="M9.5 9.5a2.5 2.5 0 1 1 3.2 2.4c-.7.3-1.2.9-1.2 1.6V14" />
        <path d="M12 17h.01" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={common} fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="3.5" y="5.5" width="17" height="13" rx="1.5" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  );
}
