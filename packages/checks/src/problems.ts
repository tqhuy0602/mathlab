import { readFile, readdir } from 'node:fs/promises';
import * as nodeModule from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import matter from 'gray-matter';
import { CheckKind, Level, Topic } from '@mlab/schemas';
import type { CheckSpec, ProblemDef } from './index';

type Metadata = Pick<ProblemDef, 'title' | 'topic' | 'level' | 'number' | 'source' | 'tags' | 'premium' | 'starter' | 'functionFiles'>;

function metadata(raw: Record<string, unknown>, slug: string): Metadata {
  const { title, number, source, tags = [], premium = false, starter = '', functionFiles = {} } = raw;
  if (raw.slug !== slug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || typeof title !== 'string' || !title.trim() ||
      typeof number !== 'number' || !Number.isSafeInteger(number) || number < 1 || typeof source !== 'string' ||
      !Array.isArray(tags) || !tags.every(tag => typeof tag === 'string') || typeof premium !== 'boolean' || typeof starter !== 'string' ||
      !functionFiles || typeof functionFiles !== 'object' || Array.isArray(functionFiles) ||
      !Object.entries(functionFiles).every(([name, text]) => /^[A-Za-z_]\w*\.m$/.test(name) && typeof text === 'string')) {
    throw new Error(`Frontmatter của bài ${slug} chưa hợp lệ.`);
  }
  return { title, number, source, tags, premium, starter, functionFiles: functionFiles as Record<string, string>,
    topic: Topic.parse(raw.topic), level: Level.parse(raw.level) };
}

type Markdown = { sections: Map<string, string>; examples: string[] };

function readMarkdown(markdown: string): Markdown {
  const sections = new Map<string, string>();
  const examples: string[] = [];
  let name = '', content: string[] = [];
  let fence: { marker: string; size: number; capture: boolean; lines: string[] } | undefined;
  const finish = () => { if (name) sections.set(name, content.join('\n').trim()); };
  for (const line of markdown.split(/\r?\n/)) {
    if (fence) {
      const close = line.match(/^ {0,3}(`{3,}|~{3,})\s*$/);
      if (close && close[1]!.startsWith(fence.marker) && close[1]!.length >= fence.size) {
        if (fence.capture) examples.push(fence.lines.join('\n'));
        fence = undefined;
      } else if (fence.capture) fence.lines.push(line);
      content.push(line);
      continue;
    }
    const open = line.match(/^ {0,3}(`{3,}|~{3,})\s*([^\s`~]*)/);
    const heading = line.match(/^ {0,3}##[ \t]+(.+?)\s*#*\s*$/);
    if (open) {
      const marks = open[1]!;
      fence = { marker: marks[0]!, size: marks.length, capture: name === 'Lời giải' && open[2]?.toLowerCase() === 'matlab', lines: [] };
      content.push(line);
    } else if (heading) {
      finish();
      name = heading[1]!.trim();
      content = [];
    } else content.push(line);
  }
  finish();
  return { sections, examples };
}

function isCheck(value: unknown): value is CheckSpec {
  if (!value || typeof value !== 'object') return false;
  const spec = value as Partial<CheckSpec>;
  return CheckKind.safeParse(spec.kind).success && typeof spec.id === 'string' && !!spec.id &&
    typeof spec.weight === 'number' && Number.isFinite(spec.weight) && spec.weight >= 0;
}

async function readProblem(dir: string, file: string): Promise<ProblemDef> {
  const slug = file.slice(0, -3);
  const { data, content } = matter(await readFile(resolve(dir, file), 'utf8'));
  const info = metadata(data, slug);
  const { sections, examples } = readMarkdown(content);
  const section = (name: string) => sections.get(name) ?? '';
  let solution: string | undefined;
  const solutionFiles: Record<string, string> = {};
  for (const example of examples) {
    const marker = example.match(/^\s*%[ \t]*file:[ \t]*([A-Za-z_]\w*\.m)[ \t]*(?:\n|$)/i);
    if (!marker) { solution ??= example.trim(); continue; }
    const name = marker[1]!;
    if (Object.hasOwn(solutionFiles, name)) throw new Error(`File lời giải ${name} xuất hiện nhiều lần trong bài ${slug}.`);
    solutionFiles[name] = example.slice(marker[0].length).trim();
  }
  if (solution === undefined && !Object.keys(solutionFiles).length) throw new Error(`Thiếu mã MATLAB trong mục Lời giải của bài ${slug}.`);
  const moduleUrl = pathToFileURL(resolve(dir, `${slug}.check.ts`)).href;
  const { default: checks }: { default: unknown } = await import(/* @vite-ignore */ moduleUrl);
  if (!Array.isArray(checks) || !checks.every(isCheck) || !checks.some(spec => spec.weight > 0)) {
    throw new Error(`Tiêu chí chấm của bài ${slug} chưa hợp lệ.`);
  }
  return { slug, ...info, statementMd: section('Đề bài'), expectedMd: section('Kết quả mong đợi'),
    hints: [section('Gợi ý 1'), section('Gợi ý 2'), section('Gợi ý 3')],
    solution: solution ?? '', solutionFiles, solutionMd: section('Lời giải'), checks };
}

export async function readProblems(dir: string): Promise<ProblemDef[]> {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = entries.filter(entry => entry.isFile() && entry.name.endsWith('.md')).map(entry => entry.name);
  const checkUrls = new Set(files.map(file => pathToFileURL(resolve(dir, file.replace(/\.md$/, '.check.ts'))).href));
  const entryUrl = new URL('./index.ts', import.meta.url).href;
  // Các file nội dung nằm ngoài package workspace và không có liên kết pnpm riêng.
  const hook = nodeModule.registerHooks?.({
    resolve(specifier, context, next) {
      return next(specifier === '@mlab/checks' && context.parentURL && checkUrls.has(context.parentURL)
        ? entryUrl : specifier, context);
    },
  });
  try {
    const results = await Promise.allSettled(files.map(file => readProblem(dir, file)));
    const problems = results.map(result => {
      if (result.status === 'rejected') throw result.reason;
      return result.value;
    });
    return problems.sort((a, b) => a.number - b.number || a.slug.localeCompare(b.slug));
  } finally {
    hook?.deregister();
  }
}
