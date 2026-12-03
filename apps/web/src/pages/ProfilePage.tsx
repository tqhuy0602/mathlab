import { useNavigate } from 'react-router-dom';
import { Flame, LogOut, ShieldCheck, User, Zap } from 'lucide-react';
import { useLogout, useMe } from '../hooks/useAuth';
import { AppShell } from '../components/AppShell';
import { Button } from '../components/Button';
import { Skeleton } from '../components/Feedback';

const ROLE_LABELS = {
  student: 'Sinh viên',
  ta: 'Trợ giảng',
  admin: 'Quản trị viên',
} as const;

export function ProfilePage() {
  const { data: me, isLoading } = useMe();
  const logout = useLogout();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout.mutateAsync();
    navigate('/login', { replace: true });
  };

  if (isLoading || !me) {
    return (
      <AppShell>
        <div className="panel" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Skeleton height={28} width="45%" />
          <Skeleton height={18} width="65%" />
          <Skeleton height={80} />
        </div>
      </AppShell>
    );
  }

  const prevLevelXp = 25 * me.level * (me.level - 1);
  const levelSpan = Math.max(1, me.nextLevelXp - prevLevelXp);
  const levelProgress = Math.min(100, Math.max(0, ((me.xp - prevLevelXp) / levelSpan) * 100));

  return (
    <AppShell>
      <div className="page-header">
        <div>
          <h1 className="page-title">Hồ sơ của tôi</h1>
          <p style={{ margin: '4px 0 0 0', fontSize: 13, color: 'var(--text-2)' }}>
            Tổng quan tài khoản và tiến độ luyện tập.
          </p>
        </div>
      </div>

      <div className="panel" style={{ padding: 20, maxWidth: 640 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 'var(--radius-pill)',
              backgroundColor: 'var(--surface-2)',
              border: '1px solid var(--border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--text-2)',
              flexShrink: 0,
            }}
          >
            <User size={22} strokeWidth={1.75} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                fontSize: 18,
                fontWeight: 700,
                color: 'var(--text-1)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {me.displayName || me.username}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2, flexWrap: 'wrap' }}>
              <span className="font-mono" style={{ fontSize: 13, color: 'var(--text-2)' }}>
                @{me.username}
              </span>
              <span className="badge badge-neutral">{ROLE_LABELS[me.role]}</span>
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            gap: 10,
            marginBottom: 18,
          }}
        >
          <div
            style={{
              padding: 12,
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--surface-2)',
              border: '1px solid var(--border)',
            }}
          >
            <div style={{ fontSize: 12, color: 'var(--text-2)', marginBottom: 4 }}>Cấp độ</div>
            <div className="font-mono tabular-nums" style={{ fontSize: 20, fontWeight: 700 }}>
              Level {me.level}
            </div>
          </div>

          <div
            style={{
              padding: 12,
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--brand-soft)',
              border: '1px solid var(--border)',
            }}
          >
            <div
              style={{
                fontSize: 12,
                color: 'var(--brand)',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                marginBottom: 4,
              }}
            >
              <Zap size={13} strokeWidth={2} />
              XP
            </div>
            <div
              className="font-mono tabular-nums"
              style={{ fontSize: 20, fontWeight: 700, color: 'var(--brand)' }}
            >
              {me.xp}
            </div>
          </div>

          <div
            style={{
              padding: 12,
              borderRadius: 'var(--radius-sm)',
              backgroundColor: 'var(--surface-2)',
              border: '1px solid var(--border)',
            }}
          >
            <div
              style={{
                fontSize: 12,
                color: 'var(--text-2)',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                marginBottom: 4,
              }}
            >
              <Flame size={13} strokeWidth={2} style={{ color: 'var(--warn)' }} />
              Chuỗi ngày
            </div>
            <div className="font-mono tabular-nums" style={{ fontSize: 20, fontWeight: 700 }}>
              {me.streak}
            </div>
          </div>
        </div>

        <div style={{ marginBottom: 20 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: 12.5,
              color: 'var(--text-2)',
              marginBottom: 6,
            }}
          >
            <span>Tiến độ lên Level {me.level + 1}</span>
            <span className="font-mono tabular-nums">
              {me.xp}/{me.nextLevelXp} XP
            </span>
          </div>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: `${levelProgress}%`, backgroundColor: 'var(--brand)' }}
            />
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {me.role === 'admin' && (
            <Button
              variant="secondary"
              icon={<ShieldCheck size={15} strokeWidth={1.75} />}
              onClick={() => navigate('/admin/users')}
            >
              Quản lý tài khoản
            </Button>
          )}
          <Button
            variant="danger"
            icon={<LogOut size={15} strokeWidth={1.75} />}
            loading={logout.isPending}
            onClick={() => void handleLogout()}
          >
            Đăng xuất
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
