import { brand, payoutFeePercent, withdrawalFeePercent } from "@/data/site";

export type FaqCategory = "Investing" | "Fees" | "Safety" | "Companies" | "Account";

export type Faq = { q: string; a: string; category: FaqCategory };

export const faqCategories: FaqCategory[] = ["Investing", "Fees", "Safety", "Companies", "Account"];

export const faqs: Faq[] = [
  {
    category: "Investing",
    q: "What exactly does Unisonex do with my money?",
    a: `We act as your broker. You choose a business; we invest your money in it, together with other investors' money, under one agreement. When the business pays profit, we keep ${payoutFeePercent}% of that profit and pay the rest to you.`,
  },
  {
    category: "Investing",
    q: "Why are the businesses in other countries?",
    a: "We look for established, profitable businesses in growing markets abroad that you could not easily invest in yourself. Every one passes the same five-stage review before we invest a single dollar.",
  },
  {
    category: "Investing",
    q: "Am I exposed to exchange rates?",
    a: "Yes. The businesses earn in their own currencies. We invest in US dollars and pay out in USDT or USDC, worth $1 each, so currency movements and any transfer restrictions in the business's country can reduce what reaches you.",
  },
  {
    category: "Fees",
    q: "How exactly does the platform make money?",
    a: `Two fees, both only on profit. We keep ${payoutFeePercent}% of the profit when an investment pays out, and ${withdrawalFeePercent}% of the profit part when you withdraw it. There is no fee to sign up, browse, deposit or invest, withdrawing the money you put in is free, and if an investment makes a loss you pay us nothing.`,
  },
  {
    category: "Fees",
    q: "Are there any hidden charges?",
    a: "No. There are no account, deposit or management fees. When you withdraw, you pay the blockchain's network fee to send the coins; we show it, with every other fee, before you confirm. Your own wallet or exchange may also charge a network fee to send coins to us.",
  },
  {
    category: "Fees",
    q: "When are the fees taken?",
    a: `The transaction fee is taken at payout: we work out your profit over what you invested, keep ${payoutFeePercent}% of it and put the rest in your wallet. The withdrawal fee is taken when you withdraw. Withdrawals take profit first, and the fee is ${withdrawalFeePercent}% of that profit part only.`,
  },
  {
    category: "Investing",
    q: "How do you decide which companies get listed?",
    a: "Every company goes through five stages: document verification, KYB screening, financial review, legal review and an independent investment committee vote. Around 6% of applicants make it through.",
  },
  {
    category: "Investing",
    q: "Can I lose money?",
    a: "Yes. Investing in private companies is high risk. Businesses can fail, returns are not guaranteed and you may lose some or all of your capital. Only invest money you can afford to leave untouched for several years.",
  },
  {
    category: "Investing",
    q: "Can I sell my investment before the term ends?",
    a: "Private investments are illiquid. You should expect to hold until the agreed term or an exit event. Where a secondary window is offered it will be stated on the listing.",
  },
  {
    category: "Investing",
    q: "What is the minimum I can invest?",
    a: "Each listing sets its own minimum, starting from $250. You can spread money across several companies to diversify.",
  },
  {
    category: "Safety",
    q: "Where is my money held before a round closes?",
    a: "In segregated escrow held by [Custodian], separate from our own operating accounts. If a round does not reach its target, your money is returned in full.",
  },
  {
    category: "Safety",
    q: "What happens if the platform stops trading?",
    a: "Your investments are held in your name through a nominee structure, not on our balance sheet. A nominated administrator would continue collecting from companies and paying investors.",
  },
  {
    category: "Safety",
    q: "Is the platform regulated?",
    a: `${brand.legalName} operates under ${brand.regulator}, ${brand.licence}. Our client-money arrangements are audited every year.`,
  },
  {
    category: "Companies",
    q: "Who are the investors, and will we deal with each of them?",
    a: "Verified individuals and family offices who invest through Unisonex. You deal only with us: we invest as one shareholder or lender, collect your payments and pay investors ourselves.",
  },
  {
    category: "Companies",
    q: "How are investors paid back?",
    a: "As agreed in your term sheet before the round opens: a share of profit, a share of revenue, note repayments or dividends. You pay Unisonex on the agreed dates; we handle every investor payout.",
  },
  {
    category: "Companies",
    q: "Can companies outside our listed countries apply?",
    a: "Yes, if you are registered and trading in your home country, have audited accounts and can receive and pay in US dollars. Our analysts confirm what applies in your jurisdiction.",
  },
  {
    category: "Companies",
    q: "What does a company need to apply?",
    a: "Incorporation documents, business licence and tax registration in your home country, two years of audited financial statements, recent bank statements, a cap table and a business plan with a clear use of funds. Documents not in English need a certified translation.",
  },
  {
    category: "Companies",
    q: "How long does company review take?",
    a: "Usually three to six weeks, depending on how complete your documents are and how quickly you answer our analysts' questions.",
  },
  {
    category: "Companies",
    q: "What happens if our application is declined?",
    a: "We tell you which stage you did not pass and why. Many companies reapply successfully once the issue is fixed.",
  },
  {
    category: "Account",
    q: "How do I add and withdraw money?",
    a: "In USDT or USDC only, on Tron (TRC-20), Ethereum (ERC-20) or BNB Smart Chain (BEP-20). Each coin counts as $1, and your balance is always shown in US dollars. To add money, send coins to the deposit address in your wallet. To withdraw, save one of your own wallet addresses and confirm it with a code by SMS. We don't take cards or bank transfers.",
  },
  {
    category: "Account",
    q: "Who can open an investor account?",
    a: "Adults who pass identity verification and our suitability questions. Some listings may be limited to investors who meet higher eligibility criteria.",
  },
  {
    category: "Account",
    q: "How long does verification take?",
    a: "Most investors are verified within ten minutes. If we need extra documents, our team will contact you within one business day.",
  },
];
