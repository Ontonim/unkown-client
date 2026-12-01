import { saveKycAddress, saveKycPersonal, submitKyc, uploadKycDocument, uploadKycSelfie } from "@/actions/kyc/kyc";
import { isApiConfigured } from "@/lib/api/config";
import { apiMock, useApiMock } from "@/test/api-mock";
import { makeKycState } from "@/test/factories";

jest.mock("@/actions/universal-api");
jest.mock("@/lib/api/config", () => ({ isApiConfigured: jest.fn(() => true) }));

const photo = (name = "id.jpg", type = "image/jpeg", size = 2_000) => new File([new Uint8Array(size)], name, { type });

const documentForm = (type: string, parts: { front?: File; back?: File } = {}) => {
  const form = new FormData();
  form.append("type", type);
  if (parts.front) form.append("front", parts.front);
  if (parts.back) form.append("back", parts.back);
  return form;
};

describe("KYC actions", () => {
  useApiMock();
  let log: jest.SpyInstance;
  beforeEach(() => {
    jest.mocked(isApiConfigured).mockReturnValue(true);
    log = jest.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => log.mockRestore());

  describe("saveKycPersonal", () => {
    const input = { fullName: "  Amina Rahman ", dateOfBirth: "1990-04-21", nationality: "BD" };

    it("sends trimmed details and returns the new state", async () => {
      apiMock.succeedsWith(makeKycState());
      await expect(saveKycPersonal(input)).resolves.toEqual({ ok: true, data: makeKycState() });
      expect(apiMock.lastCall()).toMatchObject({
        endpoint: "/kyc/personal",
        method: "PUT",
        data: { fullName: "Amina Rahman", dateOfBirth: "1990-04-21", nationality: "BD" },
      });
    });

    it("checks the input before calling the API", async () => {
      const res = await saveKycPersonal({ fullName: "", dateOfBirth: "x", nationality: "" });
      expect(res).toMatchObject({ ok: false, error: { code: "validation_failed" } });
      expect(apiMock.callCount()).toBe(0);
    });

    it("explains a locked check in plain words", async () => {
      apiMock.failsWith({ code: "kyc_locked" }, 409);
      await expect(saveKycPersonal(input)).resolves.toMatchObject({
        ok: false,
        error: { message: "Your identity check has been sent, so it can't be changed now." },
      });
    });

    it("keeps the API's message for other errors", async () => {
      apiMock.failsWith({ code: "server_error", message: "Down." }, 500);
      await expect(saveKycPersonal(input)).resolves.toMatchObject({ ok: false, error: { message: "Down." } });
    });

    it("never trusts a reply in the wrong shape", async () => {
      apiMock.succeedsWith({ status: "approved" });
      await expect(saveKycPersonal(input)).resolves.toMatchObject({ ok: false, error: { code: "contract_mismatch" } });
    });

    it("reports a missing API without calling it", async () => {
      jest.mocked(isApiConfigured).mockReturnValue(false);
      await expect(saveKycPersonal(input)).resolves.toMatchObject({ ok: false, error: { code: "api_not_configured" } });
    });
  });

  describe("saveKycAddress", () => {
    it("sends a tidy address, with an empty second line as null", async () => {
      apiMock.succeedsWith(makeKycState());
      await saveKycAddress({ line1: " 12 Lake Road ", line2: "  ", city: "Dhaka", postcode: "sw1a 1aa", country: "GB" });
      expect(apiMock.lastCall()).toMatchObject({
        endpoint: "/kyc/address",
        method: "PUT",
        data: { line1: "12 Lake Road", line2: null, city: "Dhaka", postcode: "SW1A 1AA", country: "GB" },
      });
    });

    it("checks the input first", async () => {
      await expect(saveKycAddress({ line1: "", line2: null, city: "", postcode: "", country: "" })).resolves.toMatchObject({
        ok: false,
        error: { fields: { line1: expect.any(String) } },
      });
      expect(apiMock.callCount()).toBe(0);
    });
  });

  describe("uploadKycDocument", () => {
    it("sends a passport with its front only", async () => {
      apiMock.succeedsWith(makeKycState());
      await uploadKycDocument(documentForm("passport", { front: photo(), back: photo("back.jpg") }));
      const sent = apiMock.lastCall();
      expect(sent).toMatchObject({ endpoint: "/kyc/document", method: "POST" });
      const form = sent.data as FormData;
      expect(form.get("type")).toBe("passport");
      expect(form.get("front")).toBeInstanceOf(File);
      expect(form.get("back")).toBeNull();
    });

    it("sends front and back for a national ID", async () => {
      apiMock.succeedsWith(makeKycState());
      await uploadKycDocument(documentForm("national_id", { front: photo(), back: photo("back.jpg") }));
      expect((apiMock.lastCall().data as FormData).get("back")).toBeInstanceOf(File);
    });

    it("asks for the back of an ID card", async () => {
      const res = await uploadKycDocument(documentForm("driving_licence", { front: photo() }));
      expect(res).toMatchObject({ ok: false, error: { fields: { back: "Add a photo of the back of your ID." } } });
      expect(apiMock.callCount()).toBe(0);
    });

    it("rejects an unknown kind of ID and a file that isn't a photo", async () => {
      const res = await uploadKycDocument(documentForm("library_card", { front: photo("id.pdf", "application/pdf") }));
      expect(res).toMatchObject({ ok: false, error: { fields: { type: expect.any(String), front: "Use a JPEG, PNG or HEIC photo." } } });
    });

    it("explains the API's file errors", async () => {
      apiMock.failsWith({ code: "file_too_large" }, 413);
      await expect(uploadKycDocument(documentForm("passport", { front: photo() }))).resolves.toMatchObject({
        ok: false,
        error: { message: "This photo is too large. Take it again, or choose a smaller one." },
      });
    });
  });

  describe("uploadKycSelfie", () => {
    it("sends the selfie", async () => {
      apiMock.succeedsWith(makeKycState());
      const form = new FormData();
      form.append("selfie", photo("me.jpg"));
      await expect(uploadKycSelfie(form)).resolves.toMatchObject({ ok: true });
      expect((apiMock.lastCall().data as FormData).get("selfie")).toBeInstanceOf(File);
    });

    it("asks for a photo when there is none", async () => {
      await expect(uploadKycSelfie(new FormData())).resolves.toMatchObject({
        ok: false,
        error: { fields: { selfie: "Add a photo of your face." } },
      });
    });
  });

  describe("submitKyc", () => {
    it("sends the check", async () => {
      apiMock.succeedsWith(makeKycState({ status: "pending", submittedAt: "2026-11-29T10:00:00Z" }));
      await expect(submitKyc()).resolves.toMatchObject({ ok: true, data: { status: "pending" } });
      expect(apiMock.lastCall()).toMatchObject({ endpoint: "/kyc/submit", method: "POST" });
    });

    it("sends the product the investor wanted, and leaves out one that isn't safe", async () => {
      apiMock.succeedsWith(makeKycState({ status: "pending", submittedAt: "2026-11-29T10:00:00Z" }));
      await submitKyc("dhaka-tea-co-premium-blend");
      expect(apiMock.lastCall()).toMatchObject({ endpoint: "/kyc/submit", method: "POST", data: { returnProductSlug: "dhaka-tea-co-premium-blend" } });
      await submitKyc("../admin");
      expect(apiMock.lastCall().data).toBeUndefined();
    });

    it("explains an incomplete check", async () => {
      apiMock.failsWith({ code: "kyc_incomplete" }, 422);
      await expect(submitKyc()).resolves.toMatchObject({
        ok: false,
        error: { message: "Finish every step before sending your identity check." },
      });
    });
  });
});
