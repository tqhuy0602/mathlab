import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Check, Crown, Lock, QrCode } from 'lucide-react';
import { Badge, Button, Card } from '../ui';
import styles from './PremiumGate.module.css';

interface PremiumGateProps {
  featureName: string;
  headline: string;
  description: string;
  bullets: string[];
  compact?: boolean;
}

export function PremiumGate({
  featureName,
  headline,
  description,
  bullets,
  compact = false,
}: PremiumGateProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const nextParam = encodeURIComponent(`${location.pathname}${location.search}`);

  return (
    <Card className={compact ? `${styles.gate} ${styles.compact}` : styles.gate}>
      <div className={styles.badgeRow}>
        <Badge variant="warn" className={styles.proBadge}>
          <Crown size={13} strokeWidth={2} aria-hidden />
          MATLAB Lab Premium
        </Badge>
        <span className={styles.lockTag}>
          <Lock size={12} strokeWidth={2} aria-hidden />
          {featureName}
        </span>
      </div>

      <h2 className={styles.headline}>{headline}</h2>
      <p className={styles.description}>{description}</p>

      <ul className={styles.bullets}>
        {bullets.map((item) => (
          <li key={item}>
            <span className={styles.checkIcon} aria-hidden>
              <Check size={14} strokeWidth={2.4} />
            </span>
            <span>{item}</span>
          </li>
        ))}
      </ul>

      <div className={styles.actions}>
        <Button
          variant="primary"
          className={styles.upgradeBtn}
          icon={<QrCode size={16} strokeWidth={1.85} aria-hidden />}
          onClick={() => navigate(`/premium?next=${nextParam}#checkout`)}
        >
          Mua gói Premium — 50.000đ / 1 tháng
        </Button>
        <Button variant="ghost" onClick={() => navigate('/premium')}>
          Xem quyền lợi Premium
          <ArrowRight size={15} strokeWidth={1.75} aria-hidden />
        </Button>
      </div>
    </Card>
  );
}
