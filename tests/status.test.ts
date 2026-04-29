import { describe, expect, it } from 'vitest';
import { createStatusModel } from '../src/renderer/statusModel.js';

describe('播放状态模型', () => {
  it('播放、暂停、加载、错误状态映射到稳定 CSS 类名', () => {
    /** 状态模型负责把业务状态转换成 UI 类名。 */
    const model = createStatusModel();

    expect(model.toIndicatorClass('playing')).toBe('status-dot--playing');
    expect(model.toIndicatorClass('paused')).toBe('status-dot--idle');
    expect(model.toIndicatorClass('loading')).toBe('status-dot--loading');
    expect(model.toIndicatorClass('error')).toBe('status-dot--error');
    expect(model.toIndicatorClass('empty')).toBe('status-dot--idle');
  });
});
