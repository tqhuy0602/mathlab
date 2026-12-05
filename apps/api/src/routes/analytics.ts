import { and, eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import {
  AnalyticsSummary,
  LEVEL_LABELS,
  TOPICS,
  TOPIC_LABELS,
  type ActivityDayItem,
  type ErrorTagAnalyticsItem,
  type Level,
  type LevelAnalyticsItem,
  type RecommendedProblemItem,
  type Topic,
  type TopicAnalyticsItem,
  type Verdict,
} from '@mlab/schemas';
import type { Database } from '../db/index.js';
import { problemProgress, submissions } from '../db/schema.js';
import { assertPasswordChanged, assertPremium, authenticateRequest } from '../auth/middleware.js';
import { buildMe } from '../auth/me.js';
import type { ProblemStore } from './problems.js';
import { listUserExams } from './exams.js';

export interface AnalyticsRoutesDeps {
  db: Database;
  store: ProblemStore;
}

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

function toVnDayKey(date: Date): string {
  return new Date(date.getTime() + VN_OFFSET_MS).toISOString().slice(0, 10);
}

const ERROR_TAG_INFO: Record<string, { label: string; tip: string }> = {
  syntax: {
    label: 'Lỗi cú pháp MATLAB',
    tip: 'Kiểm tra cặp ngoặc () [], từ khóa kết thúc end cho for/if/while/function và dấu chấm phẩy.',
  },
  runtime: {
    label: 'Lỗi khi chạy (Runtime)',
    tip: 'Kiểm tra tên biến chưa khai báo, kích thước ma trận không khớp hoặc chia cho 0.',
  },
  timeout: {
    label: 'Quá thời gian chạy',
    tip: 'Kiểm tra điều kiện dừng của vòng lặp while hoặc tối ưu bằng vector hóa thay cho vòng lặp lồng nhau.',
  },
  missing_var: {
    label: 'Thiếu biến đầu ra',
    tip: 'Đảm bảo tên biến kết quả khớp chính xác từng chữ hoa/thường theo yêu cầu đề bài.',
  },
  wrong_value: {
    label: 'Sai giá trị tính toán',
    tip: 'In biến trung gian và kiểm tra lại cận vòng lặp, đơn vị góc (radian/độ) hoặc phép toán phần tử.',
  },
  wrong_matrix: {
    label: 'Sai kích thước / phần tử ma trận',
    tip: 'Kiểm tra kích thước hàng × cột bằng size(A) và phân biệt * với .* hoặc ^ với .^.',
  },
  requirement: {
    label: 'Chưa đúng yêu cầu cấu trúc',
    tip: 'Đọc kỹ mục Tiêu chí chấm để dùng đúng vòng lặp, hàm tự viết hoặc tránh hàm bị cấm.',
  },
  figure: {
    label: 'Thiếu thành phần đồ thị',
    tip: 'Kiểm tra đủ số đường vẽ, hold on, xlabel, ylabel, title, legend và grid on.',
  },
  symbolic: {
    label: 'Sai biểu thức Symbolic',
    tip: 'Khai báo đúng biến ký hiệu bằng syms và rút gọn kết quả bằng simplify nếu cần.',
  },
  function_error: {
    label: 'Lỗi hàm tự định nghĩa',
    tip: 'Kiểm tra tên file .m trùng tên hàm, số lượng đối số vào/ra và không ghi đè tham số đầu vào.',
  },
};

function describeErrorTag(tag: string): { label: string; tip: string } {
  if (Object.hasOwn(ERROR_TAG_INFO, tag)) return ERROR_TAG_INFO[tag]!;
  if (tag.includes('syntax')) return ERROR_TAG_INFO.syntax!;
  if (tag.includes('runtime')) return ERROR_TAG_INFO.runtime!;
  if (tag.includes('timeout')) return ERROR_TAG_INFO.timeout!;
  if (tag.includes('var')) return ERROR_TAG_INFO.missing_var!;
  if (tag.includes('matrix') || tag.includes('dim')) return ERROR_TAG_INFO.wrong_matrix!;
  if (tag.includes('plot') || tag.includes('fig') || tag.includes('surf')) {
    return ERROR_TAG_INFO.figure!;
  }
  if (tag.includes('sym')) return ERROR_TAG_INFO.symbolic!;
  if (tag.includes('ast') || tag.includes('req')) return ERROR_TAG_INFO.requirement!;
  return {
    label: tag.replace(/[_-]+/g, ' '),
    tip: 'Xem chi tiết tiêu chí chấm và dùng AI Tutor ở chế độ Phân tích lỗi để khắc phục nhanh.',
  };
}

export async function registerAnalyticsRoutes(
  app: FastifyInstance,
  deps: AnalyticsRoutesDeps,
): Promise<void> {
  const r = app.withTypeProvider<ZodTypeProvider>();
  const { db, store } = deps;

  r.get(
    '/api/analytics',
    {
      schema: {
        response: { 200: AnalyticsSummary },
      },
    },
    async (request, reply) => {
      const { user } = await authenticateRequest(db, request, reply);
      assertPasswordChanged(request);
      assertPremium(request);

      const [progressRows, subRows, examRows] = await Promise.all([
        db.select().from(problemProgress).where(eq(problemProgress.userId, user.id)),
        db
          .select({
            verdict: submissions.verdict,
            errorTags: submissions.errorTags,
            createdAt: submissions.createdAt,
          })
          .from(submissions)
          .where(and(eq(submissions.userId, user.id), eq(submissions.status, 'done'))),
        listUserExams(db, store, user.id),
      ]);
      const me = await buildMe(db, user);

      const progressBySlug = new Map(progressRows.map((p) => [p.problemSlug, p]));
      const totalProblems = store.list.length;

      let solvedProblems = 0;
      let attemptedProblems = 0;
      let scoreSum = 0;
      let scoreCount = 0;
      let firstTryCorrectCount = 0;
      let firstTryMeasured = 0;

      for (const prob of store.list) {
        const prog = progressBySlug.get(prob.slug);
        if (!prog) continue;
        if (prog.solvedAt) solvedProblems++;
        else if (prog.attempts > 0) attemptedProblems++;
        if (prog.bestScore !== null) {
          scoreSum += prog.bestScore;
          scoreCount++;
        }
        if (prog.firstTryCorrect !== null) {
          firstTryMeasured++;
          if (prog.firstTryCorrect) firstTryCorrectCount++;
        }
      }

      const validSubs = subRows.filter((s) => s.verdict !== null && s.verdict !== 'system_error');
      const totalSubmissions = validSubs.length;
      const acceptedSubmissions = validSubs.filter((s) => s.verdict === 'accepted').length;
      const accuracyRate =
        totalSubmissions > 0 ? Math.round((acceptedSubmissions / totalSubmissions) * 100) : null;
      const avgScore = scoreCount > 0 ? Number((scoreSum / scoreCount).toFixed(2)) : null;
      const firstTryRate =
        firstTryMeasured > 0 ? Math.round((firstTryCorrectCount / firstTryMeasured) * 100) : null;

      const submittedExams = examRows.filter((e) => e.status === 'submitted');
      const totalExams = submittedExams.length;
      const scoredExams = submittedExams
        .flatMap((exam) => {
          if (
            exam.totalScore === null ||
            !exam.submittedAt ||
            exam.maxScore <= 0 ||
            exam.results?.some((result) => result.verdict === 'system_error')
          )
            return [];
          return [
            {
              id: exam.id,
              title: exam.title,
              submittedAt: exam.submittedAt.toISOString(),
              totalScore: exam.totalScore,
              maxScore: exam.maxScore,
            },
          ];
        })
        .sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));
      const examTrend = scoredExams.slice(-10);
      const avgExamScore = scoredExams.length
        ? Number(
            (
              scoredExams.reduce((sum, exam) => sum + (exam.totalScore / exam.maxScore) * 10, 0) /
              scoredExams.length
            ).toFixed(2),
          )
        : null;

      // By Topic
      const byTopic: TopicAnalyticsItem[] = TOPICS.map((topic: Topic) => {
        const probs = store.list.filter((p) => p.topic === topic);
        let solved = 0;
        let attempted = 0;
        let tScoreSum = 0;
        let tScoreCount = 0;
        let tFirstOk = 0;
        let tFirstTotal = 0;

        for (const p of probs) {
          const prog = progressBySlug.get(p.slug);
          if (!prog) continue;
          if (prog.solvedAt) solved++;
          else if (prog.attempts > 0) attempted++;
          if (prog.bestScore !== null) {
            tScoreSum += prog.bestScore;
            tScoreCount++;
          }
          if (prog.firstTryCorrect !== null) {
            tFirstTotal++;
            if (prog.firstTryCorrect) tFirstOk++;
          }
        }

        const total = probs.length;
        const completionRate = total > 0 ? Math.round((solved / total) * 100) : 0;
        const tAvgScore = tScoreCount > 0 ? Number((tScoreSum / tScoreCount).toFixed(2)) : null;
        const tFirstRate = tFirstTotal > 0 ? Math.round((tFirstOk / tFirstTotal) * 100) : null;

        // Composite mastery score (0-100): blends completion, avg score, and first-try rate
        let masteryScore = 0;
        if (solved > 0 || attempted > 0) {
          const scorePct = tAvgScore !== null ? (tAvgScore / 10) * 100 : 0;
          const firstPct = tFirstRate ?? scorePct;
          // Encourage both breadth (completion) and quality (score + first try)
          const breadthScore = Math.min(100, completionRate * 2.5);
          masteryScore = Math.round(0.45 * scorePct + 0.35 * breadthScore + 0.2 * firstPct);
        }

        let status: TopicAnalyticsItem['status'] = 'unstarted';
        if (solved === 0 && attempted === 0) status = 'unstarted';
        else if (masteryScore >= 75 && solved >= 2) status = 'strong';
        else if (masteryScore >= 45) status = 'developing';
        else status = 'weak';

        return {
          topic,
          label: TOPIC_LABELS[topic],
          totalProblems: total,
          solvedProblems: solved,
          attemptedProblems: attempted,
          completionRate,
          avgScore: tAvgScore,
          firstTryRate: tFirstRate,
          masteryScore,
          status,
        };
      });

      // By Level
      const byLevel: LevelAnalyticsItem[] = ([1, 2, 3] as Level[]).map((lvl) => {
        const probs = store.list.filter((p) => p.level === lvl);
        let solved = 0;
        let lScoreSum = 0;
        let lScoreCount = 0;
        for (const p of probs) {
          const prog = progressBySlug.get(p.slug);
          if (!prog) continue;
          if (prog.solvedAt) solved++;
          if (prog.bestScore !== null) {
            lScoreSum += prog.bestScore;
            lScoreCount++;
          }
        }
        return {
          level: lvl,
          label: LEVEL_LABELS[lvl],
          solved,
          total: probs.length,
          avgScore: lScoreCount > 0 ? Number((lScoreSum / lScoreCount).toFixed(2)) : null,
        };
      });

      const startedTopics = byTopic.filter((t) => t.status !== 'unstarted');
      const strengths = [...startedTopics]
        .filter((t) => t.status === 'strong')
        .sort((a, b) => b.masteryScore - a.masteryScore)
        .slice(0, 3);

      const weaknesses = [...byTopic]
        .filter((t) => t.totalProblems > 0 && t.status !== 'strong' && t.masteryScore < 60)
        .sort(
          (a, b) =>
            Number(a.status === 'unstarted') - Number(b.status === 'unstarted') ||
            a.masteryScore - b.masteryScore,
        )
        .slice(0, 3);

      // Count each error group once per submission or graded exam question.
      const tagCounts = new Map<string, number>();
      const recordErrors = (verdict: Verdict | null, tags: string[]) => {
        if (!verdict || verdict === 'accepted' || verdict === 'system_error') return;
        const fallback: Partial<Record<Verdict, string>> = {
          syntax_error: 'syntax',
          runtime_error: 'runtime',
          timeout: 'timeout',
          requirement: 'requirement',
        };
        for (const tag of new Set(tags.length ? tags : [fallback[verdict] ?? 'wrong_value'])) {
          tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
        }
      };
      for (const submission of validSubs)
        recordErrors(submission.verdict, submission.errorTags ?? []);

      const latestByQuestion = new Map<
        string,
        { title: string; rawScore: number; verdict: Verdict }
      >();
      const newestFirst = [...submittedExams].sort(
        (a, b) => (b.submittedAt ?? b.endsAt).getTime() - (a.submittedAt ?? a.endsAt).getTime(),
      );
      for (const exam of newestFirst) {
        for (const result of exam.results ?? []) {
          recordErrors(result.verdict, [
            ...(result.errorTags ?? []),
            ...result.checks.flatMap((check) => check.errorTags),
          ]);
          if (!latestByQuestion.has(result.slug) && result.verdict !== 'system_error') {
            latestByQuestion.set(result.slug, {
              title: exam.title,
              rawScore: result.rawScore,
              verdict: result.verdict,
            });
          }
        }
      }

      const topErrors: ErrorTagAnalyticsItem[] = Array.from(tagCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([tag, count]) => {
          const info = describeErrorTag(tag);
          return {
            tag,
            label: info.label,
            count,
            tip: info.tip,
          };
        });

      // 14-day activity
      const dayMap = new Map<string, { submissions: number; accepted: number }>();
      const now = new Date();
      const dayKeys: string[] = [];
      for (let i = 13; i >= 0; i--) {
        const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
        const key = toVnDayKey(d);
        dayKeys.push(key);
        dayMap.set(key, { submissions: 0, accepted: 0 });
      }
      for (const s of validSubs) {
        const key = toVnDayKey(s.createdAt);
        const bucket = dayMap.get(key);
        if (bucket) {
          bucket.submissions++;
          if (s.verdict === 'accepted') bucket.accepted++;
        }
      }
      const activity14d: ActivityDayItem[] = dayKeys.map((date) => {
        const b = dayMap.get(date)!;
        return { date, submissions: b.submissions, accepted: b.accepted };
      });

      // Exam readiness score (0-100)
      const topicCoverage =
        byTopic.reduce((acc, t) => acc + Math.min(1, t.solvedProblems / 3), 0) / TOPICS.length;
      const qualityComponent = avgScore !== null ? avgScore / 10 : 0;
      const examComponent = (avgExamScore ?? 0) / 10;
      const readinessScore = Math.min(
        100,
        Math.round(topicCoverage * 50 + qualityComponent * 25 + examComponent * 25),
      );

      // Personalized recommendations
      const recommendations: RecommendedProblemItem[] = [];
      const pickedSlugs = new Set<string>();

      // Prioritize questions missed in the latest graded attempt, then unfinished practice.
      const review = [...latestByQuestion.entries()]
        .filter(
          ([slug, result]) =>
            result.verdict !== 'accepted' &&
            result.rawScore < 8 &&
            !progressBySlug.get(slug)?.solvedAt,
        )
        .sort((a, b) => a[1].rawScore - b[1].rawScore);
      for (const [slug, result] of review) {
        if (recommendations.length >= 2) break;
        const problem = store.bySlug.get(slug);
        if (!problem) continue;
        pickedSlugs.add(slug);
        recommendations.push({
          slug,
          number: problem.number,
          title: problem.title,
          topic: problem.topic,
          level: problem.level,
          reason: `Bạn đạt ${result.rawScore}/10 ở câu này trong ${result.title}. Hãy luyện lại cách giải.`,
          priority: 'high',
        });
      }

      let unfinished = 0;
      for (const p of store.list) {
        if (unfinished >= 2) break;
        if (pickedSlugs.has(p.slug)) continue;
        const prog = progressBySlug.get(p.slug);
        if (prog && !prog.solvedAt && prog.attempts > 0) {
          unfinished++;
          pickedSlugs.add(p.slug);
          recommendations.push({
            slug: p.slug,
            number: p.number,
            title: p.title,
            topic: p.topic,
            level: p.level,
            reason: `Bạn đã thử ${prog.attempts} lần (điểm cao nhất ${prog.bestScore ?? 0}/10) — hoàn thành nốt để nắm chắc dạng này.`,
            priority: 'high',
          });
        }
      }

      // 2. Weakest / unstarted topics (start at easy/medium)
      for (const weakTopic of weaknesses) {
        if (recommendations.length >= 6) break;
        const candidates = store.list
          .filter((p) => p.topic === weakTopic.topic && !pickedSlugs.has(p.slug))
          .filter((p) => !progressBySlug.get(p.slug)?.solvedAt)
          .sort((a, b) => a.level - b.level || a.number - b.number);

        const target = candidates[0];
        if (target) {
          pickedSlugs.add(target.slug);
          recommendations.push({
            slug: target.slug,
            number: target.number,
            title: target.title,
            topic: target.topic,
            level: target.level,
            reason:
              weakTopic.status === 'unstarted'
                ? `Bạn chưa luyện chương ${weakTopic.label} — bài khởi động phù hợp để mở khóa chương này.`
                : `Củng cố điểm yếu ở chương ${weakTopic.label} (mức thành thạo ${weakTopic.masteryScore}%).`,
            priority: 'high',
          });
        }
      }

      // 3. Developing topics -> medium problem
      for (const dev of byTopic.filter((t) => t.status === 'developing')) {
        if (recommendations.length >= 7) break;
        const target = store.list
          .filter((p) => p.topic === dev.topic && !pickedSlugs.has(p.slug))
          .filter((p) => !progressBySlug.get(p.slug)?.solvedAt)
          .sort((a, b) => Math.abs(a.level - 2) - Math.abs(b.level - 2) || a.number - b.number)[0];
        if (target) {
          pickedSlugs.add(target.slug);
          recommendations.push({
            slug: target.slug,
            number: target.number,
            title: target.title,
            topic: target.topic,
            level: target.level,
            reason: `Nâng mức thành thạo chương ${dev.label} từ ${dev.masteryScore}% lên nhóm mạnh.`,
            priority: 'medium',
          });
        }
      }

      // 4. Stretch challenge from a strong topic (or hardest unsolved)
      const stretchPool =
        strengths.length > 0
          ? store.list.filter((p) => p.topic === strengths[0]!.topic)
          : store.list;
      const stretch = stretchPool
        .filter((p) => !pickedSlugs.has(p.slug) && !progressBySlug.get(p.slug)?.solvedAt)
        .sort((a, b) => b.level - a.level || a.number - b.number)[0];
      if (
        stretch &&
        recommendations.length < 8 &&
        (strengths.length > 0 || firstTryMeasured > 0 || totalExams > 0)
      ) {
        pickedSlugs.add(stretch.slug);
        recommendations.push({
          slug: stretch.slug,
          number: stretch.number,
          title: stretch.title,
          topic: stretch.topic,
          level: stretch.level,
          reason:
            strengths.length > 0
              ? `Thử thách nâng cao cho chương thế mạnh ${TOPIC_LABELS[stretch.topic]}.`
              : 'Bài nâng cao giúp tăng tốc độ tư duy cho đề thi cuối kỳ.',
          priority: 'stretch',
        });
      }

      return {
        overview: {
          totalProblems,
          solvedProblems,
          attemptedProblems,
          totalSubmissions,
          acceptedSubmissions,
          accuracyRate,
          avgScore,
          firstTryRate,
          totalExams,
          avgExamScore,
          readinessScore,
          streak: me.streak,
          xp: me.xp,
          level: me.level,
        },
        byTopic,
        byLevel,
        strengths,
        weaknesses,
        topErrors,
        activity14d,
        examTrend,
        recommendations,
      };
    },
  );
}
