import { useState, type RefObject } from 'react';
import {
  Box,
  FilterX,
  FunctionSquare,
  Grid3X3,
  LayoutGrid,
  Leaf,
  Repeat2,
  Search,
  Shuffle,
  Sigma,
  SlidersHorizontal,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  LEVEL_LABELS,
  TOPICS,
  TOPIC_LABELS,
  type Level,
  type ProblemListQuery,
  type ProblemStatus,
  type Topic,
} from '@mlab/schemas';
import { focusDialogContent } from '../../features/workspace/dialogFocus';
import { Button, Card, Dialog, FilterChip, Input, Select } from '../../ui';
import styles from './ProblemsPage.module.css';

const topicIcons = {
  basic: Leaf,
  matrix: Grid3X3,
  loop: Repeat2,
  func: FunctionSquare,
  plot2d: TrendingUp,
  plot3d: Box,
  symbolic: Sigma,
};
const levelOptions = [
  { value: '', label: 'Tất cả' },
  { value: '1', label: LEVEL_LABELS[1] },
  { value: '2', label: LEVEL_LABELS[2] },
  { value: '3', label: LEVEL_LABELS[3] },
];
const statusOptions = [
  { value: '', label: 'Tất cả' },
  { value: 'todo', label: 'Chưa làm' },
  { value: 'attempted', label: 'Đã thử' },
  { value: 'solved', label: 'Đã giải' },
];
const accessOptions = [
  { value: '', label: 'Tất cả' },
  { value: 'free', label: 'Miễn phí' },
  { value: 'premium', label: 'Premium' },
];
const sortOptions = [
  { value: 'number', label: 'Số bài' },
  { value: 'title', label: 'Tên bài' },
  { value: 'acceptance', label: 'Tỉ lệ làm đúng' },
  { value: 'level', label: 'Độ khó' },
];

interface ProblemFiltersProps {
  topics: Topic[];
  total?: number;
  level?: Level;
  status?: ProblemStatus;
  access: string;
  hasPremiumProblems: boolean;
  sort: ProblemListQuery['sort'];
  search: string;
  searchRef: RefObject<HTMLInputElement | null>;
  hasFilters: boolean;
  randomDisabled: boolean;
  onTopicToggle: (topic: Topic) => void;
  onParamChange: (key: string, value: string | null) => void;
  onRandom: () => void;
  onClear: () => void;
}

export function ProblemFilters({
  topics,
  total,
  level,
  status,
  access,
  hasPremiumProblems,
  sort,
  search,
  searchRef,
  hasFilters,
  randomDisabled,
  onTopicToggle,
  onParamChange,
  onRandom,
  onClear,
}: ProblemFiltersProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const controls = (
    <>
      <Select
        className={styles.filterControl}
        prefix="Độ khó"
        value={level ? String(level) : ''}
        defaultValue=""
        options={levelOptions}
        onValueChange={(value) => onParamChange('level', value)}
        aria-label="Lọc theo độ khó"
      />
      <Select
        className={styles.filterControl}
        prefix="Trạng thái"
        value={status ?? ''}
        defaultValue=""
        options={statusOptions}
        onValueChange={(value) => onParamChange('status', value)}
        aria-label="Lọc theo trạng thái"
      />
      {hasPremiumProblems && (
        <Select
          className={styles.filterControl}
          prefix="Quyền"
          value={access}
          defaultValue=""
          options={accessOptions}
          onValueChange={(value) => onParamChange('access', value)}
          aria-label="Lọc theo quyền truy cập"
        />
      )}
    </>
  );
  return (
    <Card padding="none" className={styles.filters}>
      <div className={styles.topicStrip} role="group" aria-label="Lọc theo chủ đề">
        <FilterChip selected={!topics.length} onClick={() => onParamChange('topic', null)}>
          <LayoutGrid size={16} aria-hidden />{' '}
          {total === undefined ? 'Tất cả' : `Tất cả (${total})`}
        </FilterChip>
        {TOPICS.map((topic) => {
          const Icon = topicIcons[topic];
          return (
            <FilterChip
              key={topic}
              selected={topics.includes(topic)}
              onClick={() => onTopicToggle(topic)}
            >
              <Icon size={16} aria-hidden /> {TOPIC_LABELS[topic]}
            </FilterChip>
          );
        })}
      </div>
      <div className={styles.toolbar} role="group" aria-label="Bộ lọc bài tập">
        <div className={styles.search}>
          <Input
            ref={searchRef}
            type="search"
            leading={<Search size={17} />}
            placeholder="Tìm theo tên bài, số bài, thẻ..."
            value={search}
            onChange={(event) => onParamChange('q', event.target.value)}
            aria-label="Tìm bài tập"
          />
          {search && (
            <button
              type="button"
              className={styles.eraseSearch}
              aria-label="Xóa từ khóa tìm kiếm"
              onClick={() => {
                onParamChange('q', null);
                searchRef.current?.focus();
              }}
            >
              <X size={16} aria-hidden />
            </button>
          )}
        </div>
        <div className={styles.desktopFilters}>{controls}</div>
        <div className={styles.mobileFilters}>
          <Dialog.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
            <Dialog.Trigger asChild>
              <Button icon={<SlidersHorizontal size={16} aria-hidden />}>Bộ lọc</Button>
            </Dialog.Trigger>
            <Dialog.Content
              title="Bộ lọc bài tập"
              placement="left"
              className={styles.filterDrawer}
              onOpenAutoFocus={focusDialogContent}
            >
              <div>
                {controls}
                <Select
                  prefix="Sắp xếp"
                  aria-label="Sắp xếp bài tập"
                  options={sortOptions}
                  value={sort}
                  onValueChange={(value) => onParamChange('sort', value)}
                />
              </div>
              <Dialog.Footer>
                {hasFilters && (
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setDrawerOpen(false);
                      onClear();
                    }}
                  >
                    Xóa bộ lọc
                  </Button>
                )}
                <Dialog.Close asChild>
                  <Button variant="primary">Xem bài tập</Button>
                </Dialog.Close>
              </Dialog.Footer>
            </Dialog.Content>
          </Dialog.Root>
        </div>
        <Button
          className={styles.random}
          disabled={randomDisabled}
          icon={<Shuffle size={16} aria-hidden />}
          onClick={onRandom}
        >
          Ngẫu nhiên
        </Button>
        {hasFilters && (
          <Button
            className={styles.clear}
            variant="ghost"
            icon={<FilterX size={15} aria-hidden />}
            onClick={onClear}
          >
            Xóa lọc
          </Button>
        )}
      </div>
    </Card>
  );
}
