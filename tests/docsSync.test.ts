import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** 使用 UTF-8 读取文档内容，确保中文需求同步检查稳定。 */
const readDocument = (path: string): string => readFileSync(path, 'utf8');

describe('需求文档同步', () => {
  it('架构与 UI 文档包含失焦隐藏、固定锁定和托盘行为', () => {
    /** 整体逻辑与交互设计书内容。 */
    const logicDocument = readDocument('docs/整体逻辑与交互设计书.md');
    /** UI 详细规格书内容。 */
    const uiDocument = readDocument('docs/UI 详细规格书（SONIGGLASS 界面设计）.md');
    /** 合并后的文档内容，便于检查共同需求是否完整覆盖。 */
    const combinedDocument = `${logicDocument}\n${uiDocument}`;

    expect(combinedDocument).toContain('点击外部区域');
    expect(combinedDocument).toContain('固定锁定');
    expect(combinedDocument).toContain('系统托盘');
    expect(combinedDocument).toContain('450x129');
  });

  it('需求变更跟踪文档只能进入待用户确认状态', () => {
    /** 单独维护的需求变更执行跟踪文档。 */
    const trackingDocument = readDocument('docs/SONICGLASS-需求变更执行跟踪.md');

    expect(trackingDocument).toContain('待用户确认');
    expect(trackingDocument).not.toContain('| 已完成 |');
    expect(trackingDocument).toContain('必须收到用户明确确认后才能标记为已完成');
  });

  it('文档同步记录进度、音量、键盘和标签扩展需求', () => {
    /** 整体逻辑与交互设计书内容。 */
    const logicDocument = readDocument('docs/整体逻辑与交互设计书.md');
    /** UI 详细规格书内容。 */
    const uiDocument = readDocument('docs/UI 详细规格书（SONIGGLASS 界面设计）.md');
    /** 需求变更执行跟踪文档。 */
    const trackingDocument = readDocument('docs/SONICGLASS-需求变更执行跟踪.md');
    /** 合并后的文档内容。 */
    const combinedDocument = `${logicDocument}\n${uiDocument}\n${trackingDocument}`;

    expect(combinedDocument).toContain('可拖拽进度');
    expect(combinedDocument).toContain('时间描述');
    expect(combinedDocument).toContain('纵向音量柱');
    expect(combinedDocument).toContain('音量柱样式修正');
    expect(combinedDocument).toContain('无音乐时间显示 00:00');
    expect(combinedDocument).toContain('标签移动到标题上方');
    expect(combinedDocument).toContain('音量滑杆不再旋转外溢');
    expect(combinedDocument).toContain('Ctrl+ArrowLeft');
    expect(combinedDocument).toContain('自定义标签');
  });
});
