import Link from "next/link";
import { brand } from "@/data/site";

const guides = [
  { title: "How Unisonex works", body: "How your money reaches a business abroad, and how it comes back.", href: "/how-it-works" },
  { title: "Low risk or High risk?", body: "Locked for 7 or 15 days, or back in 24 hours with a profit or a loss.", href: "/faq" },
  { title: "What we charge", body: "Two fees, both only on profit. There's a calculator.", href: "/fees" },
  { title: "How we check a business", body: "What every company goes through before it's listed.", href: "/due-diligence" },
];

/** A short reading list for new investors: plain links, no cards. */
export function LearnSection() {
  return (
    <section aria-labelledby="learn-title" className="border-t border-sand-200 pt-8">
      <h2 id="learn-title" className="text-lg font-semibold tracking-[-0.01em] text-ink-900">
        New to this? Start here
      </h2>
      <ul className="mt-2 grid sm:grid-cols-2 sm:gap-x-10">
        {guides.map((g) => (
          <li key={g.title} className="border-b border-sand-200">
            <Link href={g.href} className="group block py-3.5">
              <span className="text-[15px] font-medium text-ink-900 underline-offset-4 group-hover:underline">{g.title}</span>
              <span className="mt-0.5 block text-sm text-ink-500">{g.body}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-sm text-ink-500">
        Still stuck?{" "}
        <Link href="/faq" className="font-medium text-navy-700 underline underline-offset-4">
          Read the FAQ
        </Link>{" "}
        or email{" "}
        <a href={`mailto:${brand.supportEmail}`} className="font-medium text-navy-700 underline underline-offset-4">
          {brand.supportEmail}
        </a>{" "}
        ({brand.hours}).
      </p>
    </section>
  );
}
