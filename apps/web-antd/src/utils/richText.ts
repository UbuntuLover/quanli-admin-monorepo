/**
 * 富文本相关工具
 */

/**
 * 去除 HTML 标签，转成纯文本
 */
export function stripHtml(html?: string | null): string {
    if (!html) return '';

    return html
        .replace(/<\/(p|div|h1|h2|h3|h4|h5|h6|li|blockquote)>/gi, '\n')
        .replace(/<br\s*\/?>/gi, '\n')
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/&quot;/gi, '"')
        .replace(/&#39;/gi, "'")
        .replace(/\r/g, '')
        .replace(/\n{2,}/g, '\n')
        .trim();
}

/**
 * 判断富文本是否为空
 * 例如：
 * - ""
 * - "<p><br></p>"
 * - "<p> </p>"
 * - "<div>&nbsp;</div>"
 * 都认为是空
 */
export function isRichTextEmpty(html?: string | null): boolean {
    if (!html) return true;

    const text = stripHtml(html)
        .replace(/\s/g, '')
        .trim();

    return text.length === 0;
}

/**
 * 获取富文本纯文本长度
 */
export function getRichTextTextLength(html?: string | null): number {
    return stripHtml(html).length;
}

/**
 * 获取摘要文本
 * @param html 富文本 HTML
 * @param maxLength 最大长度，默认 100
 */
export function getRichTextSummary(html?: string | null, maxLength = 100): string {
    const text = stripHtml(html);
    if (!text) return '';

    if (text.length <= maxLength) {
        return text;
    }

    return `${text.slice(0, maxLength)}...`;
}

/**
 * 规范化富文本 HTML
 * 用于提交前做轻量清理
 */
export function normalizeRichTextHtml(html?: string | null): string {
    if (!html) return '';

    return html
        .replace(/<p><br><\/p>/gi, '')
        .replace(/<p>\s*<\/p>/gi, '')
        .replace(/<div>\s*<\/div>/gi, '')
        .replace(/&nbsp;/gi, ' ')
        .trim();
}
