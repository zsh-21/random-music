import { runtimeConfig } from '../shared/config.js';
import { resolveKeyboardMediaAction, stepVolume } from './mediaControl.js';

/** 媒体快捷键绑定配置。 */
export interface KeyboardMediaBindingOptions {
  /** 播放上一首。 */
  playPrevious: () => void;
  /** 播放下一首。 */
  playNext: () => void;
  /** 获取当前音量。 */
  getVolume: () => number;
  /** 设置调整后的音量。 */
  setVolume: (volume: number) => void;
}

/** 媒体快捷键绑定释放函数。 */
export type KeyboardMediaBindingDisposer = () => void;

/** 判断当前键盘焦点是否在表单控件内。 */
const isFormControlFocused = (): boolean => {
  /** 当前焦点元素。 */
  const activeElement = document.activeElement;
  return activeElement instanceof HTMLInputElement || activeElement instanceof HTMLTextAreaElement || activeElement instanceof HTMLSelectElement;
};

/** 绑定应用聚焦态 Ctrl 方向键媒体快捷键。 */
export const bindKeyboardMediaShortcuts = (options: KeyboardMediaBindingOptions): KeyboardMediaBindingDisposer => {
  /** 聚焦在应用内时处理 Ctrl 方向键媒体快捷键。 */
  const handleKeyboardShortcut = (event: KeyboardEvent): void => {
    if (isFormControlFocused()) {
      return;
    }

    /** 解析出的媒体动作。 */
    const action = resolveKeyboardMediaAction(event);
    if (!action) {
      return;
    }

    event.preventDefault();
    if (action === 'previous') {
      options.playPrevious();
      return;
    }
    if (action === 'next') {
      options.playNext();
      return;
    }

    options.setVolume(stepVolume(options.getVolume(), action === 'volumeUp' ? runtimeConfig.audio.volumeStep : -runtimeConfig.audio.volumeStep));
  };

  window.addEventListener('keydown', handleKeyboardShortcut);

  return () => {
    window.removeEventListener('keydown', handleKeyboardShortcut);
  };
};
