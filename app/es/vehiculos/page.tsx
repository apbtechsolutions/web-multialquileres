import { Suspense } from "react";
import { FleetExplorer } from "@/components/vehicles/FleetExplorer";
import { PageIntro } from "@/components/layout/PageIntro";
import { JsonLd } from "@/components/seo/JsonLd";
import { allVehicles } from "@/lib/fleet";
import { loadPublishedFleet } from "@/lib/hub360/fleet";
import { pageMetadata } from "@/lib/seo";
import { breadcrumbJsonLd } from "@/lib/schema";
import { formatUsd } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Catálogo de autos en alquiler en Panamá | Multialquileres",
  description:
    "Consulta los modelos publicados por Multialquileres Panamá: SUV, hatchback, sedán, pickup y busito, con tarifa diaria de referencia.",
  path: "/es/vehiculos/",
});

export const dynamic = "force-dynamic";

export default function VehiclesPage() {
  const crumbs = [
    { name: "Inicio", path: "/es/" },
    { name: "Vehículos", path: "/es/vehiculos/" },
  ];

  return (
    <>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <Suspense
        fallback={
          <PageIntro
            crumbs={crumbs}
            eyebrow="Flota"
            title="Autos publicados para alquilar en Panamá"
            intro="Cargando el catálogo publicado…"
          />
        }
      >
        <VehiclesContent />
      </Suspense>
    </>
  );
}

async function VehiclesContent() {
  const fleet = await loadPublishedFleet();
  const vehicles = allVehicles(fleet);
  const prices = vehicles.map((item) => item.fromPrice).filter((price): price is number => price != null);
  const crumbs = [
    { name: "Inicio", path: "/es/" },
    { name: "Vehículos", path: "/es/vehiculos/" },
  ];

  return (
    <>
      <PageIntro
        crumbs={crumbs}
        eyebrow="Flota"
        title="Autos publicados para alquilar en Panamá"
        intro={
          vehicles.length
            ? `La flota de APBHUB360 reúne ${vehicles.length} modelos en ${fleet.length} ${fleet.length === 1 ? "categoría" : "categorías"}.${prices.length ? ` Las tarifas de referencia van de ${formatUsd(Math.min(...prices))} a ${formatUsd(Math.max(...prices))} por día.` : ""} Filtra por categoría, transmisión, combustible o pasajeros y pide la cotización del modelo que te interese.`
            : "El catálogo muestra los autos publicados para alquilar."
        }
      />
      <div className="mx-auto max-w-6xl px-4 py-10">
        <FleetExplorer fleet={fleet} />
      </div>
    </>
  );
}
