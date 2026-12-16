import { withdrawalFeePercent } from "@/data/site";
import { AsideCard, HelpPoints, SupportLine } from "@/components/app-shell/PageLayout";

/*
 * The side column of the wallet's task screens on desktop: how the task works,
 * in a few short points, and who to ask. Only what the screens themselves
 * already promise.
 */

export function DepositAside() {
  return (
    <AsideCard title="How deposits work">
      <HelpPoints
        points={[
          { icon: "coins", text: "Send USDT from your own crypto wallet or exchange." },
          { icon: "alert", text: "Pick the network you're sending on. It must match, or the coins may be lost." },
          { icon: "clock", text: "Whatever arrives is added to your Available balance once the blockchain confirms it, 1 coin = $1.00." },
          { icon: "wallet", text: "We don't charge to deposit. Your wallet or exchange takes its network fee to send." },
        ]}
      />
      <SupportLine />
    </AsideCard>
  );
}

export function WithdrawAside() {
  return (
    <AsideCard title="How withdrawals work">
      <HelpPoints
        points={[
          { icon: "shield", text: "We only send money to a wallet you saved and confirmed with a code." },
          { icon: "clock", text: "A new address is ready once you confirm it. You can add one every 4 hours." },
          { icon: "coins", text: `Withdrawals take profit first. Our fee is ${withdrawalFeePercent}% of the profit part only; the review shows the exact amount.` },
          { icon: "lock", text: "Money in an investment can be withdrawn once it is back in Available." },
        ]}
      />
      <SupportLine />
    </AsideCard>
  );
}

export function AddressesAside() {
  return (
    <AsideCard title="Keeping withdrawals safe">
      <HelpPoints
        points={[
          { icon: "shield", text: "We only send money to the addresses on this list." },
          { icon: "key", text: "We text you a code to confirm each new address." },
          { icon: "clock", text: "A new address is ready once you confirm it. You can add one every 4 hours." },
          { icon: "alert", text: "Use a wallet you control, on the right network. We can't get coins back from an address that isn't yours." },
        ]}
      />
      <SupportLine />
    </AsideCard>
  );
}

export function TransactionAside() {
  return (
    <AsideCard title="Something not right?">
      <p className="text-sm text-ink-700">Email us the date and amount, and the transaction hash if it has one. We&apos;ll look into it.</p>
      <SupportLine />
    </AsideCard>
  );
}
