import { describe, expect, it } from 'vitest';
import {
  buildArchiveDownloadUrl,
  createArchiveCrawlerSource,
  pickPlayableMp3File
} from '../src/player/archiveCrawler.js';

/** 创建返回固定响应的 fetch，用于验证在线音源解析而不依赖真实网络。 */
const createJsonFetch = (responses: unknown[]) => {
  /** 当前响应下标。 */
  let index = 0;

  return async (): Promise<Response> => {
    /** 当前应该返回的 JSON 数据。 */
    const response = responses[index++];
    return new Response(JSON.stringify(response), {
      status: 200,
      headers: { 'content-type': 'application/json' }
    });
  };
};

describe('Internet Archive 在线音源', () => {
  it('从 metadata 文件列表中优先选择 MP3 文件', () => {
    /** metadata 返回的文件列表。 */
    const files = [
      { name: '封面.jpg', format: 'JPEG' },
      { name: '歌曲.ogg', format: 'Ogg Vorbis' },
      { name: '音乐 文件.mp3', format: 'VBR MP3' }
    ];

    expect(pickPlayableMp3File(files)?.name).toBe('音乐 文件.mp3');
  });

  it('下载地址会正确编码 identifier 与文件名', () => {
    /** 生成后的公开下载地址。 */
    const url = buildArchiveDownloadUrl('demo item', '音乐 文件.mp3');

    expect(url).toBe('https://archive.org/download/demo%20item/%E9%9F%B3%E4%B9%90%20%E6%96%87%E4%BB%B6.mp3');
  });

  it('搜索条目、读取 metadata 并返回可播放 Track', async () => {
    /** 在线音源数据源。 */
    const source = createArchiveCrawlerSource({
      fetchImpl: createJsonFetch([
        { response: { docs: [{ identifier: 'demo-item', title: '搜索标题', creator: '搜索作者' }] } },
        {
          metadata: { title: '元数据标题', creator: '元数据作者' },
          files: [
            { name: '__ia_thumb.jpg', format: 'Item Tile' },
            { name: 'track.mp3', format: 'VBR MP3', length: '123' }
          ]
        }
      ]),
      random: () => 0,
      searchTag: { id: 'focus', label: 'FOCUS', query: 'collection:opensource_audio AND subject:instrumental', builtin: true }
    });

    /** 解析出的曲目。 */
    const track = await source();

    expect(track?.url).toBe('https://archive.org/download/demo-item/track.mp3');
    expect(track?.title).toBe('元数据标题');
    expect(track?.artist).toBe('元数据作者');
    expect(track?.source).toBe('archive');
    expect(track?.artworkUrl).toBe('https://archive.org/download/demo-item/__ia_thumb.jpg');
    expect(track?.duration).toBe(123);
  });

  it('网络失败时返回 null 而不是抛出异常', async () => {
    /** 永远失败的在线音源数据源。 */
    const source = createArchiveCrawlerSource({
      fetchImpl: async () => {
        throw new Error('网络失败');
      },
      searchTag: { id: 'ambient', label: 'AMBIENT', query: 'collection:opensource_audio AND subject:ambient', builtin: true }
    });

    await expect(source()).resolves.toBeNull();
  });

  it('第一个候选没有 MP3 时会继续尝试后续候选', async () => {
    /** 在线音源数据源。 */
    const source = createArchiveCrawlerSource({
      fetchImpl: createJsonFetch([
        {
          response: {
            docs: [
              { identifier: 'bad-item', title: '无效条目' },
              { identifier: 'good-item', title: '有效条目' }
            ]
          }
        },
        { metadata: { title: '无效条目' }, files: [{ name: 'cover.jpg', format: 'JPEG' }] },
        { metadata: { title: '有效条目' }, files: [{ name: 'good.mp3', format: 'VBR MP3' }] }
      ]),
      random: () => 0,
      searchTag: { id: 'deep', label: 'DEEP', query: 'collection:opensource_audio AND subject:electronic', builtin: true }
    });

    /** 跳过坏候选后返回的曲目。 */
    const track = await source();

    expect(track?.identifier).toBe('good-item');
    expect(track?.url).toBe('https://archive.org/download/good-item/good.mp3');
  });
});
