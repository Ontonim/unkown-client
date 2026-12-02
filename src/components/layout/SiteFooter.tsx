import Link from "next/link";
import { brand, footerColumns, riskWarning } from "@/data/site";
import { Monogram, Container } from "@/components/ui";

export function SiteFooter() {
  return (
    <footer className="border-t border-white/10 bg-pine-950 text-pine-200">
      <Container className="pt-16 sm:pt-20">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_1.6fr] lg:gap-20">
          <div className="min-w-0">
            <Link href="/" className="flex items-center gap-2.5" aria-label={`${brand.name} home`}>
              <Monogram inverted />
              <span className="text-[17px] font-semibold tracking-[-0.02em] text-white">{brand.name}</span>
            </Link>
            <p className="mt-6 max-w-sm text-[15px] leading-relaxed text-pine-200">{brand.tagline}</p>

            <dl className="mt-8 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="label-mono text-pine-300">Investor relations</dt>
                <dd className="mt-1.5">
                  <a href={`mailto:${brand.email}`} className="inline-flex min-h-6 items-center text-white hover:text-lime-200">
                    {brand.email}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="label-mono text-pine-300">Phone</dt>
                <dd className="mt-1.5 text-white tabular">{brand.phone}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="label-mono text-pine-300">Registered office</dt>
                <dd className="mt-1.5 text-white">{brand.address}</dd>
              </div>
            </dl>
          </div>

          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4">
            {footerColumns.map((col) => (
              <div key={col.title}>
                <p className="label-mono text-pine-300">{col.title}</p>
                <ul className="mt-5 space-y-3">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <Link href={link.href} className="text-sm text-pine-100 transition-colors hover:text-white">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        {/* Risk warning: regulators expect it on every page, so it stays readable, not buried. */}
        <div className="mt-16 grid grid-cols-1 gap-6 border-t border-white/10 pt-8 lg:grid-cols-[1fr_1.6fr] lg:gap-20">
          <p className="label-mono text-lime-400">Risk warning</p>
          <div className="space-y-4 text-[13px] leading-relaxed text-pine-200">
            <p className="text-pine-100">
              {riskWarning}{" "}
              <Link href="/legal/risk-warning" className="text-white underline decoration-white/30 underline-offset-4 hover:decoration-white">
                Read the full risk statement
              </Link>
            </p>
            <p>
              {brand.legalName} is authorised and regulated by {brand.regulator} ({brand.licence}). {brand.name} acts as
              a broker: it invests client money in businesses outside the client&apos;s home country under agreements made
              on clients&apos; behalf, and deducts a fee from realised profit only. We do not give investment advice; make
              your own decisions and seek independent advice if unsure.
            </p>
            <p>
              Listings are available only to verified users. Nothing on this site is an offer or solicitation to buy or
              sell securities in any jurisdiction where that would be unlawful.
            </p>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-3 border-t border-white/10 py-6 text-xs text-pine-300 sm:flex-row sm:items-center sm:justify-between">
          <p>© {brand.legalName}. All rights reserved.</p>
          <p className="label-mono">
            {brand.regulator} · {brand.licence}
          </p>
        </div>
      </Container>

      {/* Oversized wordmark, cropped at the bottom edge. */}
      <div aria-hidden="true" className="overflow-hidden">
        <p className="display -mb-[0.22em] text-center text-[27vw] leading-none font-medium tracking-[-0.06em] text-white/[0.05] select-none">
          {brand.name}
        </p>
      </div>
    </footer>
  );
}
