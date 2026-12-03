import { marked } from 'marked';
import katex from 'katex';
import DOMPurify from 'dompurify';

marked.setOptions({
  gfm: true,
  breaks: true,
});

interface MathPlaceholder {
  token: string;
  html: string;
}

function renderLatex(tex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(tex.trim(), {
      displayMode,
      throwOnError: false,
      strict: 'ignore',
    });
  } catch {
    return tex;
  }
}

/**
 * Renders Markdown with KaTeX ($...$ and $$...$$) and sanitizes output via DOMPurify.
 */
export function renderMarkdown(md: string): string {
  if (!md) return '';

  const placeholders: MathPlaceholder[] = [];
  const stash = (html: string): string => {
    const token = `MLABMATHPLACEHOLDER${placeholders.length}END`;
    placeholders.push({ token, html });
    return token;
  };

  // Preserve fenced code blocks & inline code before math replacement
  const codePlaceholders: MathPlaceholder[] = [];
  let text = md.replace(/```[\s\S]*?```|`[^`\n]+`/g, (match) => {
    const token = `MLABCODEPLACEHOLDER${codePlaceholders.length}END`;
    codePlaceholders.push({ token, html: match });
    return token;
  });

  // Display math $$...$$
  text = text.replace(/\$\$([\s\S]+?)\$\$/g, (_m, expr: string) => {
    return stash(renderLatex(expr, true));
  });

  // Inline math $...$
  text = text.replace(/(?<!\$)\$(?!\$)([^$\n]+?)(?<!\\)\$/g, (_m, expr: string) => {
    return stash(renderLatex(expr, false));
  });

  // Restore code blocks before running marked
  for (const item of codePlaceholders) {
    text = text.replace(item.token, item.html);
  }

  const rawHtml = marked.parse(text, { async: false }) as string;

  let withMath = rawHtml;
  for (const item of placeholders) {
    withMath = withMath.replace(item.token, item.html);
  }

  return DOMPurify.sanitize(withMath, {
    USE_PROFILES: { html: true, mathMl: true, svg: true },
    ADD_ATTR: ['style', 'class', 'aria-hidden'],
  });
}
