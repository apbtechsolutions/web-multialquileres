import { cookies } from "next/headers";
import { AccountAccess } from "@/components/account/AccountAccess";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { PageIntro } from "@/components/layout/PageIntro";
import { JsonLd } from "@/components/seo/JsonLd";
import { SESSION_COOKIE } from "@/lib/account/session";
import { pageMetadata } from "@/lib/seo";
import { breadcrumbJsonLd } from "@/lib/schema";

export const metadata = pageMetadata({
  title: "Iniciar sesión | Multialquileres Panamá",
  description:
    "Entra o regístrate en Multialquileres Panamá para ver tus reservas, si están activas y las novedades de su gestión.",
  path: "/es/iniciar-sesion/",
});

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ registro?: string }>;
}) {
  const params = await searchParams;
  const signedIn = Boolean((await cookies()).get(SESSION_COOKIE)?.value);
  const startOnRegister = params.registro === "1";
  const crumbs = [
    { name: "Inicio", path: "/es/" },
    { name: "Iniciar sesión", path: "/es/iniciar-sesion/" },
  ];
  return (
    <>
      <JsonLd data={breadcrumbJsonLd(crumbs)} />
      {signedIn ? (
        <PageIntro
          crumbs={crumbs}
          eyebrow="Cuenta"
          title="Tus reservas"
          intro="Aquí ves las reservas de tu cuenta, si están activas y qué cambió en su gestión."
        />
      ) : (
        <div className="mx-auto w-full min-w-0 max-w-3xl px-4 pt-8">
          <Breadcrumbs items={crumbs} />
        </div>
      )}
      <AccountAccess signedIn={signedIn} startOnRegister={startOnRegister} />
    </>
  );
}
