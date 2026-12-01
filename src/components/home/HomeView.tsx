import Link from "next/link";
import { getHome } from "@/lib/api/browse-data";
import { getWalletSummary } from "@/lib/api/investor-data";
import { IDENTITY_PATH } from "@/lib/kyc/steps";
import type { User } from "@/types/auth";
import { ProductGrid } from "@/components/products/ProductCard";
import { ButtonLink, ErrorState, Icon } from "@/components/ui";
import { AccountSummary } from "./AccountSummary";
import { ReturningSoon } from "./ReturningSoon";

function NextStep({ icon, title, children, href, action }: { icon: "fingerprint" | "wallet" | "coins"; title: string; children: string; href: string; action: string }) {
  return (
    <section className="rounded-2xl border border-sand-200 p-5">
      <span className="flex size-10 items-center justify-center rounded-xl bg-pine-50 text-pine-900">
        <Icon name={icon} className="size-5" />
      </span>
      <h2 className="mt-3 text-lg font-semibold text-ink-900">{title}</h2>
      <p className="mt-1 text-sm text-ink-500">{children}</p>
      <ButtonLink href={href} className="mt-4 w-full sm:w-auto">
        {action}
      </ButtonLink>
    </section>
  );
}

/**
 * Home changes with where the investor is (docs/investor-app-plan.md, Home):
 * identity check first, then money in, then their investments. Products to
 * explore are always below.
 */
export async function HomeView({ user }: { user: User }) {
  const [wallet, home] = await Promise.all([getWalletSummary(), getHome()]);
  const verified = user.kycStatus === "approved";
  const hasMoney = wallet.ok && wallet.data.totalCents > 0;
  const returning = home.ok ? home.data.returningSoon : [];

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink-900">Hello, {user.username}</h1>

      {!verified ? (
        <NextStep icon="fingerprint" title="Verify your identity to start" href={IDENTITY_PATH} action={user.kycStatus === "not_started" ? "Start identity check" : "See your identity check"}>
          {user.kycStatus === "pending"
            ? "We're checking your details. You can look around while you wait."
            : "It takes about 3 minutes. Then you can add money and invest."}
        </NextStep>
      ) : wallet.ok && !hasMoney ? (
        <NextStep icon="wallet" title="Add money to start" href="/app/wallet" action="Open wallet">
          Add money to your wallet, then pick a product to invest in.
        </NextStep>
      ) : (
        <AccountSummary />
      )}

      {returning.length > 0 && <ReturningSoon investments={returning} />}

      <section aria-labelledby="suggested-title" className="space-y-3">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="suggested-title" className="text-lg font-semibold text-ink-900">
            Open for investment
          </h2>
          <Link href="/app/explore" className="inline-flex h-11 items-center text-sm font-semibold text-pine-700 underline-offset-4 hover:underline">
            See all
          </Link>
        </div>
        {!home.ok ? (
          <ErrorState title="Products didn't load" message={home.error.message} className="rounded-2xl border border-sand-200" />
        ) : home.data.suggested.length === 0 ? (
          <p className="rounded-xl bg-sand-50 px-4 py-3 text-sm text-ink-700">Nothing is open right now. New products are added every week.</p>
        ) : (
          <ProductGrid products={home.data.suggested} />
        )}
      </section>
    </div>
  );
}
