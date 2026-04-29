import type { SearchTag } from './types.js';

/** 自定义标签最大可见长度，避免用户输入破坏横向播放器布局。 */
const CUSTOM_TAG_MAX_LENGTH = 24;

/** 标签查询最大长度，限制外部搜索参数规模。 */
const CUSTOM_QUERY_MAX_LENGTH = 48;

/** 自定义标签 ID 前缀，避免和内置标签冲突。 */
const CUSTOM_TAG_ID_PREFIX = 'custom-';

/** 内置氛围场景标签，作为用户首次启动时的默认搜索入口。 */
export const BUILTIN_SEARCH_TAGS: SearchTag[] = [
  { id: 'focus', label: 'FOCUS', query: 'collection:opensource_audio AND subject:instrumental', builtin: true },
  { id: 'ambient', label: 'AMBIENT', query: 'collection:opensource_audio AND subject:ambient', builtin: true },
  { id: 'deep', label: 'DEEP', query: 'collection:opensource_audio AND subject:electronic', builtin: true },
  { id: 'lofi', label: 'LOFI', query: 'collection:opensource_audio AND (subject:lofi OR subject:"lo-fi")', builtin: true },
  { id: 'piano', label: 'PIANO', query: 'collection:opensource_audio AND subject:piano', builtin: true },
  { id: 'jazz', label: 'JAZZ', query: 'collection:opensource_audio AND subject:jazz', builtin: true },
  { id: 'sleep', label: 'SLEEP', query: 'collection:opensource_audio AND (subject:sleep OR subject:relaxation)', builtin: true },
  { id: 'rain', label: 'RAIN', query: 'collection:opensource_audio AND (subject:rain OR title:rain)', builtin: true }
];

/** 归一化标签可见文本，英文转大写，中文等非英文内容保持原样。 */
export const normalizeSearchTagLabel = (label: string): string => {
  /** 去除多余空白并压缩连续空白后的标签文本。 */
  const trimmedLabel = label.trim().replace(/\s+/g, ' ').slice(0, CUSTOM_TAG_MAX_LENGTH);
  if (/^[\x00-\x7F]+$/.test(trimmedLabel)) {
    return trimmedLabel.toUpperCase();
  }
  return trimmedLabel;
};

/** 生成稳定标签 ID，无法生成时返回空字符串供调用方判空。 */
const createSearchTagId = (label: string): string => {
  /** 小写后的基础文本。 */
  const lowerLabel = label.toLowerCase();
  /** 使用 ASCII 安全字符生成 ID 主体。 */
  const asciiSlug = lowerLabel.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  if (asciiSlug) {
    return `${CUSTOM_TAG_ID_PREFIX}${asciiSlug}`;
  }
  /** 非 ASCII 标签使用 URL 编码，确保 ID 仍然稳定可比较。 */
  return `${CUSTOM_TAG_ID_PREFIX}${encodeURIComponent(label).replace(/%/g, '').toLowerCase()}`;
};

/** 转义 Internet Archive 查询文本中的双引号。 */
const escapeQueryText = (label: string): string => label.replace(/"/g, '').slice(0, CUSTOM_QUERY_MAX_LENGTH);

/** 创建自定义搜索标签，非法输入返回 null。 */
export const createCustomSearchTag = (label: string): SearchTag | null => {
  /** 归一化后的可见标签。 */
  const normalizedLabel = normalizeSearchTagLabel(label);
  if (!normalizedLabel) {
    return null;
  }

  /** 用于在线查询的安全关键词。 */
  const queryText = escapeQueryText(normalizedLabel.toLowerCase());
  /** 自定义标签 ID。 */
  const id = createSearchTagId(queryText);
  if (!id) {
    return null;
  }

  return {
    id,
    label: normalizedLabel,
    query: `collection:opensource_audio AND (subject:"${queryText}" OR title:"${queryText}")`,
    builtin: false
  };
};

/** 合并内置标签和持久化自定义标签，并按标签 ID 去重。 */
export const mergeSearchTags = (storedTags: Array<Partial<SearchTag> & { label?: string }> = []): SearchTag[] => {
  /** 已合并标签集合。 */
  const mergedTags = [...BUILTIN_SEARCH_TAGS];
  /** 已存在的标签 ID。 */
  const existingIds = new Set(mergedTags.map((tag) => tag.id));
  /** 已存在的标签文本，用于阻止自定义标签和内置标签重名。 */
  const existingLabels = new Set(mergedTags.map((tag) => tag.label));

  storedTags.forEach((storedTag) => {
    /** 从持久化配置恢复自定义标签。 */
    const tag = createCustomSearchTag(storedTag.label ?? '');
    if (!tag || existingIds.has(tag.id) || existingLabels.has(tag.label)) {
      return;
    }

    existingIds.add(tag.id);
    existingLabels.add(tag.label);
    mergedTags.push(tag);
  });

  return mergedTags;
};

/** 解析标签对应的 Internet Archive 查询片段。 */
export const resolveSearchTagQuery = (tag: SearchTag): string => tag.query;
