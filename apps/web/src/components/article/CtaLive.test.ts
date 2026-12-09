import { describe, expect, it, vi } from "vitest";

import { bitsScene } from "./CtaLive";

describe("bitsScene", () => {
  it("keeps drawing when the clock restarts after the card leaves and re-enters the screen", () => {
    const ctx = { clearRect: vi.fn(), fillText: vi.fn() } as unknown as CanvasRenderingContext2D;
    const scene = bitsScene("monospace");
    scene.resize(300, 120);
    scene.draw(ctx, 16, null, false);
    scene.draw(ctx, 20000, null, true);
    scene.draw(ctx, 16, null, false);
    expect(ctx.fillText).toHaveBeenCalled();
  });
});
