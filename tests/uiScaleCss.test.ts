import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** 样式文件路径。 */
const stylePath = join(process.cwd(), 'src', 'ui', 'style.css');

describe('高清等比缩放 CSS', () => {
  it('主面板不使用 transform scale 作为整体缩放方案', async () => {
    /** CSS 原始内容。 */
    const css = await readFile(stylePath, 'utf8');
    /** 主面板样式块。 */
    const playerPanelBlock = css.match(/\\.player-panel\\s*\\{[\\s\\S]*?\\}/)?.[0] ?? '';

    expect(playerPanelBlock).not.toContain('transform: scale');
  });

  it('主面板圆角基准值为 21px 并随缩放变量计算', async () => {
    /** CSS 原始内容。 */
    const css = await readFile(stylePath, 'utf8');

    expect(css).toContain('--panel-radius-base: 21px');
    expect(css).toContain('border-radius: calc(var(--panel-radius-base) * var(--s))');
  });
});
