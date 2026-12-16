import type { ReactNode } from "react";
import Link from "next/link";
import { footerNav } from "@/data/navigation";
import { site } from "@/lib/site";

const paymentMethods = [
  { name: "Mastercard", icon: MastercardMark },
  { name: "Visa", icon: VisaMark },
  { name: "Yappy", icon: YappyMark },
  { name: "Pago en persona", icon: HandshakeMark },
  { name: "Terminal de pago", icon: TerminalMark },
] as const;

export function Footer() {
  const year = new Date().getFullYear();
  const officeWhatsapp = `https://wa.me/${site.officePhoneTel.replace("+", "")}?text=${encodeURIComponent(site.whatsappMessage)}`;

  return (
    <footer className="bg-[#214C9B] text-white">
      <div className="mx-auto grid max-w-6xl items-start gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-[0.85fr_1fr_1.15fr_1.2fr] lg:gap-x-12 lg:py-14">
        <Link href="/es/" className="flex items-center sm:col-span-2 lg:col-span-1 lg:self-center" aria-label={`${site.name}, inicio`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/brand/logo-blanco.png" alt="" width={180} height={60} className="h-16 w-auto" />
        </Link>

        <FooterColumn title="Legales" links={footerNav.legales} />

        <div>
          <FooterColumn title="Rentar" links={footerNav.rentar} />
          <p className="mt-5 text-sm font-bold">Métodos de pago</p>
          <ul aria-label="Métodos de pago" className="mt-3 flex flex-wrap items-center gap-3">
            {paymentMethods.map((method) => (
              <li key={method.name}>
                <method.icon />
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="w-52 border-b border-white pb-2 text-base font-bold">Contáctanos</h2>
          <ul className="mt-4 space-y-2.5 text-sm">
            <li>
              <a className="inline-flex items-center gap-2 hover:underline" href={`tel:${site.officePhoneTel}`}>
                <PhoneIcon />
                {site.officePhone}
              </a>
            </li>
            <li>
              <a className="inline-flex items-center gap-2 hover:underline" href={officeWhatsapp} target="_blank" rel="noopener noreferrer">
                <WhatsAppIcon />
                {site.officePhone}
              </a>
            </li>
            <li>
              <a className="inline-flex items-center gap-2 hover:underline" href={`mailto:${site.email}`}>
                <MailIcon />
                {site.email}
              </a>
            </li>
          </ul>
          <p className="mt-5 text-sm font-bold">Síguenos en nuestras redes:</p>
          <ul aria-label="Redes sociales" className="mt-3 flex items-center gap-3">
            {site.social.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  aria-label={item.name}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex rounded-md hover:opacity-80"
                >
                  <SocialIcon name={item.name} />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="border-t border-white bg-[#222222]">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-3 pr-36 text-xs text-white/90 sm:flex-row sm:items-center sm:justify-between min-[1440px]:pr-4">
          <p>
            © Copyright {year} | {site.legalName} | Panamá
          </p>
          <p>Sitio desarrollado por: APB Global Tech | Bogotá – Colombia</p>
        </div>
      </div>
    </footer>
  );
}

function FooterColumn({
  title,
  links,
}: {
  title: string;
  links: readonly { href: string; label: string }[];
}) {
  return (
    <div>
      <h2 className="w-52 border-b border-white pb-2 text-base font-bold">{title}</h2>
      <ul className="mt-4 space-y-2 text-sm">
        {links.map((link) => (
          <li key={link.href}>
            <Link href={link.href} className="hover:underline">
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Mark({ name, children }: { name: string; children: ReactNode }) {
  return (
    <span role="img" aria-label={name} className="inline-flex items-center text-white">
      {children}
    </span>
  );
}

function MastercardMark() {
  return (
    <Mark name="Mastercard">
      <svg viewBox="0 0 44 28" className="h-8 w-12" aria-hidden="true">
        <circle cx="16" cy="14" r="9" fill="#EB001B" />
        <circle cx="28" cy="14" r="9" fill="#F79E1B" />
        <path d="M22 7.2a9 9 0 0 1 0 13.6 9 9 0 0 1 0-13.6z" fill="#FF5F00" />
      </svg>
    </Mark>
  );
}

function VisaMark() {
  return (
    <Mark name="Visa">
      <span className="text-xl leading-none font-bold tracking-wide text-white italic">VISA</span>
    </Mark>
  );
}

function YappyMark() {
  return (
    <Mark name="Yappy">
      <span className="flex flex-col items-center leading-none">
        <svg viewBox="0 0 28 14" className="h-4 w-8" aria-hidden="true">
          <circle cx="10" cy="7" r="5" fill="#D9FFF1" />
          <circle cx="18" cy="7" r="5" fill="#3DDC97" />
        </svg>
        <span className="mt-0.5 text-[11px] font-bold tracking-tight text-[#7CFFD0]">yappy</span>
      </span>
    </Mark>
  );
}

function HandshakeMark() {
  return (
    <Mark name="Pago en persona">
      <svg viewBox="0 0 64 36" className="h-7 w-12" fill="currentColor" aria-hidden="true">
        <path d="M0 12h14c2 0 3 2 5 4l6 2c2-6 8-8 13-4 4-5 11-6 16-2l6 3h4v7h-6l-4 2c-6 3-12 1-16-3l-2 5c-4 2-9 1-12-2l-6 2c-3 1-6-1-8-3H0v-6z" />
      </svg>
    </Mark>
  );
}

function TerminalMark() {
  return (
    <Mark name="Terminal de pago">
      <svg viewBox="0 0 48 36" className="h-8 w-10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M16 8c5.5-3.4 12.5-3.4 18 0" />
        <path d="M32 6.2 35.2 9l-3.6.8" />
        <rect x="8" y="12" width="32" height="12" rx="5" />
        <rect x="18" y="15.5" width="12" height="5" rx="1" />
        <path d="M32 28c-5.5 3.4-12.5 3.4-18 0" />
        <path d="M16 29.8 12.8 27l3.6-.8" />
      </svg>
    </Mark>
  );
}

function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M7 3.5h3.2l1.2 3.2-2 1.2a12 12 0 0 0 5.7 5.7l1.2-2 3.2 1.2V16c0 1.2-.9 2.3-2.1 2.5C11.2 19.4 4.6 12.8 5.5 6.6 5.7 5.4 6.8 4.5 8 4.5" />
      <path d="M15 5.5c1.2.4 2.1 1.3 2.5 2.5" />
      <path d="M15 2.8c2.2.7 3.9 2.4 4.6 4.6" />
    </svg>
  );
}

function WhatsAppIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="currentColor" aria-hidden="true">
      <path d="M12 3.2A8.7 8.7 0 0 0 4.6 16.3L3.4 20.6l4.4-1.1A8.7 8.7 0 1 0 12 3.2zm4.9 12.3c-.2.6-1.2 1.1-1.7 1.2-.4.1-.9.2-2.6-.5-2.2-.9-3.6-3.1-3.7-3.3-.1-.2-1-1.3-1-2.5s.6-1.8.9-2c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .5.4.2.6.7 2 .7 2.1.1.1 0 .3-.1.4l-.4.5c-.1.2-.3.3-.1.6.2.3.7 1.2 1.6 1.9 1.1.8 2 1.1 2.3 1.2.3.1.4 0 .6-.2l.5-.6c.1-.2.3-.2.5-.1.2.1 1.5.7 1.7.8.2.1.4.2.4.3 0 .3-.1.8-.4 1.2z" />
    </svg>
  );
}

function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3.5" y="5.5" width="17" height="13" rx="1.5" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  );
}

function SocialIcon({ name }: { name: string }) {
  if (name === "Instagram") {
    return (
      <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
        <circle cx="12" cy="12" r="3.6" />
        <circle cx="17.2" cy="6.8" r="0.8" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (name === "Facebook") {
    return (
      <svg viewBox="0 0 24 24" className="h-7 w-7" aria-hidden="true">
        <rect width="24" height="24" rx="5" fill="currentColor" />
        <path
          fill="#214C9B"
          d="M13.4 18.5v-5.2h1.8l.3-2h-2.1V10c0-.6.2-1 .9-1H15.6V7.1c-.3 0-.9-.1-1.7-.1-1.7 0-2.8 1-2.8 2.9v1.4H9.2v2h1.9v5.2h2.3z"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="h-7 w-7" fill="currentColor" aria-hidden="true">
      <path d="M14.2 3.2c.3 2.2 1.6 3.8 3.8 4.2v2.3a6.4 6.4 0 0 1-3.8-1.2v6.2c0 3.1-2.4 5.4-5.4 5.4S3.4 18 3.4 14.8c0-3 2.3-5.3 5.2-5.4v2.4c-1.5.1-2.6 1.3-2.6 2.8 0 1.6 1.2 2.8 2.8 2.8s2.6-1.2 2.6-2.8V3.2h2.8z" />
    </svg>
  );
}
