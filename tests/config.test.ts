import { describe, expect, it } from 'vitest';
import { createRuntimeConfig } from '../src/shared/config.js';

describe('运行配置', () => {
  it('默认配置符合窗口、队列与快捷键规格', () => {
    /** 默认配置对象，是所有运行参数的单一入口。 */
    const config = createRuntimeConfig();

    expect(config.window.width).toBe(450);
    expect(config.window.height).toBe(129);
    expect(config.window.baseWidth).toBe(1050);
    expect(config.window.baseHeight).toBe(300);
    expect(config.window.minWidth).toBe(360);
    expect(config.window.maxWidth).toBe(1050);
    expect(config.shortcut.defaultAccelerator).toBe('Alt+M');
    expect(config.queue.maxSize).toBe(5);
    expect(config.queue.recentLimit).toBe(5);
    expect(config.audio.maxConsecutiveFailures).toBe(3);
    expect(config.audio.volumeStep).toBe(0.1);
    expect(config.archive.defaultTagId).toBe('focus');
    expect(config.windowInteraction.defaultPinned).toBe(false);
    expect(config.windowInteraction.autoHideOnBlur).toBe(true);
    expect(config.windowInteraction.hideAnimationMs).toBe(150);
    expect(config.windowInteraction.volumePanelCloseDelayMs).toBe(250);
    expect(config.tray.tooltip).toBe('SONICGLASS 在线随机音乐');
    expect(config.tray.showLabel).toBe('显示 SONICGLASS');
    expect(config.tray.exitLabel).toBe('退出');
    expect(config.chromium.commandLineSwitches).toEqual([
      { name: 'disable-gpu-shader-disk-cache' },
      { name: 'disable-http-cache' },
      { name: 'disk-cache-size', value: '0' }
    ]);
  });
});
