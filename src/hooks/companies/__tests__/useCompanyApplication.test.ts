/** @jest-environment jsdom */
import { submitCompanyApplication } from "@/actions/public/companies";
import { useCompanyApplication } from "@/hooks/companies/useCompanyApplication";
import { act, renderHook } from "@/test/render-hook";
import type { CompanyApplicationInput } from "@/types/company";

jest.mock("@/actions/public/companies", () => ({ submitCompanyApplication: jest.fn() }));
const mockedSubmit = jest.mocked(submitCompanyApplication);

describe("useCompanyApplication", () => {
  it("submits the application and returns the reference", async () => {
    const data = { applicationId: "app_1", reference: "APP-2026-001", status: "received" as const };
    mockedSubmit.mockResolvedValue({ ok: true, data });
    const input = { acceptedTerms: true } as CompanyApplicationInput;

    const { result } = renderHook(() => useCompanyApplication());
    expect(result.current.pending).toBe(false);

    await act(async () => {
      await expect(result.current.submit(input)).resolves.toEqual({ ok: true, data });
    });
    expect(mockedSubmit).toHaveBeenCalledWith(input);
    expect(result.current.pending).toBe(false);
  });
});
