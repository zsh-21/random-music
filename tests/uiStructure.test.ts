import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** UI 静态文件目录。 */
const uiRoot = join(process.cwd(), 'src', 'ui');

describe('SONIGGLASS UI 静态结构', () => {
  it('HTML 包含横向播放器所需的封面、信息、模式、进度与控制区', async () => {
    /** HTML 原始内容。 */
    const html = await readFile(join(uiRoot, 'index.html'), 'utf8');

    expect(html).toContain('coverArt');
    expect(html).toContain('statusDot');
    expect(html).toContain('trackTitle');
    expect(html).toContain('trackArtist');
    expect(html).toContain('tagList');
    expect(html).toContain('tagInput');
    expect(html).toContain('progressFill');
    expect(html).toContain('progressTimeLabel');
    expect(html).toContain('previousTrackButton');
    expect(html).toContain('playToggleButton');
    expect(html).toContain('nextTrackButton');
    expect(html).toContain('muteButton');
    expect(html).toContain('addTagButton');
    expect(html).toContain('volumeSlider');
  });

  it('旧竖向频谱布局不再出现，品牌按参考图显示 SONICGLASS', async () => {
    /** HTML 原始内容。 */
    const html = await readFile(join(uiRoot, 'index.html'), 'utf8');

    expect(html).not.toContain('spectrumCanvas');
    expect(html).not.toContain('authorLabel');
    expect(html).toContain('SONICGLASS');
  });

  it('搜索标签位于标题上方，新增标签按钮属于标签区域', async () => {
    /** HTML 原始内容。 */
    const html = await readFile(join(uiRoot, 'index.html'), 'utf8');
    /** 标签行出现位置。 */
    const tagRowIndex = html.indexOf('class="tag-row"');
    /** 曲名出现位置。 */
    const titleIndex = html.indexOf('id="trackTitle"');
    /** 标签行片段，避免只检查全局按钮存在。 */
    const tagRowBlock = html.match(/<div class="tag-row"[\s\S]*?<\/div>\s*<\/div>/)?.[0] ?? '';

    expect(tagRowIndex).toBeGreaterThan(-1);
    expect(titleIndex).toBeGreaterThan(-1);
    expect(tagRowIndex).toBeLessThan(titleIndex);
    expect(tagRowBlock).toContain('addTagButton');
  });
});
