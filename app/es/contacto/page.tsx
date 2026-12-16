import { ContactForm } from "@/components/contact/ContactForm";
import { OfficeColumn, OfficeIntro } from "@/components/contact/OfficeColumn";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import { pageMetadata } from "@/lib/seo";
import { breadcrumbJsonLd } from "@/lib/schema";
import { absoluteUrl, site } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Contacto y sucursales de Multialquileres en Panamá",
  description:
    "Teléfono, correo y sucursales de Multialquileres Panamá: Vía Veneto, Plaza Granada, Tocumen, David y Panamá Pacífico.",
  path: "/es/contacto/",
});

export default function ContactPage() {
  const crumbs = [
    { name: "Inicio", path: "/es/" },
    { name: "Contáctanos", path: "/es/contacto/" },
  ];
  const contactJsonLd = {
    "@context": "https://schema.org",
    "@type": "ContactPage",
    name: "Contacto de Multialquileres Panamá",
    url: absoluteUrl("/es/contacto/"),
    mainEntity: { "@id": `${site.url}/#organization` },
  };

  return (
    <div className="relative overflow-hidden bg-[#f4f7fc]">
      <div aria-hidden="true" className="pointer-events-none absolute -top-24 right-0 h-72 w-[28rem] rounded-bl-[8rem] bg-[#dbe7ff]/80" />
      <div aria-hidden="true" className="pointer-events-none absolute top-10 -right-16 h-56 w-56 rounded-full bg-[#c9dcff]/70 blur-2xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -left-16 h-72 w-96 rounded-full bg-[#e4edff] blur-2xl" />
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <JsonLd data={contactJsonLd} />
      <div className="relative mx-auto max-w-6xl px-4 py-8">
        <Breadcrumbs items={crumbs} />
        <div className="mt-4 grid items-start gap-x-6 gap-y-6 lg:grid-cols-2">
          <div className="max-w-xl">
            <h1 className="text-3xl font-semibold tracking-tight text-brand-dark sm:text-4xl">Contáctanos</h1>
            <p className="mt-2 text-sm leading-6 text-muted">
              ¿Tienes una consulta? Escríbenos y nuestro equipo te responderá pronto. También puedes llamar o visitar la oficina que te quede más cerca.
            </p>
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-brand-dark lg:justify-end">
              <a className="inline-flex items-center gap-2 hover:underline" href={`mailto:${site.email}`}>
                <MailIcon />
                {site.email}
              </a>
              <span aria-hidden="true" className="hidden h-4 w-px bg-slate-300 sm:block" />
              <a className="inline-flex items-center gap-2 hover:underline" href={`tel:${site.officePhoneTel}`}>
                <PhoneIcon />
                {site.officePhone}
              </a>
            </div>
            <div className="mt-4 hidden lg:block">
              <OfficeIntro />
            </div>
          </div>
          <ContactForm />
          <OfficeColumn />
        </div>
      </div>
    </div>
  );
}

function MailIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 text-brand" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <rect x="3.5" y="5.5" width="17" height="13" rx="1.5" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 text-brand" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M7 3.5h2.5l1 3-1.7 1a11 11 0 0 0 5.2 5.2l1-1.7 3 1V16a2 2 0 0 1-2.2 2A14.5 14.5 0 0 1 5 7.7 2 2 0 0 1 7 5.5" />
    </svg>
  );
}
