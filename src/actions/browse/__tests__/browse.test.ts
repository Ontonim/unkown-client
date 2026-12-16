import {
  askQuestion,
  loadMoreProducts,
  loadMoreWatchlist,
  loadQuestions,
  loadSales,
  loadUnitValue,
  loadUpdates,
  openDocument,
  searchSuggestions,
  setWatched,
} from "@/actions/browse/browse";
import { isApiConfigured } from "@/lib/api/config";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeProductSummary } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: jest.fn(() => true) }));

const question = { id: "q", body: "Where is it packed?", askedBy: "Amina R.", askedAt: "2026-11-21T09:00:00Z", answer: null };

describe("browse actions", () => {
  useApiMock();
  let log: jest.SpyInstance;
  beforeEach(() => {
    jest.mocked(isApiConfigured).mockReturnValue(true);
    log = jest.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => log.mockRestore());

  it("loads the next page of Explore with the same, cleaned filters", async () => {
    apiMock.succeedsWith({ data: [makeProductSummary()], nextCursor: null });
    const res = await loadMoreProducts({ plan: "low_risk", q: "tea", country: "Bangladesh" as never }, "c2");
    expect(res).toMatchObject({ ok: true, data: { data: [makeProductSummary()] } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/products?q=tea&plan=low_risk&cursor=c2" });
  });

  it("asks for a few matching products for the search suggestions", async () => {
    apiMock.succeedsWith({ data: [makeProductSummary()], nextCursor: null });
    const res = await searchSuggestions("  green   tea ");
    expect(res).toMatchObject({ ok: true, data: [makeProductSummary()] });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/products?q=green%20tea&limit=8" });
  });

  it("doesn't ask for suggestions for one letter or a non-string", async () => {
    await expect(searchSuggestions("t")).resolves.toMatchObject({ ok: false });
    await expect(searchSuggestions(42)).resolves.toMatchObject({ ok: false });
    expect(apiMock.callCount()).toBe(0);
  });

  it("refuses Load more without a cursor", async () => {
    await expect(loadMoreProducts({}, "")).resolves.toMatchObject({ ok: false });
    expect(apiMock.callCount()).toBe(0);
  });

  it("loads the next page of the watchlist, and refuses a missing cursor", async () => {
    apiMock.succeedsWith({ data: [makeProductSummary()], nextCursor: null });
    await expect(loadMoreWatchlist("c2")).resolves.toMatchObject({ ok: true, data: { nextCursor: null } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/watchlist?cursor=c2" });
    await expect(loadMoreWatchlist("")).resolves.toMatchObject({ ok: false });
    expect(apiMock.callCount()).toBe(1);
  });

  it("loads a chart range, and refuses an unknown one", async () => {
    apiMock.succeedsWith({ range: "7D", interval: "1h", candles: [], updatedAt: "2026-11-29T15:00:00Z" });
    await expect(loadUnitValue("tea", "7D")).resolves.toMatchObject({ ok: true });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/products/tea/unit-value?range=7D" });
    await expect(loadUnitValue("tea", "2Y" as never)).resolves.toMatchObject({ ok: false });
    await expect(loadUnitValue("../x", "7D")).resolves.toMatchObject({ ok: false });
  });

  it("loads sales for a range", async () => {
    apiMock.succeedsWith({ range: "6M", currency: "USD", interval: "1mo", points: [] });
    await expect(loadSales("tea", "6M")).resolves.toMatchObject({ ok: true });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/products/tea/sales?range=6M" });
    await expect(loadSales("tea", "1D" as never)).resolves.toMatchObject({ ok: false });
  });

  it("loads the first page of updates without a cursor, then the next with one", async () => {
    apiMock.succeedsWith({ data: [], nextCursor: null });
    await loadUpdates("tea", null);
    expect(apiMock.lastCall()).toEqual({ endpoint: "/products/tea/updates" });
    await loadUpdates("tea", "c2");
    expect(apiMock.lastCall()).toEqual({ endpoint: "/products/tea/updates?cursor=c2" });
    await expect(loadUpdates("tea", "")).resolves.toMatchObject({ ok: false });
  });

  it("loads questions the same way", async () => {
    apiMock.succeedsWith({ data: [question], nextCursor: null });
    await expect(loadQuestions("tea", null)).resolves.toMatchObject({ ok: true, data: { data: [question] } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/products/tea/questions" });
  });

  describe("askQuestion", () => {
    it("sends a trimmed question", async () => {
      apiMock.succeedsWith(question, 201);
      await expect(askQuestion("tea", "  Where is it packed?  ")).resolves.toEqual({ ok: true, data: question });
      expect(apiMock.lastCall()).toMatchObject({ endpoint: "/products/tea/questions", method: "POST", data: { body: "Where is it packed?" } });
    });

    it.each([
      ["Short?", "Write at least 10 characters."],
      ["x".repeat(1001), "Keep your question under 1,000 characters."],
    ])("checks the length of %p", async (body, message) => {
      await expect(askQuestion("tea", body)).resolves.toMatchObject({ ok: false, error: { fields: { body: message } } });
    });

    it("explains that asking needs the identity check", async () => {
      apiMock.failsWith({ code: "kyc_required" }, 403);
      await expect(askQuestion("tea", "Where is it packed?")).resolves.toMatchObject({
        ok: false,
        error: { message: "Finish your identity check to ask the company a question." },
      });
    });

    it("keeps other errors, and reports a missing API", async () => {
      apiMock.failsWith({ code: "server_error", message: "Down." }, 500);
      await expect(askQuestion("tea", "Where is it packed?")).resolves.toMatchObject({ ok: false, error: { message: "Down." } });
      jest.mocked(isApiConfigured).mockReturnValue(false);
      await expect(askQuestion("tea", "Where is it packed?")).resolves.toMatchObject({ ok: false, error: { code: "api_not_configured" } });
    });

    it("refuses a bad product", async () => {
      await expect(askQuestion("../x", "Where is it packed?")).resolves.toMatchObject({ ok: false });
    });
  });

  describe("setWatched", () => {
    it("saves with PUT and removes with DELETE", async () => {
      apiMock.succeedsWith(undefined, 204);
      await expect(setWatched("tea", true)).resolves.toEqual({ ok: true, data: { watched: true } });
      expect(apiMock.lastCall()).toEqual({ endpoint: "/watchlist/tea", method: "PUT" });
      await setWatched("tea", false);
      expect(apiMock.lastCall()).toEqual({ endpoint: "/watchlist/tea", method: "DELETE" });
    });

    it("passes on an API error, and checks its input", async () => {
      apiMock.failsWith({ code: "server_error" }, 500);
      await expect(setWatched("tea", true)).resolves.toMatchObject({ ok: false });
      await expect(setWatched("tea", "yes" as never)).resolves.toMatchObject({ ok: false });
      jest.mocked(isApiConfigured).mockReturnValue(false);
      await expect(setWatched("tea", true)).resolves.toMatchObject({ ok: false, error: { code: "api_not_configured" } });
    });
  });

  it("opens a document link, and refuses a bad id", async () => {
    apiMock.succeedsWith({ url: "https://cdn.example/doc", expiresAt: "2026-11-30T00:00:00Z" });
    await expect(openDocument("tea", "doc_1")).resolves.toMatchObject({ ok: true, data: { url: "https://cdn.example/doc" } });
    expect(apiMock.lastCall()).toEqual({ endpoint: "/products/tea/documents/doc_1" });
    await expect(openDocument("tea", "../../x")).resolves.toMatchObject({ ok: false });
  });
});
