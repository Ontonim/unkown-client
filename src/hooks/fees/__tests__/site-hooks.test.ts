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
    phoneCountry: "",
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

  it("shows every problem under its own field when an empty form is sent", async () => {
    const { result } = renderHook(() => useCompanyApplyForm(empty));
    expect(result.current.errors).toEqual({});
    await act(() => result.current.handleSubmit(submitEvent()));
    expect(Object.keys(result.current.errors)).toEqual([
      "company",
      "country",
      "registration",
      "name",
      "role",
      "authorised",
      "terms",
      "email",
      "phone",
    ]);
    expect(result.current.error).toBeNull();
    fill(result, { company: "Tea Co", authorised: true });
    expect(result.current.errors.company).toBeUndefined();
    expect(result.current.errors.authorised).toBeUndefined();
  });

  it.each([
    [{ email: "nope" }, "email", /doesn't look right/],
    [{ website: "tea.example" }, "website", /https:\/\//],
    [{ phone: "12" }, "phone", /Bangladesh phone number/],
    [{ terms: false }, "terms", /agree/],
  ] as const)("refuses %p with an error under %s", async (values, field, message) => {
    const { result } = renderHook(() => useCompanyApplyForm(empty));
    fill(result, { ...filled, authorised: true, terms: true, ...values });
    await act(() => result.current.handleSubmit(submitEvent()));
    expect(result.current.errors[field]).toMatch(message);
    expect(Object.keys(result.current.errors)).toEqual([field]);
    expect(submitCompanyApplication).not.toHaveBeenCalled();
  });

  it("puts the API's field errors under their fields", async () => {
    jest.mocked(submitCompanyApplication).mockResolvedValue({
      ok: false,
      error: { code: "validation_failed", message: "Check the form.", fields: { "contact.email": "Already applied." } },
    });
    const { result } = renderHook(() => useCompanyApplyForm(empty));
    fill(result, { ...filled, authorised: true, terms: true });
    await act(() => result.current.handleSubmit(submitEvent()));
    expect(result.current.errors.email).toBe("Already applied.");
    expect(result.current.error).toBeNull();
    fill(result, { email: "other@tea.example" });
    expect(result.current.errors.email).toBeUndefined();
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

  it("puts the phone's problem under the field, with the country's code", async () => {
    jest.mocked(submitCompanyApplication).mockResolvedValue({ ok: true, data: { reference: "APP-2" } } as never);
    const { result } = renderHook(() => useCompanyApplyForm(empty));
    await act(() => result.current.handleSubmit(submitEvent()));
    expect(result.current.errors.phone).toBe("Enter a phone number.");

    // The code follows the company's country until one is picked for the phone.
    fill(result, { ...filled, country: "KE", phone: "12", authorised: true, terms: true });
    expect(result.current.phoneCountry).toBe("KE");
    await act(() => result.current.handleSubmit(submitEvent()));
    expect(result.current.errors.phone).toMatch(/Kenya phone number/);
    expect(submitCompanyApplication).not.toHaveBeenCalled();

    fill(result, { phone: "0712 345678" });
    expect(result.current.errors.phone).toBeUndefined();
    fill(result, { phoneCountry: "GB", phone: "020 7946 0958" });
    await act(() => result.current.handleSubmit(submitEvent()));
    expect(submitCompanyApplication).toHaveBeenCalledWith(
      expect.objectContaining({ contact: expect.objectContaining({ phone: "+442079460958" }) }),
    );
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
