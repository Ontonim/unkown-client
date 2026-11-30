/** @jest-environment jsdom */
import * as actions from "@/actions/kyc/kyc";
import {
  useSaveKycAddress,
  useSaveKycPersonal,
  useSubmitKyc,
  useUploadKycDocument,
  useUploadKycSelfie,
} from "@/hooks/kyc/useKyc";
import { makeKycState } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";

jest.mock("@/actions/kyc/kyc", () => ({
  saveKycPersonal: jest.fn(),
  saveKycAddress: jest.fn(),
  uploadKycDocument: jest.fn(),
  uploadKycSelfie: jest.fn(),
  submitKyc: jest.fn(),
}));

const done = { ok: true as const, data: makeKycState() };

describe("KYC hooks", () => {
  beforeEach(() => {
    const all = [actions.saveKycPersonal, actions.saveKycAddress, actions.uploadKycDocument, actions.uploadKycSelfie, actions.submitKyc];
    for (const fn of all) jest.mocked(fn).mockResolvedValue(done);
  });

  it("each hook calls its action with what the screen passes", async () => {
    const personal = { fullName: "A", dateOfBirth: "1990-01-01", nationality: "BD" };
    const address = { line1: "1", line2: null, city: "D", postcode: "1", country: "BD" };
    const form = new FormData();

    const hooks = renderHook(() => ({
      personal: useSaveKycPersonal(),
      address: useSaveKycAddress(),
      document: useUploadKycDocument(),
      selfie: useUploadKycSelfie(),
      submit: useSubmitKyc(),
    }));

    await act(async () => {
      await expect(hooks.result.current.personal.save(personal)).resolves.toBe(done);
      await hooks.result.current.address.save(address);
      await hooks.result.current.document.upload(form);
      await hooks.result.current.selfie.upload(form);
      await hooks.result.current.submit.submit();
    });

    expect(actions.saveKycPersonal).toHaveBeenCalledWith(personal);
    expect(actions.saveKycAddress).toHaveBeenCalledWith(address);
    expect(actions.uploadKycDocument).toHaveBeenCalledWith(form);
    expect(actions.uploadKycSelfie).toHaveBeenCalledWith(form);
    expect(actions.submitKyc).toHaveBeenCalledTimes(1);
    expect(hooks.result.current.submit.pending).toBe(false);
  });
});
