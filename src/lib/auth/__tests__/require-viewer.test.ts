import { redirect } from "next/navigation";
import { getViewer } from "@/lib/api/investor-data";
import { requireViewer } from "@/lib/auth/require-viewer";
import { makeUser } from "@/test/factories";

jest.mock("next/navigation", () => ({
  redirect: jest.fn((url: string) => {
    throw new Error(`redirect:${url}`);
  }),
}));
jest.mock("@/lib/api/investor-data", () => ({ getViewer: jest.fn() }));

describe("requireViewer", () => {
  beforeEach(() => jest.mocked(redirect).mockClear());

  it("sends a signed-out visitor to sign in, back to the same screen", async () => {
    jest.mocked(getViewer).mockResolvedValue({ state: "signed_out" });
    await expect(requireViewer("/app/wallet")).rejects.toThrow("redirect:/login?redirect=%2Fapp%2Fwallet");
  });

  it("returns a signed-in viewer", async () => {
    const viewer = { state: "signed_in" as const, user: makeUser() };
    jest.mocked(getViewer).mockResolvedValue(viewer);
    await expect(requireViewer("/app")).resolves.toBe(viewer);
    expect(redirect).not.toHaveBeenCalled();
  });

  it("returns an unavailable viewer so the screen can show its error", async () => {
    const viewer = { state: "unavailable" as const, error: { code: "server_error", message: "x" } };
    jest.mocked(getViewer).mockResolvedValue(viewer);
    await expect(requireViewer("/app")).resolves.toBe(viewer);
  });
});
