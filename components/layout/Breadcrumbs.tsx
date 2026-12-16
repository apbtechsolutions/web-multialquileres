import Link from "next/link";

export type Crumb = { name: string; path: string };

export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Miga de pan" className="text-sm">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          const home = item.path === "/es/";
          return (
            <li key={item.path} className="flex items-center gap-1.5">
              {index > 0 ? <ArrowIcon /> : null}
              {last ? (
                <span aria-current="page" className="inline-flex items-center gap-1.5 font-medium text-brand">
                  {home ? <HomeIcon /> : null}
                  {item.name}
                </span>
              ) : (
                <Link href={item.path} className="inline-flex items-center gap-1.5 text-brand hover:underline">
                  {home ? <HomeIcon /> : null}
                  {item.name}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function HomeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1z" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-brand" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M5 12h12" />
      <path d="m13 7 5 5-5 5" />
    </svg>
  );
}
