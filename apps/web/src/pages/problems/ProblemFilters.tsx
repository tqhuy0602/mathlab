import type { RefObject } from 'react';
import { FilterX, Search, Shuffle } from 'lucide-react';
import {
  LEVEL_LABELS,
  TOPICS,
  TOPIC_LABELS,
  type Level,
  type ProblemStatus,
  type Topic,
} from '@mlab/schemas';
import { Button, FilterChip, Input, Select } from '../../ui';
import styles from './ProblemsPage.module.css';

const levelOptions = [
  { value: '', label: 'Tất cả' },
  { value: '1', label: LEVEL_LABELS[1] },
  { value: '2', label: LEVEL_LABELS[2] },
  { value: '3', label: LEVEL_LABELS[3] },
];

const statusOptions = [
  { value: '', label: 'Tất cả' },
  { value: 'todo', label: 'Chưa làm' },
  { value: 'attempted', label: 'Đang làm' },
  { value: 'solved', label: 'Đã giải' },
];

interface ProblemFiltersProps {
  topics: Topic[];
  total?: number;
  level?: Level;
  status?: ProblemStatus;
  source: string;
  search: string;
  searchRef: RefObject<HTMLInputElement | null>;
  hasFilters: boolean;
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
  source,
  search,
  searchRef,
  hasFilters,
  onTopicToggle,
  onParamChange,
  onRandom,
  onClear,
}: ProblemFiltersProps) {
  return (
    <div className={styles.filters}>
      <div className="ui-chip-strip" role="group" aria-label="Lọc theo chủ đề">
        <FilterChip
          selected={topics.length === 0}
          count={total}
          onClick={() => onParamChange('topic', null)}
        >
          Tất cả
        </FilterChip>
        {TOPICS.map((topic) => (
          <FilterChip
            key={topic}
            selected={topics.includes(topic)}
            onClick={() => onTopicToggle(topic)}
          >
            {TOPIC_LABELS[topic]}
          </FilterChip>
        ))}
      </div>

      <div className={styles.toolbar} role="group" aria-label="Bộ lọc bài tập">
        <div className={styles.search}>
          <Input
            ref={searchRef}
            type="search"
            leading={<Search size={16} strokeWidth={1.75} />}
            placeholder="Tìm theo tên bài, số bài, thẻ..."
            value={search}
            onChange={(event) => onParamChange('q', event.target.value)}
            aria-label="Tìm bài tập"
          />
        </div>
        <Select
          className={styles.level}
          prefix="Độ khó"
          value={level ? String(level) : ''}
          defaultValue=""
          options={levelOptions}
          onValueChange={(value) => onParamChange('level', value)}
          aria-label="Lọc theo độ khó"
        />
        <Select
          className={styles.status}
          prefix="Trạng thái"
          value={status ?? ''}
          defaultValue=""
          options={statusOptions}
          onValueChange={(value) => onParamChange('status', value)}
          aria-label="Lọc theo trạng thái"
        />
        <div className={styles.source}>
          <Input
            placeholder="Nguồn đề..."
            value={source}
            onChange={(event) => onParamChange('source', event.target.value)}
            aria-label="Lọc theo nguồn đề"
          />
        </div>
        <Button icon={<Shuffle size={16} strokeWidth={1.75} aria-hidden />} onClick={onRandom}>
          Ngẫu nhiên
        </Button>
        {hasFilters && (
          <Button
            className={styles.clear}
            variant="ghost"
            icon={<FilterX size={14} strokeWidth={1.75} aria-hidden />}
            onClick={onClear}
          >
            Xóa lọc
          </Button>
        )}
      </div>
    </div>
  );
}
