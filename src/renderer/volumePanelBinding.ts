import { createVolumePanelController } from './volumePanel.js';

/** 音量面板绑定配置。 */
export interface VolumePanelBindingOptions {
  /** 音量面板元素。 */
  panel: HTMLElement;
  /** 延迟关闭时间。 */
  closeDelayMs: number;
}

/** 音量面板绑定释放函数。 */
export type VolumePanelBindingDisposer = () => void;

/** 绑定音量面板显隐交互，避免从图标移动到面板时提前关闭。 */
export const bindVolumePanelVisibility = (options: VolumePanelBindingOptions): VolumePanelBindingDisposer => {
  /** 音量按钮与面板共享的外壳元素。 */
  const shell = options.panel.closest('.volume-shell');
  if (!(shell instanceof HTMLElement)) {
    throw new Error('未找到音量面板外壳');
  }

  /** 音量面板受控显示状态。 */
  const controller = createVolumePanelController({
    closeDelayMs: options.closeDelayMs,
    setOpen: (open) => {
      options.panel.classList.toggle('volume-panel--open', open);
    }
  });

  /** 鼠标进入音量区域时立即打开面板。 */
  const handlePointerEnter = (): void => {
    controller.open();
  };

  /** 鼠标离开音量区域时延迟关闭面板。 */
  const handlePointerLeave = (): void => {
    controller.scheduleClose();
  };

  shell.addEventListener('pointerenter', handlePointerEnter);
  shell.addEventListener('pointerleave', handlePointerLeave);

  return () => {
    shell.removeEventListener('pointerenter', handlePointerEnter);
    shell.removeEventListener('pointerleave', handlePointerLeave);
    controller.destroy();
  };
};
