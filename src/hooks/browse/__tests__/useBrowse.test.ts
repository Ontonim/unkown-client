/** @jest-environment jsdom */
import * as actions from "@/actions/browse/browse";
import {
  useAskQuestion,
  useLoadMoreProducts,
  useOpenDocument,
  useQuestions,
  useSales,
  useUnitValue,
  useUpdates,
  useWatch,
} from "@/hooks/browse/useBrowse";
import { act, renderHook } from "@/test/render-hook";

jest.mock("@/actions/browse/browse", () => ({
  askQuestion: jest.fn(),
  loadMoreProducts: jest.fn(),
  loadQuestions: jest.fn(),
  loadSales: jest.fn(),
  loadUnitValue: jest.fn(),
  loadUpdates: jest.fn(),
  openDocument: jest.fn(),
  setWatched: jest.fn(),
}));

const done = { ok: true as const, data: null as never };

describe("browse hooks", () => {
  it("each hook calls its action", async () => {
    const all = [
      actions.askQuestion,
      actions.loadMoreProducts,
      actions.loadQuestions,
      actions.loadSales,
      actions.loadUnitValue,
      actions.loadUpdates,
      actions.openDocument,
      actions.setWatched,
    ];
    for (const fn of all) jest.mocked(fn).mockResolvedValue(done);

    const { result } = renderHook(() => ({
      more: useLoadMoreProducts(),
      unit: useUnitValue(),
      sales: useSales(),
      updates: useUpdates(),
      questions: useQuestions(),
      ask: useAskQuestion(),
      watch: useWatch(),
      doc: useOpenDocument(),
    }));

    await act(async () => {
      await result.current.more.loadMore({}, "c");
      await result.current.unit.load("tea", "1M");
      await result.current.sales.load("tea", "30D");
      await result.current.updates.load("tea", null);
      await result.current.questions.load("tea", null);
      await result.current.ask.ask("tea", "Where is it packed?");
      await result.current.watch.setWatched("tea", true);
      await result.current.doc.open("tea", "doc_1");
    });

    for (const fn of all) expect(fn).toHaveBeenCalledTimes(1);
    expect(actions.setWatched).toHaveBeenCalledWith("tea", true);
  });
});
