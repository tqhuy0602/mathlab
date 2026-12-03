import { Flame, Zap } from 'lucide-react';
import type { Me } from '@mlab/schemas';
import { Badge, Card, Illustration, ProgressBar, Skeleton } from '../../ui';
import styles from './ProfilePage.module.css';

export const ROLE_LABELS = {
  student: 'Sinh viên',
  ta: 'Trợ giảng',
  admin: 'Quản trị viên',
} as const;

export function ProfileProgress({ me }: { me: Me }) {
  const name = me.displayName?.trim() || me.username;
  const initials = Array.from(name).slice(0, 2).join('').toLocaleUpperCase('vi');
  const prevLevelXp = 25 * me.level * (me.level - 1);
  const levelSpan = Math.max(1, me.nextLevelXp - prevLevelXp);
  const levelProgress = ((me.xp - prevLevelXp) / levelSpan) * 100;
  const progressLabel = `Tiến độ lên Cấp ${me.level + 1}`;

  return (
    <Card as="section" padding="none" aria-labelledby="profile-identity-title">
      <div className={`surface-grid ${styles.identity}`}>
        <span className={`font-mono ${styles.monogram}`} aria-hidden>
          {initials}
        </span>
        <div className={styles.person}>
          <h2 id="profile-identity-title">{name}</h2>
          <div className={styles.personMeta}>
            <span className="font-mono">@{me.username}</span>
            <Badge>{ROLE_LABELS[me.role]}</Badge>
          </div>
        </div>
        <Illustration name="surface-wireframe" className={styles.wireframe} aria-hidden />
      </div>

      <dl className={styles.metrics}>
        <div>
          <dt>Cấp độ</dt>
          <dd>
            Cấp <span className="font-mono tabular-nums">{me.level}</span>
          </dd>
        </div>
        <div>
          <dt>XP</dt>
          <dd className={styles.xp}>
            <Zap size={14} strokeWidth={2} aria-hidden />
            <span className="font-mono tabular-nums">{me.xp}</span>
          </dd>
        </div>
        <div>
          <dt>Chuỗi ngày</dt>
          <dd>
            <Flame className={styles.flame} size={14} strokeWidth={2} aria-hidden />
            <span>
              <span className="font-mono tabular-nums">{me.streak}</span> ngày
            </span>
          </dd>
        </div>
      </dl>

      <div className={styles.levelProgress}>
        <div className={styles.progressLabel}>
          <span>{progressLabel}</span>
          <span className="font-mono tabular-nums">
            {me.xp} / {me.nextLevelXp} XP
          </span>
        </div>
        <ProgressBar
          value={levelProgress}
          size="md"
          variant="brand"
          className={styles.progressBar}
          aria-label={`${progressLabel} · ${me.xp} trên ${me.nextLevelXp} XP`}
        />
      </div>
    </Card>
  );
}

export function ProfileSkeleton() {
  return (
    <div className={styles.layout} role="status" aria-busy="true">
      <span className="sr-only">Đang tải hồ sơ...</span>
      <Card padding="none">
        <div className={styles.identity}>
          <Skeleton className={styles.monogram} />
          <div className={styles.personSkeleton}>
            <Skeleton width="72%" height={26} />
            <Skeleton width="94%" height={20} />
          </div>
        </div>
        <dl className={styles.metrics} aria-hidden>
          {[0, 1, 2].map((index) => (
            <div key={index}>
              <dt>
                <Skeleton width="55%" />
              </dt>
              <dd>
                <Skeleton width="78%" height={24} />
              </dd>
            </div>
          ))}
        </dl>
        <div className={styles.levelProgress}>
          <div className={styles.progressLabel}>
            <Skeleton width="38%" />
            <Skeleton width="27%" />
          </div>
          <Skeleton height={8} />
        </div>
      </Card>
      <Card className={styles.account}>
        <Skeleton width="48%" />
        <div className={styles.ledgerSkeleton}>
          {[0, 1, 2].map((index) => (
            <div key={index}>
              <Skeleton width="42%" height={20} />
              <Skeleton width="28%" height={20} />
            </div>
          ))}
        </div>
        <div className={styles.actions}>
          <Skeleton height={36} />
        </div>
        <div className={styles.logout}>
          <Skeleton height={36} />
        </div>
      </Card>
    </div>
  );
}
