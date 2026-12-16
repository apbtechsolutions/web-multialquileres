import { Breadcrumbs, type Crumb } from "@/components/layout/Breadcrumbs";

export function PageIntro({
  crumbs,
  eyebrow,
  title,
  intro,
}: {
  crumbs: Crumb[];
  eyebrow?: string;
  title: string;
  intro: string;
}) {
  return (
    <header className="bg-white">
      <div className="mx-auto max-w-6xl px-4 py-4">
        <Breadcrumbs items={crumbs} />
        {eyebrow ? <p className="mt-2 text-xs font-semibold tracking-wide text-brand uppercase">{eyebrow}</p> : null}
        <h1 className="mt-2 max-w-3xl text-2xl font-semibold tracking-tight text-brand sm:text-3xl">{title}</h1>
        <div className="mt-2 h-px bg-[#d7e6fb]" />
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">{intro}</p>
      </div>
    </header>
  );
}
