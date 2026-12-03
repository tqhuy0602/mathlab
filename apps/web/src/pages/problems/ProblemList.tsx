import { Link } from 'react-router-dom';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';
import { TOPIC_LABELS, type ProblemListQuery, type ProblemSummary } from '@mlab/schemas';
import { Badge, Card, DataTable, DifficultyBadge, Skeleton, StatusIcon, Tooltip } from '../../ui';
import styles from './ProblemsPage.module.css';

type Sort = ProblemListQuery['sort'];

interface SortHeadingProps {
  children: string;
  direction?: 'ascending' | 'descending';
  onSort: () => void;
  className?: string;
}

function SortHeading({ children, direction, onSort, className }: SortHeadingProps) {
  const Icon =
    direction === 'ascending' ? ArrowUp : direction === 'descending' ? ArrowDown : ArrowUpDown;
  return (
    <th scope="col" aria-sort={direction} className={className}>
      <button type="button" className="ui-table-sort" onClick={onSort}>
        {children}
        <Icon strokeWidth={1.75} aria-hidden />
      </button>
    </th>
  );
}

function ProblemMobileCard({ problem }: { problem: ProblemSummary }) {
  const { status, slug, number, title, level, topic, source, acceptanceRate } = problem;
  return (
    <Card as={Link} to={`/problems/${slug}`} clickable padding="none" className={styles.mobileCard}>
      <div className={styles.mobileTitle}>
        <StatusIcon status={status} />
        <span>
          <span className="font-mono tabular-nums">{number}.</span> {title}
        </span>
        <DifficultyBadge level={level} />
      </div>
      <div className={styles.mobileMeta}>
        <Badge>{TOPIC_LABELS[topic]}</Badge>
        {source && <span>{source}</span>}
        {acceptanceRate !== null && (
          <span className={`font-mono tabular-nums ${styles.mobileRate}`}>{acceptanceRate}%</span>
        )}
      </div>
    </Card>
  );
}

export function ProblemList({
  items,
  sort,
  onSort,
}: {
  items: ProblemSummary[];
  sort: Sort;
  onSort: (value: Sort) => void;
}) {
  return (
    <DataTable
      className={styles.table}
      label="Danh sách bài tập"
      mobileCards={items.map((problem) => (
        <ProblemMobileCard key={problem.slug} problem={problem} />
      ))}
    >
      <thead>
        <tr>
          <th scope="col" className={styles.statusCell} aria-label="Trạng thái">
            TT
          </th>
          <SortHeading
            direction={sort === 'number' || sort === 'title' ? 'ascending' : undefined}
            onSort={() => onSort(sort === 'number' ? 'title' : 'number')}
          >
            Tên bài
          </SortHeading>
          <th scope="col" className={styles.topicCell}>
            Chủ đề
          </th>
          <th scope="col">Nguồn</th>
          <SortHeading
            className={`tabular-nums ${styles.rateCell}`}
            direction={sort === 'acceptance' ? 'descending' : undefined}
            onSort={() => onSort('acceptance')}
          >
            Tỉ lệ
          </SortHeading>
          <SortHeading
            className={styles.levelCell}
            direction={sort === 'level' ? 'ascending' : undefined}
            onSort={() => onSort('level')}
          >
            Độ khó
          </SortHeading>
        </tr>
      </thead>
      <tbody>
        {items.map((problem) => {
          const titleLink = (
            <Link to={`/problems/${problem.slug}`} className={styles.titleLink}>
              <span className={`font-mono tabular-nums ${styles.problemNumber}`}>
                {problem.number}.
              </span>
              <span className={styles.problemTitle}>{problem.title}</span>
            </Link>
          );

          return (
            <tr key={problem.slug}>
              <td>
                <StatusIcon status={problem.status} />
              </td>
              <td>
                {problem.excerpt ? (
                  <Tooltip
                    side="top"
                    content={<span className={styles.excerpt}>{problem.excerpt}</span>}
                  >
                    {titleLink}
                  </Tooltip>
                ) : (
                  titleLink
                )}
              </td>
              <td className={styles.topicCell}>
                <Badge>{TOPIC_LABELS[problem.topic]}</Badge>
              </td>
              <td className={styles.sourceCell}>{problem.source || '—'}</td>
              <td className={`font-mono tabular-nums ${styles.rateCell}`}>
                {problem.acceptanceRate === null ? '—' : `${problem.acceptanceRate}%`}
              </td>
              <td>
                <DifficultyBadge level={problem.level} />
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
      <Card padding="none" className={styles.tableSkeleton}>
        <div className={styles.skeletonHead} aria-hidden />
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className={styles.skeletonRow}>
            <Skeleton width={20} height={20} />
            <Skeleton width="84%" />
            <Skeleton width="80%" className={styles.topicCell} />
            <Skeleton width="82%" />
            <Skeleton width="72%" />
            <Skeleton width={48} height={20} />
          </div>
        ))}
      </Card>
      <div className={styles.cardSkeletons}>
        {Array.from({ length: 5 }, (_, index) => (
          <Card key={index} padding="none" className={styles.mobileCard}>
            <Skeleton width="86%" height={20} />
            <Skeleton width="64%" height={20} />
          </Card>
        ))}
      </div>
    </div>
  );
}
