/** @jest-environment jsdom */
import * as actions from "@/actions/kyc/kyc";
import { useAddressForm, useDocumentForm, usePersonalForm, usePhotoPicker, useSelfieForm, useSubmitKycForm } from "@/hooks/kyc/useKycForms";
import { KYC_RETURN_KEY } from "@/lib/account/account";
import { preparePhoto } from "@/lib/kyc/photo";
import { makeKycState } from "@/test/factories";
import { act, renderHook } from "@/test/render-hook";

const router = { push: jest.fn(), replace: jest.fn(), refresh: jest.fn() };
jest.mock("next/navigation", () => ({ useRouter: () => router }));
jest.mock("@/lib/kyc/photo", () => ({ preparePhoto: jest.fn() }));
jest.mock("@/actions/kyc/kyc", () => ({
  saveKycPersonal: jest.fn(),
  saveKycAddress: jest.fn(),
  uploadKycDocument: jest.fn(),
  uploadKycSelfie: jest.fn(),
  submitKyc: jest.fn(),
}));

const submitEvent = () => ({ preventDefault: jest.fn() }) as never;
const photo = (name = "id.jpg") => new File(["x".repeat(2000)], name, { type: "image/jpeg" });
const saved = { ok: true as const, data: makeKycState() };
const fieldError = (fields: Record<string, string>) => ({ ok: false as const, error: { code: "validation_failed", message: "Check it.", fields } });
const plainError = { ok: false as const, error: { code: "kyc_locked", message: "Already sent." } };

beforeEach(() => jest.clearAllMocks());

describe("usePersonalForm", () => {
  it("starts from what was saved, splitting the date into boxes", () => {
    const { result } = renderHook(() => usePersonalForm({ fullName: "Amina", dateOfBirth: "1990-04-07", nationality: "BD" }));
    expect(result.current.dob).toEqual({ day: "7", month: "4", year: "1990" });
  });

  it("checks the fields, then saves and moves on", async () => {
    jest.mocked(actions.saveKycPersonal).mockResolvedValue(saved);
    const { result } = renderHook(() => usePersonalForm(null));
    await act(() => result.current.onSubmit(submitEvent()));
    expect(Object.keys(result.current.fields).length).toBeGreaterThan(0);
    expect(actions.saveKycPersonal).not.toHaveBeenCalled();

    act(() => {
      result.current.setFullName("Amina Rahman");
      result.current.setDob({ day: "7", month: "4", year: "1990" });
      result.current.setNationality("BD");
    });
    await act(() => result.current.onSubmit(submitEvent()));
    expect(actions.saveKycPersonal).toHaveBeenCalledWith({ fullName: "Amina Rahman", dateOfBirth: "1990-04-07", nationality: "BD" });
    expect(router.push).toHaveBeenCalled();
  });

  it("shows field errors from the API, or its message", async () => {
    const { result } = renderHook(() => usePersonalForm({ fullName: "Amina", dateOfBirth: "1990-04-07", nationality: "BD" }));
    jest.mocked(actions.saveKycPersonal).mockResolvedValueOnce(fieldError({ fullName: "Too short." }));
    await act(() => result.current.onSubmit(submitEvent()));
    expect(result.current).toMatchObject({ fields: { fullName: "Too short." }, formError: null });
    jest.mocked(actions.saveKycPersonal).mockResolvedValueOnce(plainError);
    await act(() => result.current.onSubmit(submitEvent()));
    expect(result.current.formError).toBe("Already sent.");
  });
});

describe("useAddressForm", () => {
  const address = { line1: "1 Road", line2: null, city: "Dhaka", postcode: "1212", country: "BD" };

  it("checks, saves (with an empty line 2 as null) and moves on", async () => {
    jest.mocked(actions.saveKycAddress).mockResolvedValue(saved);
    const { result } = renderHook(() => useAddressForm(null));
    await act(() => result.current.onSubmit(submitEvent()));
    expect(actions.saveKycAddress).not.toHaveBeenCalled();

    act(() => {
      for (const [k, v] of Object.entries({ ...address, line2: "  " })) result.current.set(k as never)({ target: { value: v as string } });
    });
    await act(() => result.current.onSubmit(submitEvent()));
    expect(actions.saveKycAddress).toHaveBeenCalledWith(address);
    expect(router.push).toHaveBeenCalled();
  });

  it("shows the API's errors", async () => {
    const { result } = renderHook(() => useAddressForm({ ...address, line2: "Flat 2" }));
    jest.mocked(actions.saveKycAddress).mockResolvedValueOnce(fieldError({ postcode: "Wrong." }));
    await act(() => result.current.onSubmit(submitEvent()));
    expect(result.current.fields).toEqual({ postcode: "Wrong." });
    jest.mocked(actions.saveKycAddress).mockResolvedValueOnce(plainError);
    await act(() => result.current.onSubmit(submitEvent()));
    expect(result.current.formError).toBe("Already sent.");
  });
});

describe("useDocumentForm", () => {
  it("asks for the front, and the back unless it is a passport", async () => {
    const { result } = renderHook(() => useDocumentForm(makeKycState({ document: null })));
    expect(result.current.type).toBe("passport");
    await act(() => result.current.onSubmit(submitEvent()));
    expect(result.current.fields).toEqual({ front: expect.any(String) });

    act(() => result.current.setType("national_id"));
    expect(result.current.needsBack).toBe(true);
    await act(() => result.current.onSubmit(submitEvent()));
    expect(result.current.fields).toEqual({ front: expect.any(String), back: expect.any(String) });
    expect(actions.uploadKycDocument).not.toHaveBeenCalled();
  });

  it("uploads the photos as a form and moves on", async () => {
    jest.mocked(actions.uploadKycDocument).mockResolvedValue(saved);
    const { result } = renderHook(() => useDocumentForm(makeKycState({ document: null })));
    act(() => {
      result.current.setType("driving_licence");
      result.current.setFront(photo("front.jpg"));
      result.current.setBack(photo("back.jpg"));
    });
    await act(() => result.current.onSubmit(submitEvent()));
    const form = jest.mocked(actions.uploadKycDocument).mock.calls[0][0];
    expect(form.get("type")).toBe("driving_licence");
    expect((form.get("back") as File).name).toBe("back.jpg");
    expect(router.push).toHaveBeenCalled();
  });

  it("shows the API's errors", async () => {
    const { result } = renderHook(() => useDocumentForm(makeKycState({ document: null })));
    act(() => result.current.setFront(photo()));
    jest.mocked(actions.uploadKycDocument).mockResolvedValueOnce(fieldError({ front: "Blurry." }));
    await act(() => result.current.onSubmit(submitEvent()));
    expect(result.current.fields).toEqual({ front: "Blurry." });
    jest.mocked(actions.uploadKycDocument).mockResolvedValueOnce(plainError);
    await act(() => result.current.onSubmit(submitEvent()));
    expect(result.current.formError).toBe("Already sent.");
  });
});

describe("useSelfieForm", () => {
  it("asks for a photo, uploads it and moves on", async () => {
    jest.mocked(actions.uploadKycSelfie).mockResolvedValue(saved);
    const { result } = renderHook(() => useSelfieForm());
    await act(() => result.current.onSubmit(submitEvent()));
    expect(result.current.error).toMatch(/your face/);

    act(() => result.current.setSelfie(photo("me.jpg")));
    await act(() => result.current.onSubmit(submitEvent()));
    expect((jest.mocked(actions.uploadKycSelfie).mock.calls[0][0].get("selfie") as File).name).toBe("me.jpg");
    expect(router.push).toHaveBeenCalled();
  });

  it("shows the API's errors", async () => {
    const { result } = renderHook(() => useSelfieForm());
    act(() => result.current.setSelfie(photo()));
    jest.mocked(actions.uploadKycSelfie).mockResolvedValueOnce(fieldError({ selfie: "Face not found." }));
    await act(() => result.current.onSubmit(submitEvent()));
    expect(result.current.error).toBe("Face not found.");
    jest.mocked(actions.uploadKycSelfie).mockResolvedValueOnce(plainError);
    await act(() => result.current.onSubmit(submitEvent()));
    expect(result.current.formError).toBe("Already sent.");
  });
});

describe("useSubmitKycForm", () => {
  it("sends the check and goes back to its status, or shows why not", async () => {
    const { result } = renderHook(() => useSubmitKycForm());
    jest.mocked(actions.submitKyc).mockResolvedValueOnce(plainError);
    await act(() => result.current.onSubmit(submitEvent()));
    expect(result.current.error).toBe("Already sent.");
    jest.mocked(actions.submitKyc).mockResolvedValueOnce(saved);
    await act(() => result.current.onSubmit(submitEvent()));
    expect(router.push).toHaveBeenCalledWith("/app/account/identity");
    expect(actions.submitKyc).toHaveBeenLastCalledWith(null);
  });

  it("sends the product the investor came from, then forgets it", async () => {
    localStorage.setItem(KYC_RETURN_KEY, "tea-co");
    const { result } = renderHook(() => useSubmitKycForm());
    jest.mocked(actions.submitKyc).mockResolvedValueOnce(saved);
    await act(() => result.current.onSubmit(submitEvent()));
    expect(actions.submitKyc).toHaveBeenLastCalledWith("tea-co");
    expect(localStorage.getItem(KYC_RETURN_KEY)).toBeNull();
  });
});

describe("usePhotoPicker", () => {
  beforeEach(() => {
    URL.createObjectURL = jest.fn(() => "blob:preview");
    URL.revokeObjectURL = jest.fn();
  });

  it("shrinks the photo, warns when it is small, and hands it back", async () => {
    const onChange = jest.fn();
    const small = photo("small.jpg");
    jest.mocked(preparePhoto).mockResolvedValueOnce({ file: small, tooSmall: true }).mockResolvedValueOnce({ file: small, tooSmall: false });
    const { result } = renderHook(() => usePhotoPicker(null, onChange));
    expect(result.current.preview).toBeNull();

    await act(() => result.current.pick(undefined));
    expect(onChange).not.toHaveBeenCalled();
    await act(() => result.current.pick(photo()));
    expect(onChange).toHaveBeenCalledWith(small);
    expect(result.current).toMatchObject({ working: false, warning: expect.stringMatching(/small/) });
    await act(() => result.current.pick(photo()));
    expect(result.current.warning).toBeNull();
  });

  it("makes a preview URL and releases it", () => {
    const { result, unmount } = renderHook(() => usePhotoPicker(photo(), jest.fn()));
    expect(result.current.preview).toBe("blob:preview");
    unmount();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:preview");
  });
});
