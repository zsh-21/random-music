import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** 使用 UTF-8 读取源码文件，避免中文断言受系统默认编码影响。 */
const readSource = (path: string): string => readFileSync(path, 'utf8');

describe('窗口交互 IPC 与 UI 合同', () => {
  it('预加载脚本暴露固定状态 IPC 能力', () => {
    /** 预加载脚本源码。 */
    const preload = readSource('src/preload.ts');
    /** 共享类型源码。 */
    const types = readSource('src/shared/types.ts');

    expect(types).toContain('toggleWindowPinned');
    expect(types).toContain('getWindowInteractionState');
    expect(types).toContain('onWindowPinStateChanged');
    expect(preload).toContain('TOGGLE_WINDOW_PINNED_CHANNEL');
    expect(preload).toContain('GET_WINDOW_INTERACTION_STATE_CHANNEL');
    expect(preload).toContain('WINDOW_PIN_STATE_CHANGED_CHANNEL');
  });

  it('固定按钮具有可访问状态和高亮样式', () => {
    /** UI HTML 源码。 */
    const html = readSource('src/ui/index.html');
    /** UI 样式源码。 */
    const css = readSource('src/ui/style.css');
    /** 渲染进程源码。 */
    const renderer = readSource('src/renderer/renderer.ts');

    expect(html).toContain('id="pinButton"');
    expect(html).toContain('aria-pressed="false"');
    expect(css).toContain('.pin-button--active');
    expect(renderer).toContain('toggleWindowPinned');
    expect(renderer).toContain('aria-pressed');
  });

  it('烟雾截图期间不会被失焦自动隐藏打断', () => {
    /** 主进程源码。 */
    const main = readSource('src/main/main.ts');

    expect(main).toContain('isSmokeAutomationRunning');
    expect(main).toContain('if (isSmokeAutomationRunning || window.isDestroyed()');
    expect(main).toContain('isSmokeAutomationRunning = true');
  });
});
