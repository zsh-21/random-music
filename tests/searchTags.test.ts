import { describe, expect, it } from 'vitest';
import {
  BUILTIN_SEARCH_TAGS,
  createCustomSearchTag,
  mergeSearchTags,
  resolveSearchTagQuery
} from '../src/shared/searchTags.js';

describe('搜索标签', () => {
  it('提供 8 个内置氛围场景标签', () => {
    expect(BUILTIN_SEARCH_TAGS.map((tag) => tag.label)).toEqual([
      'FOCUS',
      'AMBIENT',
      'DEEP',
      'LOFI',
      'PIANO',
      'JAZZ',
      'SLEEP',
      'RAIN'
    ]);
  });

  it('创建自定义标签时会修剪、限制长度并生成安全查询', () => {
    const tag = createCustomSearchTag('  late night coding  ');

    expect(tag).toEqual({
      id: 'custom-late-night-coding',
      label: 'LATE NIGHT CODING',
      query: 'collection:opensource_audio AND (subject:"late night coding" OR title:"late night coding")',
      builtin: false
    });
  });

  it('空标签会返回 null，重复标签会复用已有标签', () => {
    expect(createCustomSearchTag('   ')).toBeNull();
    expect(mergeSearchTags([{ label: 'focus' }, { label: '自定义' }, { label: '自定义' }]).map((tag) => tag.label)).toEqual([
      'FOCUS',
      'AMBIENT',
      'DEEP',
      'LOFI',
      'PIANO',
      'JAZZ',
      'SLEEP',
      'RAIN',
      '自定义'
    ]);
  });

  it('解析标签查询时优先使用标签自己的 query', () => {
    const tag = createCustomSearchTag('ocean')!;

    expect(resolveSearchTagQuery(tag)).toContain('title:"ocean"');
  });
});
