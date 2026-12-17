import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageIntro } from "@/components/layout/PageIntro";
import { JsonLd } from "@/components/seo/JsonLd";
import { VehicleCard } from "@/components/vehicles/VehicleCard";
import { findCategory } from "@/lib/fleet";
import { loadPublishedFleet } from "@/lib/hub360/fleet";
import { pageMetadata } from "@/lib/seo";
import { breadcrumbJsonLd } from "@/lib/schema";
import { formatUsd } from "@/lib/site";

type Params = { categoria: string };

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const { categoria } = await params;
  const category = findCategory(await loadPublishedFleet(), categoria);
  if (!category) return {};
  return pageMetadata({
    title: `${category.title} | Multialquileres`,
    description: category.summary,
    path: `/es/vehiculos/${category.slug}/`,
  });
}

export default async function CategoryPage({ params }: { params: Promise<Params> }) {
  const { categoria } = await params;
  const category = findCategory(await loadPublishedFleet(), categoria);
  if (!category) notFound();
  const crumbs = [
    { name: "Inicio", path: "/es/" },
    { name: "Vehículos", path: "/es/vehiculos/" },
    { name: category.name, path: `/es/vehiculos/${category.slug}/` },
  ];
  const examples = [...new Set(category.vehicles.map((vehicle) => vehicle.name))].slice(0, 4).join(", ");

  return (
    <>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <PageIntro
        crumbs={crumbs}
        eyebrow={category.name}
        title={category.title}
        intro={`${category.summary} Hay ${category.count} ${category.count === 1 ? "vehículo" : "vehículos"}${category.minPrice != null ? `, desde ${formatUsd(category.minPrice)} por día` : ""}. Entre ellos están ${examples}.`}
      />
      <div className="mx-auto max-w-6xl px-4 py-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {category.vehicles.map((vehicle) => (
            <VehicleCard
              key={`${vehicle.id}-${vehicle.slug}`}
              vehicle={vehicle}
              reserveHref={`/es/reservar/?vehiculo=${vehicle.slug}${vehicle.id ? `&unidad=${encodeURIComponent(String(vehicle.id))}` : ""}`}
            />
          ))}
        </div>
        <p className="mt-8 text-sm">
          <Link href="/es/vehiculos/" className="font-semibold text-brand hover:underline">
            Volver al catálogo completo
          </Link>
        </p>
      </div>
    </>
  );
}
