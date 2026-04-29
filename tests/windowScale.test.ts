import { describe, expect, it } from 'vitest';
import { calculateScaledWindowSize } from '../src/shared/windowScale.js';

describe('窗口等比缩放计算', () => {
  it('默认 450px 宽度会得到等比高度和缩放比例', () => {
    /** 默认窗口缩放结果。 */
    const size = calculateScaledWindowSize(450);

    expect(size.width).toBe(450);
    expect(size.height).toBe(129);
    expect(size.scale).toBeCloseTo(450 / 1050, 5);
  });

  it('小于最小宽度时会夹到 360px 并保持比例', () => {
    /** 最小窗口缩放结果。 */
    const size = calculateScaledWindowSize(200);

    expect(size.width).toBe(360);
    expect(size.height).toBe(103);
    expect(size.scale).toBeCloseTo(360 / 1050, 5);
  });

  it('大于最大宽度时会夹到 1050px 并保持比例', () => {
    /** 最大窗口缩放结果。 */
    const size = calculateScaledWindowSize(1600);

    expect(size.width).toBe(1050);
    expect(size.height).toBe(300);
    expect(size.scale).toBe(1);
  });
});
