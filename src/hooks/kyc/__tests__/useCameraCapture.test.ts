/** @jest-environment jsdom */
import { useCameraCapture, useObjectUrl, type Shot } from "@/hooks/kyc/useCameraCapture";
import { act, renderHook } from "@/test/render-hook";

const camera = {
  videoRef: { current: null },
  status: "off" as string,
  problem: null,
  ready: true,
  onVideoReady: jest.fn(),
  start: jest.fn(async () => {}),
  stop: jest.fn(),
  capture: jest.fn(),
};
jest.mock("@/hooks/kyc/useCamera", () => ({ useCamera: () => camera }));

const shots: Shot[] = [
  { id: "front", label: "Front", tip: "" },
  { id: "back", label: "Back", tip: "" },
];
const file = (name: string) => new File(["x"], `${name}.jpg`, { type: "image/jpeg" });

beforeEach(() => {
  jest.clearAllMocks();
  camera.status = "off";
  URL.createObjectURL = jest.fn(() => "blob:draft");
  URL.revokeObjectURL = jest.fn();
});

function setup(photos: Record<string, File | null> = { front: null, back: null }) {
  const onPhoto = jest.fn();
  const view = renderHook(() => useCameraCapture({ shots, photos, onPhoto, facing: "environment" }));
  return { ...view, onPhoto };
}

describe("useCameraCapture", () => {
  it("opens the camera on the first missing photo and takes them in order, then closes", async () => {
    const { result, onPhoto } = setup();
    act(() => result.current.openCamera());
    expect(camera.start).toHaveBeenCalledTimes(1);
    expect(result.current).toMatchObject({ open: true, shot: { id: "front" }, position: "1 of 2" });

    camera.capture.mockResolvedValueOnce({ file: file("front"), tooSmall: false });
    await act(() => result.current.shoot());
    expect(result.current.draft?.file.name).toBe("front.jpg");
    expect(result.current.draftUrl).toBe("blob:draft");

    act(() => result.current.use());
    expect(onPhoto).toHaveBeenLastCalledWith("front", expect.any(File));
    expect(result.current).toMatchObject({ shot: { id: "back" }, draft: null, position: "2 of 2" });

    camera.capture.mockResolvedValueOnce({ file: file("back"), tooSmall: true });
    await act(() => result.current.shoot());
    expect(result.current.draft?.tooSmall).toBe(true);
    act(() => result.current.use());
    expect(onPhoto).toHaveBeenLastCalledWith("back", expect.any(File));
    expect(result.current.open).toBe(false);
    expect(camera.stop).toHaveBeenCalled();
  });

  it("retakes a photo without keeping it, and retakes one shot on its own", async () => {
    const { result, onPhoto } = setup({ front: file("old-front"), back: file("old-back") });
    act(() => result.current.openCamera("back"));
    expect(result.current.shot?.id).toBe("back");
    camera.capture.mockResolvedValueOnce({ file: file("blurry"), tooSmall: false });
    await act(() => result.current.shoot());
    act(() => result.current.retake());
    expect(result.current.draft).toBeNull();
    expect(onPhoto).not.toHaveBeenCalled();

    camera.capture.mockResolvedValueOnce({ file: file("sharp"), tooSmall: false });
    await act(() => result.current.shoot());
    act(() => result.current.use());
    expect(onPhoto).toHaveBeenCalledWith("back", expect.objectContaining({ name: "sharp.jpg" }));
    expect(result.current.open).toBe(false);
  });

  it("keeps nothing when the frame couldn't be read, and closes on Cancel", async () => {
    const { result } = setup();
    act(() => result.current.openCamera());
    camera.capture.mockResolvedValueOnce(null);
    await act(() => result.current.shoot());
    expect(result.current.draft).toBeNull();
    act(() => result.current.close());
    expect(result.current.open).toBe(false);
    expect(camera.stop).toHaveBeenCalled();
  });
});

describe("useObjectUrl", () => {
  afterEach(() => jest.useRealTimers());

  it("makes a URL for the photo and releases it only once the photo is gone", () => {
    jest.useFakeTimers();
    let photo: File | null = file("front");
    const view = renderHook(() => useObjectUrl(photo));
    expect(view.result.current).toBe("blob:draft");

    view.rerender();
    jest.runAllTimers();
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();

    photo = null;
    view.rerender();
    jest.runAllTimers();
    expect(view.result.current).toBeNull();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:draft");
  });
});
