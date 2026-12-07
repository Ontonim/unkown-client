import type { CSSProperties } from "react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { deals } from "@/data/deals";
import { formatMoney } from "@/lib/utils/format";
import { AuthShell } from "@/components/auth/AuthShell";
import { RedirectIfSignedIn } from "@/components/auth/RedirectIfSignedIn";
import { LoginForm, LoginFormWithParams } from "@/components/auth/LoginForm";
import { Icon } from "@/components/ui";

export const metadata: Metadata = {
  title: "Sign in",
  description:
    "Sign in to your Unisonex portal to access investment opportunities, data rooms, and portfolio performance.",
};

// SAMPLE portfolio for the decorative preview.
const holdings = [
  { deal: deals[0], amount: 5_000, change: "+9.8%" },
  { deal: deals[1], amount: 3_500, change: "+14.2%" },
  { deal: deals[2], amount: 2_000, change: "+6.1%" },
];
const spark = [12, 14, 13, 17, 16, 19, 22, 21, 25, 27, 26, 31];

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <>
      <Suspense fallback={null}>
        <RedirectIfSignedIn searchParams={searchParams} />
      </Suspense>
      <AuthShell
        eyebrow="Investor portal"
        title="Welcome back."
        accent="Your portfolio is waiting."
        panel={<PortfolioPreview />}
      >
        <Suspense fallback={<LoginForm />}>
          <LoginFormWithParams />
        </Suspense>
      </AuthShell>
    </>
  );
}

function PortfolioPreview() {
  const total = holdings.reduce((sum, h) => sum + h.amount, 0);
  const max = Math.max(...spark);
  const min = Math.min(...spark);
  const points = spark
    .map(
      (v, i) =>
        `${(i / (spark.length - 1)) * 100},${36 - ((v - min) / (max - min)) * 32}`,
    )
    .join(" ");

  return (
    <div
      aria-hidden="true"
      className="max-w-md rounded-2xl border border-white/10 bg-white/[0.04] p-6"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="label-mono text-navy-300">Portfolio value</p>
          <p className="mt-2 text-4xl font-medium tracking-[-0.03em] text-white tabular">
            {formatMoney(total * 1.104)}
          </p>
        </div>
        <span className="label-mono rounded-full bg-green-400 px-2.5 py-1 text-navy-950">
          +10.4%
        </span>
      </div>

      <svg
        viewBox="0 0 100 40"
        preserveAspectRatio="none"
        className="mt-5 h-16 w-full"
      >
        <polyline
          points={points}
          fill="none"
          stroke="#10a37f"
          strokeWidth="1.6"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      <ul className="mt-5 divide-y divide-white/10 border-t border-white/10">
        {holdings.map(({ deal, amount, change }, i) => (
          <li key={deal.slug} className="flex items-center gap-3 py-3 text-sm">
            <span className="label-mono flex size-8 shrink-0 items-center justify-center rounded-md bg-white/10 text-white">
              {deal.initials}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-white">{deal.name}</span>
              <span className="mt-1 block h-1 overflow-hidden rounded-full bg-white/10">
                <span
                  className="grow-x-in block h-full rounded-full bg-navy-300"
                  style={
                    {
                      width: `${(amount / total) * 100}%`,
                      "--d": `${700 + i * 120}ms`,
                    } as CSSProperties
                  }
                />
              </span>
            </span>
            <span className="text-right tabular">
              <span className="block text-white">{formatMoney(amount)}</span>
              <span className="block text-xs text-green-400">{change}</span>
            </span>
          </li>
        ))}
      </ul>

      <p className="mt-4 flex items-center gap-2 text-xs text-navy-300">
        <Icon name="vault" className="size-4" />
        Held in segregated escrow until each round closes.
      </p>
    </div>
  );
}
