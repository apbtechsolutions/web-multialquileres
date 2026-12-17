import Link from "next/link";
import terms from "@/data/terms-content.json";

const TOKEN = /(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g;

function RichText({ text }: { text: string }) {
  const parts = text.split(TOKEN);
  return (
    <>
      {parts.map((part, index) => {
        if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
          return <strong key={index}>{part.slice(2, -2)}</strong>;
        }
        const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (link) {
          const [, label, href] = link;
          if (href.startsWith("/")) {
            return (
              <Link key={index} href={href} className="text-[#2c82c9] hover:underline">
                {label}
              </Link>
            );
          }
          return (
            <a key={index} href={href} className="text-[#2c82c9] hover:underline">
              {label}
            </a>
          );
        }
        return <span key={index}>{part}</span>;
      })}
    </>
  );
}

function HomeIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
      <path d="M12 3.2 3 11h2v9h6v-6h2v6h6v-9h2L12 3.2z" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0 fill-black/55 transition-transform group-open:rotate-180" aria-hidden="true">
      <path d="M16.59 8.59 12 13.17 7.41 8.59 6 10l6 6 6-6z" />
    </svg>
  );
}

export function TermsDocument() {
  return (
    <article className="mx-auto w-full max-w-[1300px] px-5 pt-4 pb-16 text-[#626364]">
      <nav aria-label="Miga de pan" className="mb-4 text-sm">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link href="/es/" className="inline-flex items-center gap-1 text-[#0b74c7] hover:underline">
              <HomeIcon />
              Inicio
            </Link>
          </li>
          <li aria-hidden="true" className="text-[#626364]">
            /
          </li>
          <li>
            <span aria-current="page" className="text-[#202020]">
              Términos y Condiciones
            </span>
          </li>
        </ol>
      </nav>

      <h1 className="mb-6 text-[22px] leading-7 font-normal text-[#202020]">Términos y condiciones</h1>

      <div className="mb-4">
        {terms.intro.map((paragraph, index) => (
          <p key={index} className="mb-[12.8px] text-base leading-6">
            <RichText text={paragraph} />
          </p>
        ))}
      </div>

      <div>
        {terms.sections.map((section) => (
          <details key={section.title} className="group bg-white shadow-[0_2px_3px_rgba(0,0,0,0.2)]">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 px-4 py-3 text-base font-medium text-[#202020] marker:content-none [&::-webkit-details-marker]:hidden">
              <span>{section.title}</span>
              <ChevronIcon />
            </summary>
            <div className="px-4 pt-1 pb-4">
              {section.paragraphs.map((paragraph, index) => (
                <p key={index} className="mb-3 text-base leading-6 last:mb-0">
                  <RichText text={paragraph} />
                </p>
              ))}
            </div>
          </details>
        ))}
      </div>
    </article>
  );
}
