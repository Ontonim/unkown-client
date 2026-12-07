import { payoutFeePercent } from "@/data/site";
import { Icon, type IconName } from "@/components/ui";
import { cn } from "@/lib/utils/cn";

type Node = { icon: IconName; title: string; body: string; tone: "navy" | "gold" | "success" };

const nodes: Node[] = [
  { icon: "users", title: "Investor", body: "Sends USDT or USDC after KYC", tone: "navy" },
  { icon: "vault", title: "Escrow", body: "Segregated, held by [Custodian]", tone: "gold" },
  { icon: "building", title: "Company", body: "Receives funds at round close", tone: "navy" },
];

/** Shows how money moves in and back out, and where the fee is taken. */
export function EscrowFlow() {
  return (
    <div className="rounded-3xl border border-sand-200 bg-surface p-6 shadow-lift sm:p-10">
      <p className="text-sm font-semibold text-ink-900">How money moves</p>
      <p className="mt-1 text-sm text-ink-500">Your money never passes through our operating accounts.</p>

      {/* Investment leg */}
      <ol className="mt-8 grid gap-3 md:grid-cols-[1fr_auto_1fr_auto_1fr] md:items-center">
        {nodes.map((n, i) => (
          <li key={n.title} className="contents">
            <FlowNode node={n} />
            {i < nodes.length - 1 && <Arrow label={i === 0 ? "Invest" : "Round closes"} />}
          </li>
        ))}
      </ol>

      {/* Return leg */}
      <div className="mt-8 rounded-2xl bg-sand-50 p-5 ring-1 ring-sand-200 sm:p-6">
        <p className="text-xs font-semibold tracking-[0.14em] text-green-700 uppercase">When the company pays out</p>
        <ol className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
          {[
            ["1", "Company pays the return into escrow"],
            ["2", `Escrow deducts ${payoutFeePercent}% of your profit only`],
            ["3", "The rest lands in your account"],
          ].map(([n, t]) => (
            <li key={n} className="flex items-start gap-3">
              <span className="label-mono w-5 shrink-0 pt-0.5 text-ink-400 tabular">
                0{n}
              </span>
              <span className="text-ink-700">{t}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function FlowNode({ node }: { node: Node }) {
  return (
    <div
      className={cn(
        "flex items-center gap-4 rounded-2xl p-4 ring-1 md:flex-col md:p-6 md:text-center",
        node.tone === "gold" ? "bg-green-100 ring-green-200" : "bg-navy-50 ring-navy-100",
      )}
    >
      <span
        className={cn(
          "flex size-12 shrink-0 items-center justify-center rounded-xl text-white",
          node.tone === "gold" ? "bg-green-500" : "bg-navy-800",
        )}
      >
        <Icon name={node.icon} className="size-6" />
      </span>
      <span>
        <span className="block font-semibold text-ink-900">{node.title}</span>
        <span className="mt-0.5 block text-xs text-ink-500">{node.body}</span>
      </span>
    </div>
  );
}

function Arrow({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2 pl-8 text-xs font-medium text-ink-500 md:flex-col md:pl-0" aria-hidden="true">
      <Icon name="arrowDown" className="size-5 text-green-500 md:hidden" />
      <Icon name="arrowRight" className="hidden size-5 text-green-500 md:block" />
      {label}
    </div>
  );
}
