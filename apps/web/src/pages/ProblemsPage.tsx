import { useMemo, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertTriangle } from 'lucide-react';
import {
  TOPICS,
  type Level,
  type ProblemListQuery,
  type ProblemStatus,
  type Topic,
} from '@mlab/schemas';
import { api } from '../lib/api';
import { AppShell } from '../components/AppShell';
import { toast } from '../components/ToastProvider';
import { Button, Card, EmptyState, Illustration } from '../ui';
import { ProblemFilters } from './problems/ProblemFilters';
import { ProblemList, ProblemListSkeleton } from './problems/ProblemList';
import { ProblemProgress } from './problems/ProblemProgress';
import styles from './problems/ProblemsPage.module.css';

export function ProblemsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const searchRef = useRef<HTMLInputElement>(null);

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
  const sort: ProblemListQuery['sort'] =
    sortParam === 'title' || sortParam === 'acceptance' || sortParam === 'level'
      ? sortParam
      : 'number';

  const { data, isLoading, isError, refetch } = useQuery({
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
    const nextList = exists ? selectedTopics.filter((item) => item !== t) : [...selectedTopics, t];
    updateParam('topic', nextList.length > 0 ? nextList.join(',') : null);
  };

  const clearFilters = () => {
    setSearchParams({}, { replace: true });
    searchRef.current?.focus();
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

  return (
    <AppShell>
      <header className={styles.header}>
        <div>
          <h1>Ngân hàng bài tập</h1>
          <p>Luyện tập MATLAB theo chủ đề, độ khó và nguồn đề thi.</p>
        </div>
        <Illustration name="contour-map" className={styles.contour} aria-hidden />
      </header>

      <div className={styles.layout}>
        <ProblemFilters
          topics={selectedTopics}
          total={data?.progress.total}
          level={level}
          status={status}
          source={source}
          search={q}
          searchRef={searchRef}
          hasFilters={hasFilters}
          onTopicToggle={toggleTopic}
          onParamChange={updateParam}
          onRandom={handleRandom}
          onClear={clearFilters}
        />

        <div className={styles.results}>
          {isLoading ? (
            <ProblemListSkeleton />
          ) : isError ? (
            <Card padding="none">
              <EmptyState
                className={styles.fetchError}
                icon={<AlertTriangle size={28} strokeWidth={1.5} />}
                title="Không thể tải danh sách bài tập"
                description="Vui lòng kiểm tra kết nối máy chủ và thử lại."
                action={<Button onClick={() => void refetch()}>Thử lại</Button>}
              />
            </Card>
          ) : data && data.items.length > 0 ? (
            <ProblemList
              items={data.items}
              sort={sort}
              onSort={(next) => updateParam('sort', next)}
            />
          ) : (
            <Card padding="none">
              {hasFilters ? (
                <EmptyState
                  className={styles.emptySearch}
                  illustration="empty-search"
                  title="Không có bài nào khớp bộ lọc."
                  description="Thử bỏ bớt điều kiện lọc hoặc tìm với từ khóa khác."
                  action={<Button onClick={clearFilters}>Xóa bộ lọc</Button>}
                />
              ) : (
                <EmptyState
                  className={styles.emptyBank}
                  illustration="matrix-brackets"
                  title="Chưa có bài tập nào."
                  description="Chưa có bài tập nào trong hệ thống."
                />
              )}
            </Card>
          )}
        </div>

        {(isLoading || data?.progress) && (
          <ProblemProgress progress={isLoading ? undefined : data?.progress} />
        )}
      </div>
    </AppShell>
  );
}
