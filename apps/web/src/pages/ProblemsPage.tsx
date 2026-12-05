import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, BookOpen, Check, Code2, Crown, Layers3, SearchX } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import {
  TOPICS,
  type Level,
  type ProblemListQuery,
  type ProblemStatus,
  type ProblemSummary,
  type Topic,
} from '@mlab/schemas';
import surfacePlot from '../assets/illustrations/problem-bank-surface.svg';
import { api } from '../lib/api';
import { useMe } from '../hooks/useAuth';
import { AppShell } from '../components/AppShell';
import { toast } from '../components/ToastProvider';
import { Button, Card, EmptyState, Skeleton } from '../ui';
import { ProblemFilters } from './problems/ProblemFilters';
import { ProblemList, ProblemListSkeleton } from './problems/ProblemList';
import { ProblemProgress } from './problems/ProblemProgress';
import {
  PracticeBenefits,
  PracticeShortcuts,
  PracticeTeaser,
  PracticeUpgradeDialog,
  type UpgradeRequest,
} from './problems/PracticePremium';
import styles from './problems/ProblemsPage.module.css';

export function ProblemsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { data: me } = useMe();
  const isPremium = Boolean(me?.isPremium);
  const searchRef = useRef<HTMLInputElement>(null);
  const upgradeInvoker = useRef<HTMLElement | null>(null);
  const [upgrade, setUpgrade] = useState<UpgradeRequest | null>(null);

  const selectedTopics = useMemo(() => {
    return (searchParams.get('topic') ?? '')
      .split(',')
      .map((topic) => topic.trim())
      .filter((topic): topic is Topic => (TOPICS as readonly string[]).includes(topic));
  }, [searchParams]);
  const levelParam = searchParams.get('level');
  const level: Level | undefined =
    levelParam === '1' ? 1 : levelParam === '2' ? 2 : levelParam === '3' ? 3 : undefined;
  const statusParam = searchParams.get('status');
  const status: ProblemStatus | undefined =
    statusParam === 'todo' || statusParam === 'attempted' || statusParam === 'solved'
      ? statusParam
      : undefined;
  const sortParam = searchParams.get('sort');
  const sort: ProblemListQuery['sort'] =
    sortParam === 'title' || sortParam === 'acceptance' || sortParam === 'level'
      ? sortParam
      : 'number';
  const accessParam = searchParams.get('access');
  const access = accessParam === 'free' || accessParam === 'premium' ? accessParam : '';
  const q = searchParams.get('q') ?? '';
  const query = q.trim();
  const [debouncedQuery, setDebouncedQuery] = useState(query);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query), query ? 210 : 0);
    return () => window.clearTimeout(timer);
  }, [query]);

  const hasServerFilters =
    selectedTopics.length > 0 ||
    level !== undefined ||
    status !== undefined ||
    Boolean(debouncedQuery);
  const hasFilters = Boolean(hasServerFilters || query || access);
  const topic = selectedTopics.join(',') || undefined;
  const filters = {
    topic,
    level,
    status,
    q: debouncedQuery || undefined,
    sort,
  };
  const catalog = useQuery({
    queryKey: ['problems', me?.id, isPremium, 'catalog'],
    enabled: Boolean(me),
    queryFn: () => api.listProblems(),
  });
  const useFiltered = hasServerFilters || sort !== 'number';
  const filtered = useQuery({
    queryKey: ['problems', me?.id, isPremium, filters],
    enabled: Boolean(me) && useFiltered,
    queryFn: () => api.listProblems(filters),
  });
  const { data, isLoading, isFetching, isError, refetch } = useFiltered ? filtered : catalog;
  const waitingForSearch = query !== debouncedQuery;
  const catalogItems = catalog.data?.items;
  const progress = catalog.data?.progress ?? data?.progress;
  const items = (data?.items ?? []).filter(
    (item) => !access || item.premium === (access === 'premium'),
  );
  const unlocked = (catalogItems ?? []).filter((item) => !item.locked);
  const firstPractice =
    unlocked.find((item) => item.status === 'attempted') ??
    unlocked.find((item) => item.status === 'todo') ??
    unlocked[0];
  const startPath = firstPractice ? `/problems/${firstPractice.slug}` : undefined;
  const bankPath = `/problems${searchParams.size ? `?${searchParams}` : ''}`;
  const stats = [
    { label: 'Bài tập', value: progress?.total, Icon: Layers3 },
    {
      label: 'Chủ đề',
      value: catalogItems && new Set(catalogItems.map((item) => item.topic)).size,
      Icon: BookOpen,
    },
    {
      label: 'Nâng cao',
      value: catalogItems && catalogItems.filter((item) => item.premium).length,
      Icon: Crown,
    },
  ];

  const updateParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (value?.trim()) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };
  const toggleTopic = (topic: Topic) => {
    const next = selectedTopics.includes(topic)
      ? selectedTopics.filter((value) => value !== topic)
      : [...selectedTopics, topic];
    updateParam('topic', next.join(','));
  };
  const clearFilters = () => {
    setDebouncedQuery('');
    setSearchParams({}, { replace: true });
    searchRef.current?.focus();
  };
  const random = () => {
    const available = items.filter((item) => !item.locked);
    const unsolved = available.filter((item) => item.status !== 'solved');
    const pool = unsolved.length ? unsolved : available;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    if (picked) navigate(`/problems/${picked.slug}`);
    else toast({ title: 'Không có bài đang mở trong bộ lọc hiện tại', variant: 'warn' });
  };
  const openUpgrade = (request: UpgradeRequest, invoker: HTMLElement) => {
    upgradeInvoker.current = invoker;
    setUpgrade(request);
  };
  const openLocked = (problem: ProblemSummary, invoker: HTMLElement) =>
    openUpgrade({ to: `/problems/${problem.slug}`, problemTitle: problem.title }, invoker);

  return (
    <AppShell
      mainClassName={styles.page}
      shellClassName={styles.practiceShell}
      premiumUpgradeTo={`/premium?${new URLSearchParams({ next: bankPath })}`}
    >
      <div className={styles.heroBackground} aria-hidden>
        <svg className={styles.waves} viewBox="0 0 1648 260" preserveAspectRatio="none">
          <path d="M0 180C240 290 460 100 790 185S1370 270 1648 120V260H0Z" />
          <path d="M0 215C300 100 510 285 870 195S1450 115 1648 205V260H0Z" />
        </svg>
      </div>
      <div className={styles.content}>
        <header className={styles.header}>
          <div className={styles.heroCopy}>
            <div className={styles.heading}>
              <span className={styles.heroIcon}>
                <Layers3 size={38} strokeWidth={1.7} aria-hidden />
              </span>
              <div>
                <h1>Ngân hàng bài tập</h1>
                <p>Luyện tập MATLAB theo chủ đề và độ khó từ cơ bản đến nâng cao.</p>
              </div>
            </div>
            <ul className={styles.heroHighlights}>
              {['Đa dạng chủ đề', 'Có bài từ đề thi thực tế', 'Từ cơ bản đến nâng cao'].map(
                (item) => (
                  <li key={item}>
                    <Check size={15} aria-hidden /> {item}
                  </li>
                ),
              )}
            </ul>
          </div>
          <div className={styles.art} aria-hidden>
            <span>
              <Code2 size={23} />
            </span>
            <img src={surfacePlot} width={252} height={150} alt="" fetchPriority="high" />
          </div>
          <dl className={styles.stats} aria-label="Tổng quan ngân hàng bài tập">
            {stats.map(({ label, value, Icon }) => (
              <div key={label} className={styles.stat}>
                <dt>{label}</dt>
                <dd>
                  <Icon size={22} aria-hidden />
                  {value ?? (catalog.isLoading ? <Skeleton width={26} height={21} /> : '—')}
                </dd>
              </div>
            ))}
          </dl>
          <PracticeTeaser isPremium={isPremium} onUpgrade={openUpgrade} returnTo={bankPath} />
        </header>
        <div className={styles.layout}>
          <div className={styles.bankColumn}>
            <ProblemFilters
              topics={selectedTopics}
              total={progress?.total}
              level={level}
              status={status}
              access={access}
              hasPremiumProblems={Boolean(catalogItems?.some((item) => item.premium))}
              sort={sort}
              search={q}
              searchRef={searchRef}
              hasFilters={hasFilters}
              randomDisabled={waitingForSearch || isFetching || isError || !items.length}
              onTopicToggle={toggleTopic}
              onParamChange={updateParam}
              onRandom={random}
              onClear={clearFilters}
            />
            <Card
              padding="none"
              className={styles.results}
              aria-busy={waitingForSearch || isLoading}
            >
              {waitingForSearch || isLoading ? (
                <ProblemListSkeleton />
              ) : isError ? (
                <EmptyState
                  icon={<AlertTriangle size={28} aria-hidden />}
                  title="Không thể tải danh sách bài tập"
                  description="Vui lòng kiểm tra kết nối máy chủ và thử lại."
                  action={<Button onClick={() => void refetch()}>Thử lại</Button>}
                />
              ) : items.length ? (
                <ProblemList
                  items={items}
                  sort={sort}
                  onSort={(next) => updateParam('sort', next)}
                  onLocked={openLocked}
                />
              ) : hasFilters ? (
                <EmptyState
                  icon={<SearchX size={36} aria-hidden />}
                  title="Không có bài nào khớp bộ lọc."
                  description="Thử bỏ bớt điều kiện lọc hoặc tìm với từ khóa khác."
                  action={<Button onClick={clearFilters}>Xóa bộ lọc</Button>}
                />
              ) : (
                <EmptyState illustration="matrix-brackets" title="Chưa có bài tập nào." />
              )}
            </Card>
          </div>
          <div className={styles.sideColumns}>
            <div className={styles.learningColumn}>
              <ProblemProgress
                progress={progress}
                startPath={startPath}
                continuing={firstPractice?.status === 'attempted'}
                failed={!progress && catalog.isError}
                onRetry={() => void catalog.refetch()}
              />
              <PracticeShortcuts
                isPremium={isPremium}
                onUpgrade={openUpgrade}
                tutorPath={startPath ? `${startPath}#ai-tutor` : undefined}
              />
            </div>
            <PracticeBenefits isPremium={isPremium} onUpgrade={openUpgrade} returnTo={bankPath} />
          </div>
        </div>
      </div>
      <PracticeUpgradeDialog
        request={upgrade}
        onClose={() => setUpgrade(null)}
        restoreFocus={() => {
          if (!upgradeInvoker.current?.isConnected) return false;
          upgradeInvoker.current.focus();
          upgradeInvoker.current = null;
          return true;
        }}
      />
    </AppShell>
  );
}
