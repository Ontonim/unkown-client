import { cameraProblem, cameraRequests, isTooSmall, MAX_SIDE, needsAnotherDevice, photoSize } from "@/lib/kyc/camera";

describe("cameraProblem", () => {
  it.each([
    ["NotAllowedError", "denied"],
    ["SecurityError", "denied"],
    ["NotFoundError", "no_camera"],
    ["OverconstrainedError", "no_camera"],
    ["NotReadableError", "in_use"],
    ["AbortError", "in_use"],
    ["TypeError", "unsupported"],
  ])("sorts %s as %s", (name, problem) => {
    expect(cameraProblem({ name })).toBe(problem);
  });

  it("treats anything else as unsupported", () => {
    expect(cameraProblem(null)).toBe("unsupported");
    expect(cameraProblem("boom")).toBe("unsupported");
  });

  it("sends the investor to another device only when this one has no camera to use", () => {
    expect(needsAnotherDevice("no_camera")).toBe(true);
    expect(needsAnotherDevice("unsupported")).toBe(true);
    expect(needsAnotherDevice("denied")).toBe(false);
    expect(needsAnotherDevice("in_use")).toBe(false);
  });
});

describe("cameraRequests", () => {
  it("asks for a sharp picture from the right side first, then for any camera", () => {
    const requests = cameraRequests("environment");
    expect(requests[0].video).toMatchObject({ facingMode: { ideal: "environment" }, width: { ideal: 1920 } });
    expect(requests.at(-1)).toEqual({ audio: false, video: true });
  });
});

describe("photo size", () => {
  it("keeps a small frame as it is and scales a large one to the longest side", () => {
    expect(photoSize(1280, 720)).toEqual({ width: 1280, height: 720 });
    expect(photoSize(4000, 3000)).toEqual({ width: MAX_SIDE, height: 1500 });
    expect(photoSize(3000, 4000)).toEqual({ width: 1500, height: MAX_SIDE });
  });

  it("calls a frame too small to read when its short side is under 600px", () => {
    expect(isTooSmall(640, 480)).toBe(true);
    expect(isTooSmall(1280, 720)).toBe(false);
  });
});
