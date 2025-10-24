import type { PortfolioItem } from "@/types/portfolio";

interface PortfolioGridProps {
  items: PortfolioItem[];
}

export function PortfolioGrid({ items }: PortfolioGridProps) {
  if (!items.length) {
    return null;
  }

  return (
    <section className="space-y-4">
      <header>
        <h2 className="text-lg font-semibold text-slate-900">Portfolio</h2>
        <p className="text-sm text-slate-600">Recent work shared by this professional.</p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        {items.map((item) => (
          <article key={item.id} className="flex flex-col gap-3 rounded-2xl border border-slate-200 p-5 shadow-sm">
            {item.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.imageUrl} alt={item.title} className="h-44 w-full rounded-xl object-cover" />
            ) : null}
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-slate-900">{item.title}</h3>
              {item.description ? <p className="text-sm text-slate-600 line-clamp-3">{item.description}</p> : null}
              {item.projectUrl ? (
                <a
                  href={item.projectUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center text-xs font-medium text-slate-700 underline underline-offset-4 hover:text-slate-900"
                >
                  View project ↗
                </a>
              ) : null}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
