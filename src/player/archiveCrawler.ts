import { runtimeConfig } from '../shared/config.js';
import { BUILTIN_SEARCH_TAGS, resolveSearchTagQuery } from '../shared/searchTags.js';
import type { SearchTag, Track } from '../shared/types.js';

/** 可注入的 fetch 类型，测试中用固定响应替代真实网络。 */
type FetchImpl = (input: string, init?: RequestInit) => Promise<Response>;

/** Internet Archive 搜索文档结构。 */
interface ArchiveSearchDoc {
  /** Internet Archive 条目标识。 */
  identifier?: unknown;
  /** 搜索结果标题。 */
  title?: unknown;
  /** 搜索结果作者。 */
  creator?: unknown;
}

/** Internet Archive metadata 文件结构。 */
interface ArchiveFile {
  /** 文件名。 */
  name?: unknown;
  /** 文件格式。 */
  format?: unknown;
  /** 音频时长，部分条目以字符串返回。 */
  length?: unknown;
}

/** Internet Archive metadata 响应结构。 */
interface ArchiveMetadataResponse {
  /** 元数据主体。 */
  metadata?: {
    /** 曲目标题。 */
    title?: unknown;
    /** 曲目作者。 */
    creator?: unknown;
  };
  /** 条目文件列表。 */
  files?: ArchiveFile[];
}

/** Internet Archive 搜索响应结构。 */
interface ArchiveSearchResponse {
  /** 搜索响应主体。 */
  response?: {
    /** 搜索命中的文档。 */
    docs?: ArchiveSearchDoc[];
  };
}

/** 在线音源创建参数。 */
export interface ArchiveCrawlerOptions {
  /** 可注入 fetch 实现，默认使用全局 fetch。 */
  fetchImpl?: FetchImpl;
  /** 可注入随机数，测试时固定候选选择。 */
  random?: () => number;
  /** 固定搜索标签或动态搜索标签读取器。 */
  searchTag?: SearchTag | (() => SearchTag);
}

/** 可接受的 MP3 格式关键字。 */
const MP3_FORMAT_KEYWORDS = ['mp3', 'mpeg'];

/** Internet Archive 高级搜索接口地址。 */
const ARCHIVE_SEARCH_ENDPOINT = 'https://archive.org/advancedsearch.php';

/** Internet Archive metadata 接口地址前缀。 */
const ARCHIVE_METADATA_ENDPOINT = 'https://archive.org/metadata';

/** Internet Archive 下载地址前缀。 */
const ARCHIVE_DOWNLOAD_ENDPOINT = 'https://archive.org/download';

/** 安全读取字符串字段，避免外部 JSON 结构异常导致运行时错误。 */
const readString = (value: unknown): string | undefined => {
  if (typeof value !== 'string') {
    return undefined;
  }

  /** 去除首尾空白后的字符串。 */
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
};

/** 解析数字字段，失败时返回 undefined。 */
const readNumber = (value: unknown): number | undefined => {
  /** 数字值，兼容字符串和数字两种来源。 */
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
};

/** 判断文件是否为可播放 MP3。 */
const isPlayableMp3File = (file: ArchiveFile): boolean => {
  /** 文件名。 */
  const name = readString(file.name)?.toLowerCase();
  /** 文件格式。 */
  const format = readString(file.format)?.toLowerCase() ?? '';
  if (!name?.endsWith('.mp3')) {
    return false;
  }

  return MP3_FORMAT_KEYWORDS.some((keyword) => format.includes(keyword)) || format.length === 0;
};

/** 从 metadata 文件列表中选择可播放 MP3 文件。 */
export const pickPlayableMp3File = (files: ArchiveFile[]): ArchiveFile | null => {
  /** 可播放 MP3 文件列表。 */
  const mp3Files = files.filter(isPlayableMp3File);
  return mp3Files[0] ?? null;
};

/** 构建 Internet Archive 下载地址，并正确编码路径片段。 */
export const buildArchiveDownloadUrl = (identifier: string, fileName: string): string =>
  `${ARCHIVE_DOWNLOAD_ENDPOINT}/${encodeURIComponent(identifier)}/${encodeURIComponent(fileName)}`;

/** 构建 Internet Archive 搜索地址。 */
const buildSearchUrl = (tag: SearchTag): string => {
  /** 搜索参数。 */
  const params = new URLSearchParams();
  params.set('q', `mediatype:audio AND format:"VBR MP3" AND ${resolveSearchTagQuery(tag)}`);
  params.append('fl[]', 'identifier');
  params.append('fl[]', 'title');
  params.append('fl[]', 'creator');
  params.set('rows', String(runtimeConfig.archive.searchRows));
  params.set('page', '1');
  params.set('output', 'json');
  return `${ARCHIVE_SEARCH_ENDPOINT}?${params.toString()}`;
};

/** 尝试把搜索文档转换成可播放曲目。 */
const resolvePlayableTrack = async (fetchImpl: FetchImpl, doc: ArchiveSearchDoc): Promise<Track | null> => {
  /** 条目标识。 */
  const identifier = readString(doc.identifier);
  if (!identifier) {
    return null;
  }

  /** metadata 响应。 */
  const metadata = await fetchJson<ArchiveMetadataResponse>(
    fetchImpl,
    `${ARCHIVE_METADATA_ENDPOINT}/${encodeURIComponent(identifier)}`
  );
  /** 可播放 MP3 文件。 */
  const audioFile = pickPlayableMp3File(metadata.files ?? []);
  /** 封面文件。 */
  const artworkFile = (metadata.files ?? []).find((file) => readString(file.name) === '__ia_thumb.jpg');
  /** MP3 文件名。 */
  const audioFileName = readString(audioFile?.name);
  if (!audioFileName) {
    return null;
  }

  return {
    url: buildArchiveDownloadUrl(identifier, audioFileName),
    title: readString(metadata.metadata?.title) ?? readString(doc.title) ?? '在线音乐',
    artist: readString(metadata.metadata?.creator) ?? readString(doc.creator),
    source: 'archive',
    identifier,
    artworkUrl: artworkFile?.name ? buildArchiveDownloadUrl(identifier, String(artworkFile.name)) : undefined,
    duration: readNumber(audioFile?.length)
  };
};

/** 以超时方式读取 JSON，防止网络无响应拖住播放器。 */
const fetchJson = async <T>(fetchImpl: FetchImpl, url: string): Promise<T> => {
  /** 取消控制器，用于请求超时。 */
  const controller = new AbortController();
  /** 超时定时器。 */
  const timer = setTimeout(() => controller.abort(), runtimeConfig.archive.timeoutMs);

  try {
    /** 网络响应对象。 */
    const response = await fetchImpl(url, { signal: controller.signal });
    if (!response.ok) {
      throw new Error(`请求失败：${response.status}`);
    }
    return (await response.json()) as T;
  } finally {
    clearTimeout(timer);
  }
};

/** 读取当前搜索标签。 */
const resolveSearchTag = (searchTag: SearchTag | (() => SearchTag) | undefined): SearchTag => {
  if (typeof searchTag === 'function') {
    return searchTag();
  }

  return searchTag ?? BUILTIN_SEARCH_TAGS.find((tag) => tag.id === runtimeConfig.archive.defaultTagId) ?? BUILTIN_SEARCH_TAGS[0];
};

/** 创建 Internet Archive 在线音源。 */
export const createArchiveCrawlerSource = (options: ArchiveCrawlerOptions = {}) => {
  /** 实际 fetch 实现。 */
  const fetchImpl = options.fetchImpl ?? fetch;
  /** 实际随机函数。 */
  const random = options.random ?? Math.random;

  return async (): Promise<Track | null> => {
    try {
      /** 当前搜索标签。 */
      const searchTag = resolveSearchTag(options.searchTag);
      /** 搜索响应。 */
      const searchResult = await fetchJson<ArchiveSearchResponse>(fetchImpl, buildSearchUrl(searchTag));
      /** 搜索候选文档。 */
      const docs = searchResult.response?.docs ?? [];
      if (docs.length === 0) {
        return null;
      }

      /** 随机起点，避免每次都播放同一个搜索结果。 */
      const startIndex = Math.floor(random() * docs.length);
      for (let offset = 0; offset < docs.length; offset += 1) {
        /** 当前候选文档。 */
        const doc = docs[(startIndex + offset) % docs.length];
        /** 当前候选解析出的曲目。 */
        const track = await resolvePlayableTrack(fetchImpl, doc);
        if (track) {
          return track;
        }
      }

      return null;
    } catch {
      return null;
    }
  };
};
