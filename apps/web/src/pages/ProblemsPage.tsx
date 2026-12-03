import { useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import * as Tooltip from '@radix-ui/react-tooltip';
import {
  ArrowUpDown,
  FilterX,
  Search,
  Shuffle,
} from 'lucide-react';
import {
  LEVEL_LABELS,
  TOPICS,
  TOPIC_LABELS,
  type Level,
  type ProblemStatus,
  type Topic,
} from '@mlab/schemas';
import { api } from '../lib/api';
import { AppShell } from '../components/AppShell';
import { Button } from '../components/Button';
import { DifficultyBadge, StatusIcon } from '../components/ProblemBadges';
import { EmptyState, Skeleton } from '../components/Feedback';
import { toast } from '../components/ToastProvider';

type SortKey = 'number' | 'title' | 'acceptance' | 'level';

function ProgressRing({ solved, total }: { solved: number; total: number }) {
  const size = 76;
  const stroke = 7;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = total > 0 ? solved / total : 0;
  const offset = c * (1 - pct);

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="var(--surface-3)"
        strokeWidth={stroke}
      />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="var(--ok)"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={offset}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text
        x="50%"
        y="50%"
        dominantBaseline="central"
        textAnchor="middle"
        fill="var(--text-1)"
        fontSize="14"
        fontWeight="700"
        fontFamily="var(--font-mono)"
      >
        {total > 0 ? Math.round(pct * 100) : 0}%
      </text>
    </svg>
  );
}

export function ProblemsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const selectedTopics = useMemo(() => {
    const raw = searchParams.get('topic') ?? '';
    return raw
      .split(',')
      .map((s) => s.trim())
      .filter((s): s is Topic => (TOPICS as readonly string[]).includes(s));
  }, [searchParams]);

  const levelParam = searchParams.get('level');
  const level: Level | undefined =
    levelParam === '1' ? 1 : levelParam === '2' ? 2 : levelParam === '3' ? 3 : undefined;

  const statusParam = searchParams.get('status');
  const status: ProblemStatus | undefined =
    statusParam === 'todo' || statusParam === 'attempted' || statusParam === 'solved'
      ? statusParam
      : undefined;

  const source = searchParams.get('source') ?? '';
  const q = searchParams.get('q') ?? '';
  const sortParam = searchParams.get('sort');
  const sort: SortKey =
    sortParam === 'title' || sortParam === 'acceptance' || sortParam === 'level'
      ? sortParam
      : 'number';

  const { data, isLoading, isError } = useQuery({
    queryKey: ['problems', { topic: selectedTopics.join(','), level, status, source, q, sort }],
    queryFn: () =>
      api.listProblems({
        topic: selectedTopics.length > 0 ? selectedTopics.join(',') : undefined,
        level,
        status,
        source: source || undefined,
        q: q || undefined,
        sort,
      }),
  });

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (value && value.trim().length > 0) {
      next.set(key, value);
    } else {
      next.delete(key);
    }
    setSearchParams(next, { replace: true });
  };

  const toggleTopic = (t: Topic) => {
    const exists = selectedTopics.includes(t);
    const nextList = exists
      ? selectedTopics.filter((item) => item !== t)
      : [...selectedTopics, t];
    updateParam('topic', nextList.length > 0 ? nextList.join(',') : null);
  };

  const clearFilters = () => {
    setSearchParams({}, { replace: true });
  };

  const hasFilters =
    selectedTopics.length > 0 ||
    level !== undefined ||
    status !== undefined ||
    source.length > 0 ||
    q.length > 0;

  const handleRandom = () => {
    const items = data?.items ?? [];
    if (items.length === 0) {
      toast({ title: 'Không có bài nào trong bộ lọc hiện tại', variant: 'warn' });
      return;
    }
    const unsolved = items.filter((p) => p.status !== 'solved');
    const pool = unsolved.length > 0 ? unsolved : items;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    if (picked) {
      navigate(`/problems/${picked.slug}`);
    }
  };

  const progress = data?.progress;

  return (
    <AppShell>
      <div className="page-header">
        <div>
          <h1 className="page-title">Ngân hàng bài tập</h1>
          <p style={{ margin: '4px 0 0 0', fontSize: 13, color: 'var(--text-2)' }}>
            Luyện tập MATLAB theo chủ đề, độ khó và nguồn đề thi.
          </p>
        </div>
      </div>

      <div className="problems-layout">
        {/* Main Column */}
        <div>
          {/* Topic chips */}
          <div className="topic-chips" role="group" aria-label="Lọc theo chủ đề">
            <button
              type="button"
              className={`chip ${selectedTopics.length === 0 ? 'chip-active' : ''}`}
              onClick={() => updateParam('topic', null)}
            >
              Tất cả
              {progress && <span className="chip-count">{progress.total}</span>}
            </button>
            {TOPICS.map((t) => {
              const active = selectedTopics.includes(t);
              return (
                <button
                  key={t}
                  type="button"
                  className={`chip ${active ? 'chip-active' : ''}`}
                  onClick={() => toggleTopic(t)}
                  aria-pressed={active}
                >
                  {TOPIC_LABELS[t]}
                </button>
              );
            })}
          </div>

          {/* Search & dropdown filters */}
          <div className="filter-bar">
            <div className="input-wrap filter-search">
              <span className="input-leading">
                <Search size={15} strokeWidth={1.75} />
              </span>
              <input
                type="search"
                className="input input-with-leading"
                placeholder="Tìm theo tên bài, số bài, thẻ..."
                value={q}
                onChange={(e) => updateParam('q', e.target.value)}
                aria-label="Tìm bài tập"
              />
            </div>

            <select
              className="select filter-select"
              value={level ? String(level) : ''}
              onChange={(e) => updateParam('level', e.target.value || null)}
              aria-label="Lọc theo độ khó"
            >
              <option value="">Độ khó: Tất cả</option>
              <option value="1">{LEVEL_LABELS[1]}</option>
              <option value="2">{LEVEL_LABELS[2]}</option>
              <option value="3">{LEVEL_LABELS[3]}</option>
            </select>

            <select
              className="select filter-select"
              value={status ?? ''}
              onChange={(e) => updateParam('status', e.target.value || null)}
              aria-label="Lọc theo trạng thái"
            >
              <option value="">Trạng thái: Tất cả</option>
              <option value="todo">Chưa làm</option>
              <option value="attempted">Đang làm</option>
              <option value="solved">Đã giải</option>
            </select>

            <input
              type="text"
              className="input filter-select"
              placeholder="Nguồn đề..."
              value={source}
              onChange={(e) => updateParam('source', e.target.value)}
              aria-label="Lọc theo nguồn đề"
            />

            <Button
              variant="secondary"
              icon={<Shuffle size={15} strokeWidth={1.75} />}
              onClick={handleRandom}
            >
              Ngẫu nhiên
            </Button>
          </div>

          {/* Table / Cards / States */}
          {isLoading ? (
            <div className="panel" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {Array.from({ length: 10 }).map((_, idx) => (
                <div key={idx} style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                  <Skeleton width={20} height={20} />
                  <Skeleton width="45%" height={16} />
                  <Skeleton width="18%" height={16} />
                  <Skeleton width="12%" height={16} />
                  <Skeleton width={48} height={20} />
                </div>
              ))}
            </div>
          ) : isError ? (
            <div className="panel">
              <EmptyState
                icon={<FilterX size={28} strokeWidth={1.5} />}
                title="Không thể tải danh sách bài tập"
                description="Vui lòng kiểm tra kết nối máy chủ và thử lại."
              />
            </div>
          ) : (data?.items.length ?? 0) === 0 ? (
            <div className="panel">
              <EmptyState
                icon={<FilterX size={28} strokeWidth={1.5} />}
                title="Không có bài nào khớp bộ lọc."
                description={
                  hasFilters
                    ? 'Thử bỏ bớt điều kiện lọc hoặc tìm với từ khóa khác.'
                    : 'Chưa có bài tập nào trong hệ thống.'
                }
                action={
                  hasFilters ? (
                    <Button variant="secondary" onClick={clearFilters}>
                      Xóa bộ lọc
                    </Button>
                  ) : undefined
                }
              />
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="panel data-table-wrap desktop-problems-table">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th style={{ width: 46 }}>TT</th>
                      <th>
                        <button
                          type="button"
                          className="table-sort-btn"
                          onClick={() =>
                            updateParam('sort', sort === 'number' ? 'title' : 'number')
                          }
                        >
                          Tên bài
                          <ArrowUpDown size={13} strokeWidth={1.75} />
                        </button>
                      </th>
                      <th className="col-topic">Chủ đề</th>
                      <th>Nguồn</th>
                      <th style={{ width: 92 }}>
                        <button
                          type="button"
                          className="table-sort-btn"
                          onClick={() => updateParam('sort', 'acceptance')}
                        >
                          Tỉ lệ
                          <ArrowUpDown size={13} strokeWidth={1.75} />
                        </button>
                      </th>
                      <th style={{ width: 88 }}>
                        <button
                          type="button"
                          className="table-sort-btn"
                          onClick={() => updateParam('sort', 'level')}
                        >
                          Độ khó
                          <ArrowUpDown size={13} strokeWidth={1.75} />
                        </button>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {data!.items.map((p) => (
                      <tr key={p.slug}>
                        <td>
                          <StatusIcon status={p.status} />
                        </td>
                        <td>
                          <Tooltip.Root>
                            <Tooltip.Trigger asChild>
                              <Link
                                to={`/problems/${p.slug}`}
                                className="problem-title-link"
                              >
                                <span
                                  className="tabular-nums"
                                  style={{ color: 'var(--text-2)', marginRight: 6 }}
                                >
                                  {p.number}.
                                </span>
                                {p.title}
                              </Link>
                            </Tooltip.Trigger>
                            {p.excerpt && (
                              <Tooltip.Portal>
                                <Tooltip.Content
                                  className="tooltip-content"
                                  side="top"
                                  align="start"
                                  sideOffset={6}
                                >
                                  {p.excerpt}
                                </Tooltip.Content>
                              </Tooltip.Portal>
                            )}
                          </Tooltip.Root>
                        </td>
                        <td className="col-topic">
                          <span className="badge badge-neutral">
                            {TOPIC_LABELS[p.topic]}
                          </span>
                        </td>
                        <td style={{ color: 'var(--text-2)' }}>{p.source || '—'}</td>
                        <td className="font-mono tabular-nums" style={{ color: 'var(--text-2)' }}>
                          {p.acceptanceRate !== null ? `${p.acceptanceRate}%` : '—'}
                        </td>
                        <td>
                          <DifficultyBadge level={p.level} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards (< 768px) */}
              <div className="mobile-problem-cards">
                {data!.items.map((p) => (
                  <Link
                    key={p.slug}
                    to={`/problems/${p.slug}`}
                    className="mobile-problem-card"
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                        <StatusIcon status={p.status} />
                        <span style={{ fontWeight: 600, fontSize: 14, overflowWrap: 'anywhere' }}>
                          {p.number}. {p.title}
                        </span>
                      </div>
                      <DifficultyBadge level={p.level} />
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'center',
                        gap: 8,
                        fontSize: 12,
                        color: 'var(--text-2)',
                      }}
                    >
                      <span className="badge badge-neutral">
                        {TOPIC_LABELS[p.topic]}
                      </span>
                      {p.source && <span>{p.source}</span>}
                      {p.acceptanceRate !== null && (
                        <span className="font-mono tabular-nums" style={{ marginLeft: 'auto' }}>
                          {p.acceptanceRate}%
                        </span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Right Sidebar: Progress */}
        <aside>
          <div className="panel progress-card">
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>Tiến độ</h2>
            {isLoading || !progress ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <Skeleton height={76} />
                <Skeleton height={16} />
                <Skeleton height={16} />
                <Skeleton height={16} />
              </div>
            ) : (
              <>
                <div className="progress-ring-row">
                  <ProgressRing solved={progress.solved} total={progress.total} />
                  <div>
                    <div
                      className="font-mono tabular-nums"
                      style={{ fontSize: 22, fontWeight: 700, lineHeight: 1.2 }}
                    >
                      {progress.solved}/{progress.total}
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--text-2)', marginTop: 2 }}>
                      Bài đã giải
                    </div>
                  </div>
                </div>

                {([1, 2, 3] as const).map((lvl) => {
                  const [done, total] = progress.byLevel[lvl];
                  const pct = total > 0 ? (done / total) * 100 : 0;
                  const color =
                    lvl === 1
                      ? 'var(--easy)'
                      : lvl === 2
                        ? 'var(--medium)'
                        : 'var(--hard)';
                  return (
                    <div key={lvl} className="progress-level-row">
                      <div className="progress-level-head">
                        <span style={{ color, fontWeight: 600 }}>
                          {LEVEL_LABELS[lvl]}
                        </span>
                        <span className="font-mono tabular-nums" style={{ color: 'var(--text-2)' }}>
                          {done}/{total}
                        </span>
                      </div>
                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{ width: `${pct}%`, backgroundColor: color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </>
            )}
          </div>
        </aside>
      </div>
    </AppShell>
  );
}
