import { copyFile, cp, mkdir, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

/** 项目根目录。 */
const projectRoot = process.cwd();

/** 静态 UI 源目录。 */
const uiSource = join(projectRoot, 'src', 'ui');

/** 静态 UI 输出目录。 */
const uiTarget = join(projectRoot, 'dist', 'ui');

/** 本地曲库源目录。 */
const localSource = join(projectRoot, 'local');

/** 本地曲库输出目录。 */
const localTarget = join(projectRoot, 'dist', 'local');

/** CommonJS 预加载脚本编译产物路径。 */
const preloadSource = join(projectRoot, 'dist-cjs', 'preload.js');

/** Electron 实际加载的预加载脚本路径。 */
const preloadTarget = join(projectRoot, 'dist', 'preload.cjs');

/** 复制存在的目录。 */
const copyIfExists = async (source, target) => {
  if (!existsSync(source)) {
    return;
  }

  await cp(source, target, { recursive: true, force: true });
};

await mkdir(join(projectRoot, 'dist'), { recursive: true });
await copyIfExists(uiSource, uiTarget);
await copyIfExists(localSource, localTarget);
await copyFile(preloadSource, preloadTarget);

if (!existsSync(join(localTarget, 'tracks.json'))) {
  await mkdir(localTarget, { recursive: true });
  await writeFile(join(localTarget, 'tracks.json'), '[]\n', 'utf8');
}
