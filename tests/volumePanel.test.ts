import { describe, expect, it, vi } from 'vitest';
import { createVolumePanelController } from '../src/renderer/volumePanel.js';

describe('音量面板控制器', () => {
  it('进入面板时显示，离开后延迟关闭', () => {
    vi.useFakeTimers();
    /** 当前面板是否打开。 */
    let open = false;
    /** 音量面板控制器实例。 */
    const controller = createVolumePanelController({
      closeDelayMs: 250,
      setOpen: (nextOpen) => {
        open = nextOpen;
      }
    });

    controller.open();
    expect(open).toBe(true);

    controller.scheduleClose();
    expect(open).toBe(true);

    vi.advanceTimersByTime(249);
    expect(open).toBe(true);

    vi.advanceTimersByTime(1);
    expect(open).toBe(false);
    vi.useRealTimers();
  });

  it('再次进入会取消等待关闭', () => {
    vi.useFakeTimers();
    /** 当前面板是否打开。 */
    let open = false;
    /** 音量面板控制器实例。 */
    const controller = createVolumePanelController({
      closeDelayMs: 250,
      setOpen: (nextOpen) => {
        open = nextOpen;
      }
    });

    controller.open();
    controller.scheduleClose();
    controller.open();
    vi.advanceTimersByTime(250);

    expect(open).toBe(true);
    controller.destroy();
    vi.useRealTimers();
  });
});
