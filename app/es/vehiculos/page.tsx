import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { HeroMedia } from "@/components/home/HeroMedia";
import { JsonLd } from "@/components/seo/JsonLd";
import { FleetExplorer } from "@/components/vehicles/FleetExplorer";
import { catalogBanner } from "@/data/hero";
import { loadPublishedFleet } from "@/lib/hub360/fleet";
import { pageMetadata } from "@/lib/seo";
import { breadcrumbJsonLd } from "@/lib/schema";

const intro =
  "Encuentra el auto ideal al mejor precio. Reserva fácilmente y disfruta de un servicio rápido, seguro y sin complicaciones.";

export const metadata = pageMetadata({
  title: "Alquiler de Autos | Multialquileres",
  description: intro,
  path: "/es/vehiculos/",
});

export const dynamic = "force-dynamic";

export default async function VehiclesPage() {
  const fleet = await loadPublishedFleet();
  const crumbs = [
    { name: "Inicio", path: "/es/" },
    { name: "Alquiler de Autos", path: "/es/vehiculos/" },
  ];

  return (
    <>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <section className="relative h-40 overflow-hidden bg-brand-dark sm:h-52" aria-label="Banner de alquiler de autos">
        <HeroMedia media={catalogBanner} />
      </section>
      <div className="mx-auto max-w-6xl px-4 py-4 sm:py-5">
        <Breadcrumbs items={crumbs} />
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-brand">Alquiler de Autos</h1>
        <div className="mt-2 h-px bg-[#d7e6fb]" />
        <p className="mt-3 text-base leading-6 text-muted">{intro}</p>
        <div className="mt-5">
          {fleet.some((category) => category.vehicles.length) ? (
            <FleetExplorer fleet={fleet} />
          ) : (
            <p className="text-sm text-muted">No se pudo leer la flota de producción. Vuelve a cargar la página.</p>
          )}
        </div>
      </div>
    </>
  );
}
