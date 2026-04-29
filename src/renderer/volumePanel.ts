/** 音量面板控制器配置。 */
export interface VolumePanelControllerOptions {
  /** 离开音量区域后的延迟关闭时间。 */
  closeDelayMs: number;
  /** 设置面板打开状态。 */
  setOpen: (open: boolean) => void;
}

/** 音量面板控制器，避免图标到面板之间的 hover 断层导致提前关闭。 */
export interface VolumePanelController {
  /** 立即打开面板并取消等待关闭。 */
  open: () => void;
  /** 安排延迟关闭面板。 */
  scheduleClose: () => void;
  /** 销毁控制器并清理未完成定时器。 */
  destroy: () => void;
}

/** 创建音量面板控制器。 */
export const createVolumePanelController = (options: VolumePanelControllerOptions): VolumePanelController => {
  /** 延迟关闭定时器。 */
  let closeTimer: ReturnType<typeof setTimeout> | null = null;

  /** 清理延迟关闭定时器。 */
  const clearCloseTimer = (): void => {
    if (closeTimer !== null) {
      clearTimeout(closeTimer);
      closeTimer = null;
    }
  };

  return {
    /** 打开时取消关闭任务，保证从图标移动到面板时不闪退。 */
    open: (): void => {
      clearCloseTimer();
      options.setOpen(true);
    },

    /** 离开音量区域后延迟关闭，给鼠标移动留出缓冲时间。 */
    scheduleClose: (): void => {
      clearCloseTimer();
      closeTimer = setTimeout(() => {
        options.setOpen(false);
        closeTimer = null;
      }, options.closeDelayMs);
    },

    /** 销毁时释放定时器，避免窗口卸载后仍回调。 */
    destroy: (): void => {
      clearCloseTimer();
    }
  };
};
