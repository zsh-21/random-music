import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** 按 UTF-8 读取源码，确保中文和 HTML 结构断言稳定。 */
const readSource = (path: string): string => readFileSync(path, 'utf8');

describe('搜索标签 IPC 与 UI 合同', () => {
  it('安全 API 暴露标签读取、添加和切换能力', () => {
    const types = readSource('src/shared/types.ts');
    const preload = readSource('src/preload.ts');

    expect(types).toContain('interface SearchTag');
    expect(types).toContain('getSearchTags');
    expect(types).toContain('addSearchTag');
    expect(types).toContain('setSearchTag');
    expect(preload).toContain('GET_SEARCH_TAGS_CHANNEL');
    expect(preload).toContain('ADD_SEARCH_TAG_CHANNEL');
    expect(preload).toContain('SET_SEARCH_TAG_CHANNEL');
  });

  it('UI 包含时间显示、可拖拽进度、音量柱和标签输入框', () => {
    const html = readSource('src/ui/index.html');
    const css = `${readSource('src/ui/style.css')}\n${readSource('src/ui/tags.css')}\n${readSource('src/ui/volume.css')}`;
    const renderer = readSource('src/renderer/renderer.ts');

    expect(html).toContain('progressTimeLabel');
    expect(html).toContain('role="slider"');
    expect(html).toContain('volumePanel');
    expect(html).toContain('volumeSlider');
    expect(html).toContain('tagInput');
    expect(css).toContain('.volume-panel');
    expect(css).toContain('.volume-panel--open');
    expect(css).toContain('overflow: hidden');
    expect(css).toContain('::-webkit-slider-thumb');
    expect(css).not.toContain('.volume-shell:hover .volume-panel');
    expect(css).not.toContain('rotate(-90deg)');
    expect(css).toContain('.tag-input');
    expect(renderer).toContain('bindVolumePanelVisibility');
    expect(renderer).toContain('getSearchTags');
    expect(renderer).toContain('addSearchTag');
  });
});
