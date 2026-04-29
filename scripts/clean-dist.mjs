import { rm } from 'node:fs/promises';
import { join } from 'node:path';

/** 需要在构建前清理的输出目录，避免旧 UI 或废弃模块残留。 */
const outputDirectories = [join(process.cwd(), 'dist'), join(process.cwd(), 'dist-cjs')];

for (const directory of outputDirectories) {
  /** 删除当前输出目录，force 保证首次构建时目录不存在也不会失败。 */
  await rm(directory, { recursive: true, force: true });
}
