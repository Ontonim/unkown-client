import Link from "next/link";
import { brand } from "@/data/site";
import { Icon, type IconName } from "@/components/ui";

const guides: { title: string; body: string; href: string; icon: IconName }[] = [
  { title: "How Unisonex works", body: "How your money reaches a business abroad, and how it comes back.", href: "/how-it-works", icon: "globe" },
  { title: "Low risk or High risk?", body: "Locked for 7 or 15 days, or back in 24 hours with a profit or a loss.", href: "/faq", icon: "scale" },
  { title: "What we charge", body: "Two fees, both only on profit. There's a calculator.", href: "/fees", icon: "coins" },
  { title: "How we check a business", body: "What every company goes through before it's listed.", href: "/due-diligence", icon: "shield" },
];

/** A short reading list for new investors: one card of rows on phones, two columns on wider screens. */
export function LearnSection() {
  return (
    <section aria-labelledby="learn-title">
      <h2 id="learn-title" className="text-[17px] font-semibold tracking-[-0.015em] text-ink-900 lg:text-lg">
        New to this? Start here
      </h2>
      <ul className="mt-3 divide-y divide-sand-200 overflow-hidden rounded-3xl border border-sand-200 bg-white sm:grid sm:grid-cols-2 sm:divide-y-0 sm:gap-px sm:bg-sand-200">
        {guides.map((g) => (
          <li key={g.title} className="bg-white">
            <Link href={g.href} className="group flex items-center gap-3.5 px-4 py-3.5 transition-colors hover:bg-sand-50">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-navy-50 text-navy-700">
                <Icon name={g.icon} className="size-5" strokeWidth={1.7} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-medium text-ink-900">{g.title}</span>
                <span className="mt-0.5 block text-[13px] leading-snug text-ink-500">{g.body}</span>
              </span>
              <Icon name="chevronRight" className="size-4 shrink-0 text-ink-400 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </li>
        ))}
      </ul>
      {/* Help: who to reach and when, with the two ways in as buttons. */}
      <div className="mt-4 rounded-3xl bg-sand-50 p-4 sm:flex sm:items-center sm:gap-4 sm:p-5">
        <div className="flex items-start gap-3.5 sm:flex-1">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-white text-navy-700 shadow-[0_1px_2px_rgb(11_31_58/0.06)]">
            <Icon name="mail" className="size-5" strokeWidth={1.7} />
          </span>
          <div className="min-w-0">
            <p className="text-[15px] font-semibold text-ink-900">Still stuck?</p>
            <p className="mt-0.5 text-[13px] leading-snug text-ink-500">
              Our team replies {brand.hours}.
            </p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 sm:mt-0 sm:flex sm:shrink-0">
          <Link
            href="/faq"
            className="inline-flex h-11 items-center justify-center rounded-full border border-sand-200 bg-white px-4 text-sm font-semibold text-ink-900 transition-colors hover:border-navy-300"
          >
            Read the FAQ
          </Link>
          <a
            href={`mailto:${brand.supportEmail}`}
            title={brand.supportEmail}
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-navy-900 px-4 text-sm font-semibold text-white transition-colors hover:bg-navy-700"
          >
            Email support
          </a>
        </div>
      </div>
    </section>
  );
}
