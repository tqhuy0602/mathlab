import type { CSSProperties, MouseEvent } from 'react';
import * as Menu from '@radix-ui/react-dropdown-menu';
import { Link } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Copy,
  Crown,
  Ellipsis,
  ExternalLink,
  LockKeyhole,
} from 'lucide-react';
import { TOPIC_LABELS, type ProblemListQuery, type ProblemSummary } from '@mlab/schemas';
import { toast } from '../../components/ToastProvider';
import { Badge, Card, DataTable, DifficultyBadge, Skeleton, StatusIcon, Tooltip } from '../../ui';
import styles from './ProblemsPage.module.css';

type Sort = ProblemListQuery['sort'];
type OpenLocked = (problem: ProblemSummary, invoker: HTMLElement) => void;

function SortHeading({
  children,
  direction,
  onSort,
  className,
  hint,
}: {
  children: string;
  direction?: 'ascending' | 'descending';
  onSort: () => void;
  className?: string;
  hint?: string;
}) {
  const Icon =
    direction === 'ascending' ? ArrowUp : direction === 'descending' ? ArrowDown : ArrowUpDown;
  const button = (
    <button type="button" className="ui-table-sort" onClick={onSort} aria-description={hint}>
      {children}
      <Icon strokeWidth={1.75} aria-hidden />
    </button>
  );
  return (
    <th scope="col" aria-sort={direction} className={className}>
      {hint ? <Tooltip content={hint}>{button}</Tooltip> : button}
    </th>
  );
}

function handleLockedClick(
  event: MouseEvent<HTMLElement>,
  problem: ProblemSummary,
  onLocked: OpenLocked,
) {
  if (!problem.locked || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
  event.preventDefault();
  onLocked(problem, event.currentTarget);
}

function PremiumPill({ problem }: { problem: ProblemSummary }) {
  if (!problem.premium) return null;
  const Icon = problem.locked ? LockKeyhole : Crown;
  return (
    <span
      className={styles.premiumPill}
      aria-label={problem.locked ? 'Premium, đã khóa' : 'Premium'}
    >
      <Icon size={11} aria-hidden /> Premium
    </span>
  );
}

function ProblemStatusIcon({ problem }: { problem: ProblemSummary }) {
  return problem.locked ? (
    <LockKeyhole size={16} className={styles.lockIcon} role="img" aria-label="Đã khóa (Premium)" />
  ) : (
    <StatusIcon status={problem.status} />
  );
}

function ProblemMobileCard({
  problem,
  onLocked,
}: {
  problem: ProblemSummary;
  onLocked: OpenLocked;
}) {
  return (
    <Card
      as={Link}
      to={`/problems/${problem.slug}`}
      clickable
      padding="none"
      onClick={(event) => handleLockedClick(event, problem, onLocked)}
      className={styles.mobileCard}
      data-locked={problem.locked}
    >
      <div className={styles.mobileTitle}>
        <ProblemStatusIcon problem={problem} />
        <span className={styles.titleWithBadge}>
          <span>
            <span className={styles.problemNumber}>{problem.number}.</span> {problem.title}
          </span>
          <PremiumPill problem={problem} />
        </span>
        <DifficultyBadge level={problem.level} />
      </div>
      <div className={styles.mobileMeta}>
        <span>{TOPIC_LABELS[problem.topic]}</span>
        {problem.acceptanceRate !== null && <span>{problem.acceptanceRate}% đúng lần đầu</span>}
      </div>
    </Card>
  );
}

function ProblemActions({ problem }: { problem: ProblemSummary }) {
  const to = `/problems/${problem.slug}`;
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(new URL(to, window.location.origin).href);
      toast({ title: 'Đã sao chép liên kết bài tập', variant: 'ok' });
    } catch {
      toast({ title: 'Không thể sao chép liên kết bài tập', variant: 'bad' });
    }
  };
  return (
    <Menu.Root>
      <Menu.Trigger asChild>
        <button
          type="button"
          className={styles.rowMenu}
          aria-label={`Thao tác với ${problem.title}`}
        >
          <Ellipsis size={19} aria-hidden />
        </button>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content className="ui-menu" align="end" sideOffset={5}>
          <Menu.Item className="ui-menu-item" asChild>
            <Link to={to}>
              <ExternalLink size={15} aria-hidden /> Xem chi tiết
            </Link>
          </Menu.Item>
          <Menu.Item className="ui-menu-item" onSelect={() => void copyLink()}>
            <Copy size={15} aria-hidden /> Sao chép liên kết
          </Menu.Item>
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}

export function ProblemList({
  items,
  sort,
  onSort,
  onLocked,
}: {
  items: ProblemSummary[];
  sort: Sort;
  onSort: (value: Sort) => void;
  onLocked: OpenLocked;
}) {
  return (
    <DataTable
      className={styles.table}
      label="Danh sách bài tập"
      mobileCards={items.map((problem) => (
        <ProblemMobileCard key={problem.slug} problem={problem} onLocked={onLocked} />
      ))}
    >
      <thead>
        <tr>
          <th scope="col" className={styles.statusCell} aria-label="Trạng thái">
            TT
          </th>
          <SortHeading
            direction={sort === 'title' ? 'ascending' : undefined}
            onSort={() => onSort(sort === 'title' ? 'number' : 'title')}
          >
            Tên bài
          </SortHeading>
          <th scope="col" className={styles.topicCell}>
            Chủ đề
          </th>
          <SortHeading
            className={styles.rateCell}
            direction={sort === 'acceptance' ? 'descending' : undefined}
            onSort={() => onSort(sort === 'acceptance' ? 'number' : 'acceptance')}
            hint="Tỉ lệ người làm đúng ngay lần nộp đầu tiên trong số người đã nộp bài."
          >
            Tỉ lệ
          </SortHeading>
          <SortHeading
            className={styles.levelCell}
            direction={sort === 'level' ? 'ascending' : undefined}
            onSort={() => onSort(sort === 'level' ? 'number' : 'level')}
          >
            Độ khó
          </SortHeading>
          <th scope="col" className={styles.actionsCell}>
            <span className="sr-only">Thao tác</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {items.map((problem, index) => {
          const titleLink = (
            <Link
              to={`/problems/${problem.slug}`}
              className={styles.titleLink}
              onClick={(event) => handleLockedClick(event, problem, onLocked)}
            >
              <span className={styles.problemNumber}>{problem.number}.</span>
              <span className={styles.titleWithBadge}>
                <span className={styles.problemTitle}>{problem.title}</span>
                <PremiumPill problem={problem} />
              </span>
            </Link>
          );
          const rowStyle =
            index < 14 ? ({ '--row-i': index } as CSSProperties) : undefined;
          return (
            <tr
              key={problem.slug}
              data-locked={problem.locked}
              data-stagger={index < 14 ? 'true' : undefined}
              style={rowStyle}
            >
              <td className={styles.statusCell}>
                <ProblemStatusIcon problem={problem} />
              </td>
              <td>
                {problem.excerpt && !problem.locked ? (
                  <Tooltip content={<span className={styles.excerpt}>{problem.excerpt}</span>}>
                    {titleLink}
                  </Tooltip>
                ) : (
                  titleLink
                )}
              </td>
              <td className={styles.topicCell}>
                <Badge>{TOPIC_LABELS[problem.topic]}</Badge>
              </td>
              <td className={styles.rateCell}>
                {problem.acceptanceRate === null ? '—' : `${problem.acceptanceRate}%`}
              </td>
              <td className={styles.levelCell}>
                <DifficultyBadge level={problem.level} />
              </td>
              <td className={styles.actionsCell}>
                <ProblemActions problem={problem} />
              </td>
            </tr>
          );
        })}
      </tbody>
    </DataTable>
  );
}

export function ProblemListSkeleton() {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">Đang tải danh sách bài tập...</span>
      <div className={styles.tableSkeleton}>
        <div className={styles.skeletonHead} aria-hidden />
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className={styles.skeletonRow}>
            <Skeleton width={20} height={20} />
            <Skeleton width="76%" />
            <Skeleton width="72%" />
            <Skeleton width={48} height={20} />
          </div>
        ))}
      </div>
      <div className={styles.cardSkeletons}>
        {Array.from({ length: 5 }, (_, index) => (
          <Card key={index} padding="none" className={styles.mobileCard}>
            <Skeleton width="86%" height={20} />
            <Skeleton width="64%" />
          </Card>
        ))}
      </div>
    </div>
  );
}
