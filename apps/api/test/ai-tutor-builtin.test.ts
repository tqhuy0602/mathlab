import { describe, expect, it } from 'vitest';
import { buildBuiltinTutorResponse } from '../src/routes/ai-tutor.js';
import { MOCK_PROBLEMS } from './helpers.js';

const problem = MOCK_PROBLEMS[0]!;

function chat(message: string, code = '', lastError?: string) {
  return buildBuiltinTutorResponse(problem, { mode: 'chat', message, code, files: {}, lastError });
}

describe('builtin AI Tutor chat', () => {
  it('explains a colon range in the context of the student’s loop', () => {
    const response = chat('Vì sao dùng 2:2:98?', 'S = 0;\nfor k = 2:2:98\nend');

    expect(response.contentMd).toContain('49 phần tử');
    expect(response.contentMd).toContain('2, 4, …, 98');
    expect(response.contentMd).toContain('```matlab\nfor k = 2:2:98\n```');
    expect(response.contentMd).toContain('biến `k` lần lượt nhận từng giá trị');
    expect(response.contentMd).not.toContain(problem.solution);
    expect(response.suggestedCode).toBeUndefined();
  });

  it('compares element-wise and matrix multiplication', () => {
    const { contentMd } = chat('So sanh .* vs *', 'C = A .* B;\nD = A * B;');

    expect(contentMd).toContain('`.*` — Nhân từng phần tử');
    expect(contentMd).toContain('`*` — Nhân ma trận');
    expect(contentMd).toContain('```matlab\nC = A .* B;\nD = A * B;\n```');
  });

  it('looks up builtin documentation for a definition question', () => {
    const { contentMd } = chat('meshgrid là gì?');

    expect(contentMd).toContain('`meshgrid(x, y)`');
    expect(contentMd).toContain('ma trận tọa độ');
  });

  it('keeps the problem hints and tutor tips for a general question', () => {
    const { contentMd, tips } = chat('Bạn có thể giúp mình không?');

    expect(contentMd).toContain(problem.title);
    expect(contentMd).toContain(problem.hints[0]);
    expect(contentMd).toContain(problem.hints[1]);
    expect(tips).not.toHaveLength(0);
  });

  it('uses static diagnostics and the last runtime error for an unaccented debug question', () => {
    const { contentMd } = chat('Tai sao bi loi?', 'for k = 1:5\n    S = S + k;', 'Thiếu end');

    expect(contentMd).toContain('Lỗi cú pháp');
    expect(contentMd).toContain('```text\nThiếu end\n```');
  });

  it('quotes at most three code lines with the exact identifier', () => {
    const { contentMd } = chat('x(end) nghĩa là gì?', 'xx = 0;\nx = [1, 2];\ny = x(end);\nz = x(1);\nw = x(2);');

    expect(contentMd).toContain('phần tử cuối cùng của `x`');
    expect(contentMd).toContain('```matlab\nx = [1, 2];\ny = x(end);\nz = x(1);\n```');
    expect(contentMd).not.toContain('xx = 0');
  });
});
