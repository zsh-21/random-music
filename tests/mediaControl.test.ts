import { describe, expect, it } from 'vitest';
import {
  calculateSeekTime,
  clampVolume,
  formatMediaTime,
  formatProgressLabel,
  resolveKeyboardMediaAction,
  stepVolume
} from '../src/renderer/mediaControl.js';

describe('媒体控制工具', () => {
  it('格式化播放时间并处理未知时长', () => {
    expect(formatMediaTime(0)).toBe('00:00');
    expect(formatMediaTime(65)).toBe('01:05');
    expect(formatMediaTime(3_661)).toBe('61:01');
    expect(formatMediaTime(Number.NaN)).toBe('--:--');
  });

  it('无有效时长时进度文案显示 00:00', () => {
    expect(formatProgressLabel(0, Number.NaN)).toBe('00:00');
    expect(formatProgressLabel(12, 0)).toBe('00:00');
    expect(formatProgressLabel(26, 2163)).toBe('00:26 / 36:03');
  });

  it('根据拖拽比例计算 seek 时间并限制边界', () => {
    expect(calculateSeekTime(0.5, 200)).toBe(100);
    expect(calculateSeekTime(-1, 200)).toBe(0);
    expect(calculateSeekTime(2, 200)).toBe(200);
    expect(calculateSeekTime(0.5, Number.NaN)).toBeNull();
  });

  it('音量会被限制在 0 到 1 之间并按步长调整', () => {
    expect(clampVolume(-1)).toBe(0);
    expect(clampVolume(2)).toBe(1);
    expect(stepVolume(0.95, 0.1)).toBe(1);
    expect(stepVolume(0.05, -0.1)).toBe(0);
  });

  it('只把 Ctrl 方向键映射成播放器动作', () => {
    expect(resolveKeyboardMediaAction({ ctrlKey: true, key: 'ArrowLeft' })).toBe('previous');
    expect(resolveKeyboardMediaAction({ ctrlKey: true, key: 'ArrowRight' })).toBe('next');
    expect(resolveKeyboardMediaAction({ ctrlKey: true, key: 'ArrowUp' })).toBe('volumeUp');
    expect(resolveKeyboardMediaAction({ ctrlKey: true, key: 'ArrowDown' })).toBe('volumeDown');
    expect(resolveKeyboardMediaAction({ ctrlKey: false, key: 'ArrowDown' })).toBeNull();
    expect(resolveKeyboardMediaAction({ ctrlKey: true, key: 'Enter' })).toBeNull();
  });
});
