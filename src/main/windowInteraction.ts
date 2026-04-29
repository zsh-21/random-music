import { runtimeConfig } from '../shared/config.js';
import type { WindowInteractionState } from '../shared/types.js';

/** 窗口交互控制器，集中维护固定锁定状态与失焦隐藏判定。 */
export interface WindowInteractionController {
  /** 获取当前窗口交互状态快照。 */
  getState: () => WindowInteractionState;
  /** 切换固定锁定状态，并返回切换后的状态。 */
  togglePinned: () => WindowInteractionState;
  /** 判断当前失焦事件是否应该触发自动隐藏。 */
  shouldHideOnBlur: (windowVisible: boolean) => boolean;
}

/** 创建窗口交互控制器，默认值来自集中运行配置。 */
export const createWindowInteractionController = (): WindowInteractionController => {
  /** 当前是否固定锁定窗口，固定后点击外部区域不自动隐藏。 */
  let pinned = runtimeConfig.windowInteraction.defaultPinned;

  return {
    /** 返回不可变状态快照，避免调用方直接修改内部状态。 */
    getState: () => ({ pinned }),

    /** 固定按钮每次点击取反，保证重复点击状态稳定可预期。 */
    togglePinned: () => {
      pinned = !pinned;
      return { pinned };
    },

    /** 仅在启用自动隐藏、窗口可见且未固定时允许失焦隐藏。 */
    shouldHideOnBlur: (windowVisible: boolean) =>
      runtimeConfig.windowInteraction.autoHideOnBlur && windowVisible && !pinned
  };
};
