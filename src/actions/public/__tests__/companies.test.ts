import { submitCompanyApplication } from "@/actions/public/companies";
import { apiMock, useApiMock } from "@/test/api-mock";
import type { CompanyApplicationInput } from "@/types/company";

jest.mock("@/actions/universal-api");

const input: CompanyApplicationInput = {
  company: {
    name: "  Northwind Agritech ",
    country: "KE",
    registrationNumber: " PVT-123 ",
    website: "https://northwind.example",
    sector: "agriculture",
    annualRevenueBand: "1m_5m",
    raiseBand: "1m_3m",
  },
  contact: { fullName: " Joy Otieno ", jobTitle: " CFO ", email: " Joy@Northwind.Example ", phone: "+254 712 345678" },
  confirmedAuthorised: true,
  acceptedTerms: true,
};

describe("submitCompanyApplication", () => {
  useApiMock();

  it("flags every bad field before calling the API", async () => {
    const res = await submitCompanyApplication({
      company: {
        name: "",
        country: "Kenya",
        registrationNumber: "",
        website: "northwind",
        sector: "mining" as CompanyApplicationInput["company"]["sector"],
        annualRevenueBand: "huge" as CompanyApplicationInput["company"]["annualRevenueBand"],
        raiseBand: "lots" as CompanyApplicationInput["company"]["raiseBand"],
      },
      contact: { fullName: "", jobTitle: "", email: "nope", phone: "0712" },
      confirmedAuthorised: false,
      acceptedTerms: true,
    });
    expect(res.ok).toBe(false);
    if (res.ok) return;
    expect(Object.keys(res.error.fields ?? {}).sort()).toEqual(
      [
        "acceptedTerms",
        "company.annualRevenueBand",
        "company.country",
        "company.name",
        "company.raiseBand",
        "company.registrationNumber",
        "company.sector",
        "company.website",
        "contact.email",
        "contact.fullName",
        "contact.jobTitle",
        "contact.phone",
      ].sort(),
    );
    expect(apiMock.callCount()).toBe(0);
  });

  it("posts a trimmed, normalised application", async () => {
    apiMock.succeedsWith({ applicationId: "app_1", reference: "APP-2026-001", status: "received" });
    await submitCompanyApplication(input);
    expect(apiMock.lastCall()).toEqual({
      endpoint: "/companies/applications",
      method: "POST",
      data: {
        company: { ...input.company, name: "Northwind Agritech", registrationNumber: "PVT-123", website: "https://northwind.example" },
        contact: { fullName: "Joy Otieno", jobTitle: "CFO", email: "joy@northwind.example", phone: "+254712345678" },
        confirmedAuthorised: true,
        acceptedTerms: true,
      },
    });
  });

  it("sends a blank website as null", async () => {
    apiMock.succeedsWith({});
    await submitCompanyApplication({ ...input, company: { ...input.company, website: "  " } });
    expect(apiMock.lastCall().data).toMatchObject({ company: { website: null } });
  });

  it("includes the captcha token only when there is one", async () => {
    apiMock.succeedsWith({});
    await submitCompanyApplication(input);
    expect(apiMock.lastCall().data).not.toHaveProperty("captchaToken");

    await submitCompanyApplication({ ...input, captchaToken: "cap" });
    expect(apiMock.lastCall().data).toMatchObject({ captchaToken: "cap" });
  });

  it("returns the reference on success", async () => {
    const data = { applicationId: "app_1", reference: "APP-2026-001", status: "received" };
    apiMock.succeedsWith(data, 201);
    await expect(submitCompanyApplication(input)).resolves.toEqual({ ok: true, data });
  });

  it("passes API errors through", async () => {
    apiMock.failsWith({ code: "captcha_failed", message: "Try again." }, 400);
    await expect(submitCompanyApplication(input)).resolves.toMatchObject({ ok: false, error: { code: "captcha_failed" } });
  });
});
