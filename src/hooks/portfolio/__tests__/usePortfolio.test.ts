/** @jest-environment jsdom */
import * as actions from "@/actions/portfolio/portfolio";
import { useInvestments } from "@/hooks/portfolio/usePortfolio";
import { act, renderHook } from "@/test/render-hook";

jest.mock("@/actions/portfolio/portfolio", () => ({ loadInvestments: jest.fn() }));

describe("portfolio API hooks", () => {
  it("pass the call through to its server action", async () => {
    jest.mocked(actions.loadInvestments).mockResolvedValue({ ok: true, data: { data: [], nextCursor: null } });
    const { result } = renderHook(() => useInvestments());
    await act(() => result.current.load("cancelled", "c2"));
    expect(actions.loadInvestments).toHaveBeenCalledWith("cancelled", "c2");
    expect(result.current.pending).toBe(false);
  });
});
