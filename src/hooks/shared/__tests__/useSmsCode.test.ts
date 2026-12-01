/** @jest-environment jsdom */
import { useSmsCode } from "@/hooks/shared/useSmsCode";
import { renderHook } from "@/test/render-hook";

describe("useSmsCode focusFirst", () => {
  it("puts the cursor in the first box when the step opens", () => {
    const box = document.createElement("input");
    box.id = "code-box";
    document.body.appendChild(box);
    renderHook(() => useSmsCode(jest.fn(), false, null, "code-box", true));
    expect(document.activeElement).toBe(box);
    box.remove();
  });

  it("leaves focus alone without it", () => {
    const box = document.createElement("input");
    box.id = "code-box-2";
    document.body.appendChild(box);
    renderHook(() => useSmsCode(jest.fn(), false, null, "code-box-2"));
    expect(document.activeElement).not.toBe(box);
    box.remove();
  });
});
