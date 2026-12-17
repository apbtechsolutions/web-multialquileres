import { TermsDocument } from "@/components/content/TermsDocument";
import { JsonLd } from "@/components/seo/JsonLd";
import { pageMetadata } from "@/lib/seo";
import { breadcrumbJsonLd } from "@/lib/schema";

export const metadata = pageMetadata({
  title: "Términos y condiciones | Multialquileres Panamá",
  description:
    "Términos y condiciones de MultiAlquileres Panamá y Grupo Cáceres S.A. para reservas, documentos, cancelaciones, depósitos y uso del vehículo.",
  path: "/es/terminos-y-condiciones/",
});

export default function TermsPage() {
  const crumbs = [
    { name: "Inicio", path: "/es/" },
    { name: "Términos y Condiciones", path: "/es/terminos-y-condiciones/" },
  ];
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      <TermsDocument />
    </>
  );
}
