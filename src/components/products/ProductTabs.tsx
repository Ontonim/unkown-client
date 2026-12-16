"use client";

import type { ReactNode } from "react";
import { useDocuments } from "@/hooks/browse/useBrowseScreens";
import { useChoice } from "@/hooks/ui/useUi";
import { categoryLabel, countriesText, formatBytes, productTabs, startTab, type ProductTabId } from "@/lib/browse/format";
import { formatCents } from "@/lib/utils/format";
import type { ProductDetail } from "@/types/browse";
import { Icon, Tabs } from "@/components/ui";
import { QuestionsPanel, UpdatesPanel } from "./Conversation";
import { SalesPanel } from "./SalesPanel";

type TabId = ProductTabId;


function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3 text-sm">
      <dt className="text-ink-500">{label}</dt>
      <dd className="tabular text-right font-medium text-ink-900">{children}</dd>
    </div>
  );
}

function Overview({ product }: { product: ProductDetail }) {
  const money = (c: number) => formatCents(c, product.campaign.currency);
  return (
    <div className="space-y-6">
      <p className="text-[15px] leading-relaxed whitespace-pre-line text-ink-700">{product.description}</p>
      {/* The plan, minimum and space left are on the panel above; only what isn't said there. */}
      <dl className="divide-y divide-sand-200 border-y border-sand-200">
        <Fact label="Category">{categoryLabel(product.category)}</Fact>
        <Fact label="Sold in">{countriesText(product.company.countries, 4)}</Fact>
        <Fact label="You can invest">
          {money(product.limits.minInvestmentCents)} to {money(product.limits.maxInvestmentCents)}
        </Fact>
      </dl>
      <section aria-labelledby="risks-title">
        <h3 id="risks-title" className="text-[15px] font-semibold text-ink-900">
          Risks
        </h3>
        <div className="mt-3">
          <Risks risks={product.risks} />
        </div>
      </section>
    </div>
  );
}

function HowProfit({ product }: { product: ProductDetail }) {
  const { priceCents, marginPercent, currency } = product.metrics;
  const share = product.investorSharePercent;
  const example =
    priceCents !== null && marginPercent !== null
      ? (() => {
          const profit = Math.round((priceCents * marginPercent) / 100);
          const toInvestors = Math.round((profit * share) / 100);
          return { price: formatCents(priceCents, currency), profit: formatCents(profit, currency), toInvestors: formatCents(toInvestors, currency) };
        })()
      : null;

  return (
    <div className="space-y-4 text-[15px] leading-relaxed text-ink-700">
      <p>
        The company sells the product and reports its sales and costs every hour. Investors share{" "}
        <strong className="font-semibold text-ink-900">{share}%</strong> of the product&apos;s net profit. Each investor&apos;s part
        depends on how much they have in and for how long.
      </p>
      {example && (
        <div className="rounded-2xl bg-sand-50 p-4 text-sm">
          <p className="label-mono text-ink-400">Example: one unit sold</p>
          <dl className="mt-2 space-y-1.5">
            <div className="flex justify-between gap-4"><dt>Price</dt><dd className="tabular font-medium text-ink-900">{example.price}</dd></div>
            <div className="flex justify-between gap-4"><dt>Profit at {marginPercent}% margin</dt><dd className="tabular font-medium text-ink-900">{example.profit}</dd></div>
            <div className="flex justify-between gap-4 border-t border-sand-200 pt-1.5"><dt>Shared by investors ({share}%)</dt><dd className="tabular font-semibold text-ink-900">{example.toInvestors}</dd></div>
          </dl>
        </div>
      )}
      <p>
        That profit, or loss, moves the product&apos;s <strong className="font-semibold text-ink-900">unit value</strong>. Your
        return is the change in unit value between when you invest and when your money comes back, after fees.
      </p>
      <p className="text-sm text-ink-500">Estimates use past results. They are not guaranteed, and you can lose money on the High risk plan.</p>
    </div>
  );
}

function Risks({ risks }: { risks: string[] }) {
  if (risks.length === 0) return <p className="text-sm text-ink-500">The company hasn&apos;t listed any risks yet. Every investment can lose money.</p>;
  return (
    <ul className="space-y-3">
      {risks.map((r) => (
        <li key={r} className="flex gap-3 text-[15px] text-ink-700">
          <Icon name="alert" className="mt-0.5 size-5 shrink-0 text-caution-700" />
          {r}
        </li>
      ))}
    </ul>
  );
}

function Documents({ product }: { product: ProductDetail }) {
  const { busy, error, openDoc } = useDocuments(product.slug);

  if (product.documents.length === 0) return <p className="text-sm text-ink-500">No documents shared yet.</p>;
  return (
    <div>
      {error && <p className="mb-3 text-[13px] font-medium text-danger-700">{error}</p>}
      <ul className="divide-y divide-sand-200 rounded-2xl border border-sand-200">
        {product.documents.map((d) => (
          <li key={d.id}>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => void openDoc(d.id)}
              className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left hover:bg-sand-50 disabled:opacity-70"
            >
              <Icon name="document" className="size-5 shrink-0 text-ink-900" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-ink-900">{d.title}</span>
                <span className="block text-xs text-ink-500 uppercase">
                  {d.type} · {formatBytes(d.sizeBytes)}
                </span>
              </span>
              <span className="text-xs font-semibold text-navy-700">{busy === d.id ? "Opening…" : "Open"}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The product page's tabs. Sales, Updates and Q and A load when first opened, to keep the page light on phones. */
export function ProductTabs({ product, canAsk, initialTab = "overview" }: { product: ProductDetail; canAsk: boolean; initialTab?: TabId }) {
  const tabs = productTabs(product);
  const { value: tab, choose: setTab } = useChoice<TabId>(startTab(tabs, initialTab));
  return (
    <Tabs label="About this product" tabs={tabs} value={tab} onChange={setTab}>
      {tab === "overview" && <Overview product={product} />}
      {tab === "sales" && <SalesPanel slug={product.slug} />}
      {tab === "profit" && <HowProfit product={product} />}
      {tab === "documents" && <Documents product={product} />}
      {tab === "updates" && <UpdatesPanel slug={product.slug} />}
      {tab === "questions" && <QuestionsPanel slug={product.slug} canAsk={canAsk} />}
    </Tabs>
  );
}
