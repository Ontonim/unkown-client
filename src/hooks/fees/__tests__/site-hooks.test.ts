/** @jest-environment jsdom */
import { deals } from "@/data/deals";
import { faqs } from "@/data/faqs";
import { submitCompanyApplication } from "@/actions/public/companies";
import { useCompanyApplyForm, type CompanyApplyFields } from "@/hooks/companies/useCompanyApplication";
import { useFaqFilter } from "@/hooks/faq/useFaqFilter";
import { useFeeCalculator } from "@/hooks/fees/useFeeCalculator";
import { useDealFilters } from "@/hooks/opportunities/useDealFilters";
import { act, renderHook } from "@/test/render-hook";

jest.mock("@/actions/public/companies", () => ({ submitCompanyApplication: jest.fn() }));

const submitEvent = () => ({ preventDefault: jest.fn() }) as never;

describe("useFeeCalculator", () => {
  it("works out the payout and the bar's parts", () => {
    const { result } = renderHook(() => useFeeCalculator());
    expect(result.current).toMatchObject({ amount: 10_000, annualReturn: 14, years: 3, isLoss: false });
    const { principal, gain, fee } = result.current.shares;
    expect(principal + gain + fee).toBeCloseTo(100);

    act(() => {
      result.current.setAnnualReturn(-10);
      result.current.setAmount(1_000);
      result.current.setYears(1);
    });
    expect(result.current.isLoss).toBe(true);
    expect(result.current.result.fee).toBe(0);
    expect(result.current.shares.principal).toBeLessThan(100);
  });
});

describe("useFaqFilter", () => {
  it("filters by topic and by words in the question or answer", () => {
    const { result } = renderHook(() => useFaqFilter(faqs));
    expect(result.current.visible).toHaveLength(faqs.length);

    act(() => result.current.setCategory("Fees"));
    expect(result.current.visible.every((f) => f.category === "Fees")).toBe(true);

    act(() => {
      result.current.setCategory("All");
      result.current.setQuery("  ZZZ-nothing  ");
    });
    expect(result.current.visible).toHaveLength(0);

    const word = faqs[0].q.split(" ")[1];
    act(() => result.current.setQuery(word.toUpperCase()));
    expect(result.current.visible.length).toBeGreaterThan(0);
  });
});

describe("useDealFilters", () => {
  it("lists sectors, filters, sorts and resets", () => {
    const { result } = renderHook(() => useDealFilters(deals));
    expect(result.current.sectors[0]).toBe("All");
    expect(result.current.visible).toHaveLength(deals.length);

    const sector = deals[0].sector;
    act(() => result.current.setSector(sector));
    expect(result.current.visible.every((d) => d.sector === sector)).toBe(true);

    act(() => result.current.setRisk(deals[0].risk));
    expect(result.current.visible.every((d) => d.risk === deals[0].risk)).toBe(true);

    act(() => result.current.setQuery(deals[0].name.toLowerCase()));
    expect(result.current.visible.map((d) => d.slug)).toContain(deals[0].slug);

    for (const sort of ["funded", "minimum", "open", "closing"] as const) {
      act(() => result.current.setSort(sort));
      expect(result.current.sort).toBe(sort);
    }

    act(() => result.current.reset());
    expect(result.current).toMatchObject({ sector: "All", risk: "All", query: "" });
    expect(result.current.visible).toHaveLength(deals.length);
  });
});

describe("useCompanyApplyForm", () => {
  const empty: CompanyApplyFields = {
    company: "",
    country: "",
    registration: "",
    website: "",
    name: "",
    role: "",
    email: "",
    phone: "",
    sector: "energy",
    raise: "1m_3m",
    revenue: "under_1m",
    authorised: false,
    terms: false,
  };
  const filled: Partial<CompanyApplyFields> = {
    company: "Tea Co",
    country: "BD",
    registration: "C-1",
    name: "Amina",
    role: "CEO",
    email: "amina@tea.example",
    phone: "+8801712345678",
  };

  beforeEach(() => jest.mocked(submitCompanyApplication).mockReset());

  const fill = (result: { current: ReturnType<typeof useCompanyApplyForm> }, values: Partial<CompanyApplyFields>) =>
    act(() => {
      for (const [k, v] of Object.entries(values)) result.current.set(k as keyof CompanyApplyFields, v as never);
    });

  it("checks required fields, the email and both statements before sending", async () => {
    const { result } = renderHook(() => useCompanyApplyForm(empty));
    await act(() => result.current.handleSubmit(submitEvent()));
    expect(result.current.error).toMatch(/complete every field/);

    fill(result, { ...filled, email: "nope" });
    await act(() => result.current.handleSubmit(submitEvent()));
    expect(result.current.error).toMatch(/email/);

    fill(result, { email: "amina@tea.example" });
    await act(() => result.current.handleSubmit(submitEvent()));
    expect(result.current.error).toMatch(/both statements/);
    expect(submitCompanyApplication).not.toHaveBeenCalled();
  });

  it("sends the application and keeps the reference", async () => {
    jest.mocked(submitCompanyApplication).mockResolvedValue({ ok: true, data: { reference: "APP-1" } } as never);
    const { result } = renderHook(() => useCompanyApplyForm(empty));
    fill(result, { ...filled, authorised: true, terms: true });
    await act(() => result.current.handleSubmit(submitEvent()));
    expect(submitCompanyApplication).toHaveBeenCalledWith(
      expect.objectContaining({
        company: expect.objectContaining({ name: "Tea Co", website: null, sector: "energy" }),
        contact: { fullName: "Amina", jobTitle: "CEO", email: "amina@tea.example", phone: "+8801712345678" },
      }),
    );
    expect(result.current.reference).toBe("APP-1");
  });

  it("shows the API's message when it fails", async () => {
    jest.mocked(submitCompanyApplication).mockResolvedValue({ ok: false, error: { code: "x", message: "Try later." } });
    const { result } = renderHook(() => useCompanyApplyForm(empty));
    fill(result, { ...filled, website: "https://tea.example", authorised: true, terms: true });
    await act(() => result.current.handleSubmit(submitEvent()));
    expect(result.current.error).toBe("Try later.");
    expect(result.current.reference).toBeNull();
  });
});
