import { describe, expect, it } from 'vitest';

import { placeMenu } from './menu-placement';

describe('placeMenu', () => {
  it('opens below, at the preferred height, when there is room', () => {
    expect(placeMenu({ top: 100, bottom: 140 }, 800, 220)).toEqual({ top: 144, maxHeight: 220 });
  });

  it('flips above when the control is near the bottom and there is more room above', () => {
    expect(placeMenu({ top: 640, bottom: 680 }, 780, 220)).toEqual({ bottom: 144, maxHeight: 220 });
  });

  it('caps the height to the room above when that is also tight', () => {
    expect(placeMenu({ top: 150, bottom: 190 }, 220, 220)).toEqual({ bottom: 74, maxHeight: 134 });
  });

  it('shrinks to the room below instead of flipping when above is no better', () => {
    expect(placeMenu({ top: 100, bottom: 140 }, 330, 220)).toEqual({ top: 144, maxHeight: 174 });
  });

  it('never returns a negative height', () => {
    expect(placeMenu({ top: 5, bottom: 45 }, 50, 220).maxHeight).toBe(0);
  });
});
