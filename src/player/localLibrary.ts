import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Track } from '../shared/types.js';

/** 本地曲库 JSON 文件名。 */
const TRACKS_FILE_NAME = 'tracks.json';

/** 本地曲库条目原始结构，来自 local/tracks.json。 */
interface LocalTrackEntry {
  /** 音频文件相对路径。 */
  file?: unknown;
  /** 曲目标题。 */
  title?: unknown;
  /** 曲目作者。 */
  artist?: unknown;
}

/** 已通过最小校验的本地曲库条目。 */
interface ValidLocalTrackEntry {
  /** 音频文件相对路径。 */
  file: string;
  /** 曲目标题。 */
  title: string;
  /** 曲目作者，仍允许缺失或非字符串并在转换时处理。 */
  artist?: unknown;
}

/** 本地曲库数据源配置。 */
export interface LocalLibrarySourceOptions {
  /** 本地曲库目录。 */
  libraryRoot: string;
}

/** 判断原始曲库条目是否满足最小可播放结构。 */
const isValidEntry = (entry: LocalTrackEntry): entry is ValidLocalTrackEntry => {
  /** 文件路径是否是非空字符串。 */
  const hasFile = typeof entry.file === 'string' && entry.file.trim().length > 0;
  /** 标题是否是非空字符串。 */
  const hasTitle = typeof entry.title === 'string' && entry.title.trim().length > 0;
  return hasFile && hasTitle;
};

/** 将本地曲库条目转换为播放器曲目。 */
const toTrack = (entry: LocalTrackEntry, libraryRoot: string): Track | null => {
  if (!isValidEntry(entry)) {
    return null;
  }

  /** 音频文件绝对路径，使用 resolve 防止相对路径受当前进程目录影响。 */
  const absoluteFilePath = resolve(libraryRoot, entry.file.trim());
  /** 作者字段，缺失或空白时交给渲染层兜底。 */
  const artist = typeof entry.artist === 'string' && entry.artist.trim().length > 0 ? entry.artist.trim() : undefined;

  return {
    url: pathToFileURL(absoluteFilePath).toString(),
    title: entry.title.trim(),
    artist,
    source: 'local'
  };
};

/** 创建本地曲库数据源，读取失败时返回 null 保持应用可恢复。 */
export const createLocalLibrarySource = (options: LocalLibrarySourceOptions) => {
  /** 本地曲库配置文件路径。 */
  const tracksFilePath = join(options.libraryRoot, TRACKS_FILE_NAME);

  return async (): Promise<Track | null> => {
    try {
      /** 曲库 JSON 原始文本。 */
      const rawContent = await readFile(tracksFilePath, 'utf8');
      /** 解析后的曲库条目列表。 */
      const entries = JSON.parse(rawContent) as LocalTrackEntry[];
      if (!Array.isArray(entries) || entries.length === 0) {
        return null;
      }

      /** 可播放曲目列表，过滤缺字段和无效条目。 */
      const tracks = entries
        .map((entry) => toTrack(entry, options.libraryRoot))
        .filter((track): track is Track => Boolean(track));

      if (tracks.length === 0) {
        return null;
      }

      /** 随机索引，用于本地兜底库的随机播放。 */
      const randomIndex = Math.floor(Math.random() * tracks.length);
      return tracks[randomIndex] ?? null;
    } catch {
      return null;
    }
  };
};
