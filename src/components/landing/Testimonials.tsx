import { testimonials } from "@/data/site";

/** Editorial layout: one lead quote, the rest as a quieter row beneath. */
export function Testimonials() {
  const [lead, ...rest] = testimonials;

  return (
    <div>
      <figure className="reveal max-w-5xl">
        <blockquote className="display text-[1.85rem] text-ink-900 sm:text-[2.75rem] lg:text-5xl">
          <span className="text-green-600">“</span>
          {lead.quote}
          <span className="text-green-600">”</span>
        </blockquote>
        <figcaption className="mt-8 flex items-center gap-3 text-sm">
          <span className="h-px w-8 bg-ink-900/30" aria-hidden="true" />
          <span className="font-medium text-ink-900">{lead.name}</span>
          <span className="text-ink-500">{lead.role}</span>
        </figcaption>
      </figure>

      <div className="mt-16 grid grid-cols-1 border-t border-ink-900/10 md:grid-cols-2">
        {rest.map((t, i) => (
          <figure
            key={i}
            className={
              i === 1
                ? "reveal border-t border-ink-900/10 pt-8 md:border-t-0 md:border-l md:pt-10 md:pl-10"
                : "reveal pt-8 md:pt-10 md:pr-10"
            }
          >
            <blockquote className="text-lg leading-relaxed text-ink-700">“{t.quote}”</blockquote>
            <figcaption className="mt-6 text-sm">
              <span className="font-medium text-ink-900">{t.name}</span>
              <span className="text-ink-500"> · {t.role}</span>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
