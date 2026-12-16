import { QuoteScreen } from "@/components/forms/QuoteScreen";
import { JsonLd } from "@/components/seo/JsonLd";
import { pageMetadata } from "@/lib/seo";
import { breadcrumbJsonLd } from "@/lib/schema";

type Search = Record<string, string | string[] | undefined>;

export const metadata = pageMetadata({
  title: "Tu próximo viaje empieza aquí | Multialquileres Panamá",
  description:
    "Completa tus datos y envía la cotización de Multialquileres Panamá por correo o WhatsApp. El equipo la recibe enseguida.",
  path: "/es/cotizar/",
});

function one(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function QuotePage({ searchParams }: { searchParams: Promise<Search> }) {
  const query = await searchParams;
  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Inicio", path: "/es/" },
          { name: "Cotizar", path: "/es/cotizar/" },
        ])}
      />
      <QuoteScreen
        vehicleSlug={one(query.vehiculo)}
        defaults={{
          entrega: one(query.entrega),
          devolucion: one(query.devolucion) || one(query.entrega),
          desde: one(query.desde),
          hasta: one(query.hasta),
          horaDesde: one(query.horaDesde),
          horaHasta: one(query.horaHasta),
        }}
      />
    </>
  );
}
