import { RequestForm } from "@/components/forms/RequestForm";
import { allVehicles } from "@/lib/fleet";
import { loadPublishedFleet } from "@/lib/hub360/fleet";
import { PageIntro } from "@/components/layout/PageIntro";
import { JsonLd } from "@/components/seo/JsonLd";
import { pageMetadata } from "@/lib/seo";
import { breadcrumbJsonLd } from "@/lib/schema";

export const dynamic = "force-dynamic";

type Search = Record<string, string | string[] | undefined>;

export const metadata = pageMetadata({
  title: "Solicitar cotización de alquiler de auto | Multialquileres",
  description:
    "Pide una cotización de alquiler de auto a Multialquileres Panamá con lugar, fechas y modelo. La página consulta disponibilidad y tarifa en APBHUB360 antes de enviarla por correo o WhatsApp.",
  path: "/es/cotizar/",
});

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function QuotePage({ searchParams }: { searchParams: Promise<Search> }) {
  const query = await searchParams;
  const crumbs = [
    { name: "Inicio", path: "/es/" },
    { name: "Cotizar", path: "/es/cotizar/" },
  ];
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <PageIntro
        crumbs={crumbs}
        eyebrow="Cotización"
        title="Solicita una cotización sin pagar en línea"
        intro="Indica lugar, fechas y el modelo. Consultamos disponibilidad y la tarifa real antes de enviar. Puedes recibir el resumen en tu correo o enviarlo por WhatsApp. El equipo lo ve en la bandeja de cotizaciones."
      />
      <div className="mx-auto max-w-3xl px-4 py-10">
        <RequestForm
          key={`${one(query.vehiculo)}|${one(query.entrega)}|${one(query.desde)}|${one(query.hasta)}`}
          intent="cotizacion"
          vehicles={allVehicles(await loadPublishedFleet())}
          defaultVehicle={one(query.vehiculo)}
          defaults={{
            entrega: one(query.entrega),
            devolucion: one(query.devolucion) || one(query.entrega),
            desde: one(query.desde),
            hasta: one(query.hasta),
            horaDesde: one(query.horaDesde),
            horaHasta: one(query.horaHasta),
          }}
        />
      </div>
    </>
  );
}
