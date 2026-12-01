import { brand, payoutFeePercent, withdrawalFeePercent } from "@/data/site";

/**
 * DRAFT legal copy — structure only. Have qualified counsel write the final
 * text for your jurisdiction before launch.
 */
export type LegalDoc = {
  slug: string;
  title: string;
  summary: string;
  draft: boolean;
  sections: { heading: string; body: string[] }[];
};

export const legalDocs: LegalDoc[] = [
  {
    slug: "risk-warning",
    title: "Risk warning",
    summary: "Please read this before investing. Private-company investing is high risk.",
    draft: false,
    sections: [
      {
        heading: "Loss of investment",
        body: [
          "Most early-stage and growing businesses fail or do not grow as planned. If you invest in a business listed on our platform you may lose all or part of your investment.",
        ],
      },
      {
        heading: "Lack of liquidity",
        body: [
          "Private investments cannot be easily sold. You should expect to hold your investment until the end of its term or an exit event, which may take several years or may never happen.",
        ],
      },
      {
        heading: "Projected returns are not guaranteed",
        body: [
          "Projected returns shown on listings are estimates based on the company's plans and our analysis. Actual returns may be lower, delayed or nil.",
        ],
      },
      {
        heading: "Dilution",
        body: [
          "If a company raises more money later, your percentage ownership may fall, and later investors may receive rights that rank ahead of yours.",
        ],
      },
      {
        heading: "Diversification",
        body: [
          "Investing in private companies should be done only as part of a diversified portfolio. Do not invest money you may need in the short term.",
        ],
      },
      {
        heading: "Our role",
        body: [
          `${brand.name} reviews companies before listing them, but our review does not remove risk. We do not give investment advice. If you are unsure whether an investment is suitable, seek independent financial advice.`,
        ],
      },
    ],
  },
  {
    slug: "terms",
    title: "Terms of use",
    summary: "The agreement between you and the platform.",
    draft: true,
    sections: [
      { heading: "Who we are", body: [`${brand.legalName}, regulated by ${brand.regulator} (${brand.licence}).`] },
      { heading: "Eligibility", body: ["Who may open an account, and the checks we carry out."] },
      { heading: "Your account", body: ["Keeping your account secure, and what happens if it is misused."] },
      {
        heading: "Fees",
        body: [
          `Investors pay ${payoutFeePercent}% of realised profit, deducted at payout, and ${withdrawalFeePercent}% of the profit part of each withdrawal. Withdrawals take profit first. The blockchain network fee on a withdrawal is paid by the investor. No other investor fees apply.`,
        ],
      },
      { heading: "Investments", body: ["How commitments, escrow, round closing and refunds work."] },
      { heading: "Liability", body: ["The limits of our responsibility."] },
      { heading: "Changes and termination", body: ["How these terms may change, and how either party may end them."] },
    ],
  },
  {
    slug: "privacy",
    title: "Privacy policy",
    summary: "What personal data we collect, why, and your rights.",
    draft: true,
    sections: [
      { heading: "Data we collect", body: ["Identity, contact, financial and usage data."] },
      { heading: "Why we use it", body: ["Verification, legal obligations, running your account and improving the service."] },
      { heading: "Who we share it with", body: ["Identity-verification providers, our custodian and regulators, where required."] },
      { heading: "How long we keep it", body: ["Retention periods required by anti-money-laundering law."] },
      { heading: "Your rights", body: ["Access, correction, deletion and objection, and how to exercise them."] },
    ],
  },
  {
    slug: "complaints",
    title: "Complaints",
    summary: "How to raise a concern and what happens next.",
    draft: true,
    sections: [
      { heading: "How to complain", body: [`Email ${brand.supportEmail} with your account details and a description of the issue.`] },
      { heading: "What we will do", body: ["Acknowledge within two business days and send a final response within the regulatory deadline."] },
      { heading: "If you are not satisfied", body: ["Your right to refer the complaint to the relevant ombudsman or regulator."] },
    ],
  },
];

export const getLegalDoc = (slug: string) => legalDocs.find((d) => d.slug === slug);
