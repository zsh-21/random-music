import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createLocalLibrarySource } from '../src/player/localLibrary.js';

/** 临时测试目录，隔离本地曲库读取场景。 */
const tempRoot = join(process.cwd(), '.tmp-local-library-test');

afterEach(async () => {
  /** 清理测试曲库目录，避免测试间互相污染。 */
  await rm(tempRoot, { recursive: true, force: true });
});

describe('本地兜底曲库', () => {
  it('读取合法 tracks.json 并返回本地文件 URL 曲目', async () => {
    /** 曲库目录，模拟真实 local 目录。 */
    const libraryRoot = join(tempRoot, 'local');
    await mkdir(libraryRoot, { recursive: true });
    await writeFile(join(libraryRoot, 'tracks.json'), JSON.stringify([{ file: 'demo.mp3', title: '示例曲目', artist: '示例作者' }]), 'utf8');

    /** 本地曲库数据源。 */
    const source = createLocalLibrarySource({ libraryRoot });
    /** 读取到的曲目。 */
    const track = await source();

    expect(track?.title).toBe('示例曲目');
    expect(track?.artist).toBe('示例作者');
    expect(track?.source).toBe('local');
    expect(track?.url.startsWith('file:///')).toBe(true);
  });

  it('曲库文件缺失或损坏时返回 null 而不是抛出异常', async () => {
    /** 曲库目录，故意不写入 tracks.json。 */
    const libraryRoot = join(tempRoot, 'missing');
    await mkdir(libraryRoot, { recursive: true });

    /** 本地曲库数据源。 */
    const source = createLocalLibrarySource({ libraryRoot });

    await expect(source()).resolves.toBeNull();
  });
});
