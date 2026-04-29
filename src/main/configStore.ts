import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { runtimeConfig } from '../shared/config.js';
import type { SearchTag } from '../shared/types.js';

/** 持久化配置结构。 */
export interface PersistedConfig {
  /** 用户自定义快捷键。 */
  shortcut?: string;
  /** Jamendo API 客户端 ID，首版仅预留。 */
  jamendoClientId?: string;
  /** FMA API Key，首版仅预留。 */
  fmaApiKey?: string;
  /** 用户自定义搜索标签。 */
  customSearchTags?: SearchTag[];
}

/** 配置存储对象。 */
export interface ConfigStore {
  /** 读取完整持久化配置。 */
  read: () => Promise<PersistedConfig>;
  /** 保存完整持久化配置。 */
  write: (config: PersistedConfig) => Promise<void>;
  /** 读取当前有效快捷键。 */
  getShortcut: () => Promise<string>;
  /** 读取用户自定义搜索标签。 */
  getCustomSearchTags: () => Promise<SearchTag[]>;
  /** 保存用户自定义搜索标签。 */
  setCustomSearchTags: (tags: SearchTag[]) => Promise<void>;
}

/** 创建轻量 JSON 配置存储，避免首版依赖额外运行时库。 */
export const createConfigStore = (configFilePath: string): ConfigStore => {
  /** 读取持久化配置，文件缺失或损坏时返回空配置。 */
  const read = async (): Promise<PersistedConfig> => {
    try {
      /** 配置文件原始文本。 */
      const rawContent = await readFile(configFilePath, 'utf8');
      /** 解析后的配置对象。 */
      const parsed = JSON.parse(rawContent) as PersistedConfig;
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  };

  /** 写入持久化配置，并确保父目录存在。 */
  const write = async (config: PersistedConfig): Promise<void> => {
    await mkdir(dirname(configFilePath), { recursive: true });
    await writeFile(configFilePath, `${JSON.stringify(config, null, 2)}\n`, 'utf8');
  };

  return {
    /** 暴露读取能力。 */
    read,

    /** 暴露写入能力。 */
    write,

    /** 优先返回用户配置，缺失时使用默认快捷键。 */
    getShortcut: async (): Promise<string> => {
      /** 当前持久化配置。 */
      const config = await read();
      return config.shortcut?.trim() || runtimeConfig.shortcut.defaultAccelerator;
    },

    /** 返回持久化自定义搜索标签，损坏或缺失时返回空数组。 */
    getCustomSearchTags: async (): Promise<SearchTag[]> => {
      /** 当前持久化配置。 */
      const config = await read();
      return Array.isArray(config.customSearchTags) ? config.customSearchTags : [];
    },

    /** 写入自定义搜索标签，同时保留已有配置项。 */
    setCustomSearchTags: async (tags: SearchTag[]): Promise<void> => {
      /** 当前持久化配置。 */
      const config = await read();
      await write({ ...config, customSearchTags: tags });
    }
  };
};
