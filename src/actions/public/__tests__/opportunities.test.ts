import { getDocumentLink, getOpportunities, getOpportunity } from "@/actions/public/opportunities";
import { isApiConfigured } from "@/lib/api/config";
import { readSession } from "@/lib/api/cookies";
import { fetchOpportunities, fetchOpportunity } from "@/lib/api/public-data";
import { apiMock, useApiMock } from "@/test/api-mock";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/cookies");
jest.mock("@/lib/api/public-data");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: jest.fn(() => true) }));

describe("getOpportunities", () => {
  it("returns the cached listing", async () => {
    const data = { sample: true, deals: [], summary: { openCount: 0, target: 0, raised: 0, investors: 0 } };
    jest.mocked(fetchOpportunities).mockResolvedValue(data);
    await expect(getOpportunities()).resolves.toBe(data);
  });
});

describe("getOpportunity", () => {
  beforeEach(() => jest.mocked(fetchOpportunity).mockReset().mockResolvedValue(null));

  it("looks up a well-formed slug", async () => {
    await getOpportunity("northwind-agritech");
    expect(fetchOpportunity).toHaveBeenCalledWith("northwind-agritech");
  });

  it.each(["", "Upper-Case", "../etc/passwd", "a".repeat(121), 42])("returns null for %p without a lookup", async (slug) => {
    await expect(getOpportunity(slug as string)).resolves.toBeNull();
    expect(fetchOpportunity).not.toHaveBeenCalled();
  });
});

describe("getDocumentLink", () => {
  useApiMock();
  beforeEach(() => {
    jest.mocked(isApiConfigured).mockReturnValue(true);
    jest.mocked(readSession).mockResolvedValue("tok");
  });

  it("answers 'not connected' without an API", async () => {
    jest.mocked(isApiConfigured).mockReturnValue(false);
    await expect(getDocumentLink("n", "d")).resolves.toMatchObject({ ok: false, error: { code: "api_not_configured" } });
    expect(apiMock.callCount()).toBe(0);
  });

  it("asks the visitor to sign in first", async () => {
    jest.mocked(readSession).mockResolvedValue(null);
    await expect(getDocumentLink("n", "d")).resolves.toMatchObject({ ok: false, error: { code: "unauthenticated", status: 401 } });
    expect(apiMock.callCount()).toBe(0);
  });

  it("requests the document on an escaped path", async () => {
    const link = { url: "https://files.example/doc.pdf", expiresAt: "2026-01-01T00:05:00.000Z" };
    apiMock.succeedsWith(link);
    await expect(getDocumentLink("northwind", "doc/1")).resolves.toEqual({ ok: true, data: link });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/opportunities/northwind/documents/doc%2F1" });
  });

  it("explains the identity check when KYC is needed", async () => {
    apiMock.failsWith({ code: "kyc_required", message: "KYC required" }, 403);
    await expect(getDocumentLink("n", "d")).resolves.toMatchObject({
      ok: false,
      error: { code: "kyc_required", message: "Complete your identity check to open the data room." },
    });
  });

  it("passes other errors through", async () => {
    apiMock.failsWith({ code: "not_found", message: "No such document." }, 404);
    await expect(getDocumentLink("n", "d")).resolves.toMatchObject({ ok: false, error: { code: "not_found", message: "No such document." } });
  });
});
