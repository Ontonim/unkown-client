/** @jest-environment jsdom */
import { useCamera } from "@/hooks/kyc/useCamera";
import { act, renderHook } from "@/test/render-hook";

const getUserMedia = jest.fn();
const refusal = (name: string) => Object.assign(new Error(name), { name });

function fakeStream() {
  const track = { stop: jest.fn(), addEventListener: jest.fn() };
  return { track, getTracks: () => [track], getVideoTracks: () => [track] };
}

beforeEach(() => {
  getUserMedia.mockReset();
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia } });
});

describe("useCamera", () => {
  it("asks for less when the camera refuses a large picture", async () => {
    getUserMedia.mockRejectedValueOnce(refusal("NotReadableError")).mockRejectedValueOnce(refusal("OverconstrainedError"));
    getUserMedia.mockResolvedValueOnce(fakeStream());
    const { result } = renderHook(() => useCamera("environment"));
    await act(() => result.current.start());
    expect(getUserMedia).toHaveBeenLastCalledWith({ audio: false, video: true });
    expect(result.current).toMatchObject({ status: "live", problem: null });
  });

  it("doesn't ask again after a no, until the investor tries again", async () => {
    getUserMedia.mockRejectedValueOnce(refusal("NotAllowedError"));
    const { result } = renderHook(() => useCamera("environment"));
    await act(() => result.current.start());
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(result.current).toMatchObject({ status: "error", problem: "denied" });

    getUserMedia.mockResolvedValueOnce(fakeStream());
    await act(() => result.current.start());
    expect(result.current).toMatchObject({ status: "live", problem: null });
  });

  it("turns off a camera that answers after the screen closed it", async () => {
    let answer: (stream: unknown) => void = () => {};
    getUserMedia.mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    const { result } = renderHook(() => useCamera("user"));
    let opening: Promise<void> | undefined;
    act(() => {
      opening = result.current.start();
    });
    act(() => result.current.stop());
    const late = fakeStream();
    await act(async () => {
      answer(late);
      await opening;
    });
    expect(late.track.stop).toHaveBeenCalled();
    expect(result.current.status).toBe("off");
  });
});
