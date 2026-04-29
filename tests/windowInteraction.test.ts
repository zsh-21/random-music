import { describe, expect, it } from 'vitest';
import { createWindowInteractionController } from '../src/main/windowInteraction.js';

describe('窗口交互控制器', () => {
  it('默认不固定窗口', () => {
    /** 窗口交互控制器实例，用于验证默认锁定状态。 */
    const controller = createWindowInteractionController();

    expect(controller.getState()).toEqual({ pinned: false });
  });

  it('重复切换固定状态时返回最新状态', () => {
    /** 窗口交互控制器实例，用于验证固定按钮切换行为。 */
    const controller = createWindowInteractionController();

    expect(controller.togglePinned()).toEqual({ pinned: true });
    expect(controller.togglePinned()).toEqual({ pinned: false });
  });

  it('未固定且窗口可见时允许失焦自动隐藏', () => {
    /** 窗口交互控制器实例，用于验证失焦隐藏条件。 */
    const controller = createWindowInteractionController();

    expect(controller.shouldHideOnBlur(true)).toBe(true);
  });

  it('固定后失焦不允许自动隐藏', () => {
    /** 窗口交互控制器实例，用于验证固定锁定条件。 */
    const controller = createWindowInteractionController();

    controller.togglePinned();

    expect(controller.shouldHideOnBlur(true)).toBe(false);
  });
});
