import { describe, expect, it } from 'vitest';
import { formatAuthorLabel, formatTrackTitle } from '../src/renderer/trackFormat.js';
import type { Track } from '../src/shared/types.js';

describe('曲目信息格式化', () => {
  it('存在作者时显示曲名与作者', () => {
    /** 带作者的曲目，用于验证主信息格式。 */
    const track: Track = { url: 'local://一号', title: '玻璃回声', artist: '声场作者', source: 'local' };

    expect(formatTrackTitle(track)).toBe('玻璃回声 - 声场作者');
    expect(formatAuthorLabel(track)).toBe('声场作者');
  });

  it('缺失作者时保留曲名并显示中文兜底作者文案', () => {
    /** 缺少作者的曲目，用于验证作者装饰区不能硬编码英文。 */
    const track: Track = { url: 'local://二号', title: '无名频率', source: 'local' };

    expect(formatTrackTitle(track)).toBe('无名频率');
    expect(formatAuthorLabel(track)).toBe('未知作者');
  });

  it('标题过长时裁剪到三十个字符并追加省略号', () => {
    /** 长标题曲目，用于验证 UI 文本边界处理。 */
    const track: Track = {
      url: 'local://三号',
      title: '这是一首用于验证界面边界处理的非常非常长的曲目名称并继续延长',
      artist: '作者',
      source: 'local'
    };

    expect(formatTrackTitle(track).length).toBe(31);
    expect(formatTrackTitle(track).endsWith('…')).toBe(true);
  });
});
