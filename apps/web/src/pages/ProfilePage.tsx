import { useNavigate } from 'react-router-dom';
import { BarChart3, BookOpen, Crown, LogOut, ShieldCheck } from 'lucide-react';
import { useLogout, useMe } from '../hooks/useAuth';
import { AppShell } from '../components/AppShell';
import { Badge, Button, Card } from '../ui';
import { ProfileSettings, ProfileSessions } from './profile/ProfileSettings';
import { ProfileProgress, ProfileSkeleton, ROLE_LABELS } from './profile/ProfileProgress';
import styles from './profile/ProfilePage.module.css';

function formatExamDate(date: string | null) {
  return date ? date.split('-').reverse().join('/') : 'Chưa đặt';
}

export function ProfilePage() {
  const { data: me, isLoading } = useMe();
  const logout = useLogout();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout.mutate(undefined, { onSuccess: () => navigate('/login', { replace: true }) });
  };

  return (
    <AppShell>
      <header className={styles.header}>
        <h1>Hồ sơ của tôi</h1>
        <p>Tổng quan tài khoản và tiến độ luyện tập.</p>
      </header>
      {isLoading || !me ? (
        <ProfileSkeleton />
      ) : (
        <div className={styles.layout}>
          <div className={styles.stack}>
            <ProfileProgress me={me} />
            <ProfileSettings key={me.id} me={me} />
            <ProfileSessions userId={me.id} />
          </div>
          <Card as="section" aria-labelledby="profile-account-title" className={styles.account}>
            <h2 id="profile-account-title">Tài khoản &amp; phiên</h2>
            <dl className={styles.accountLedger}>
              <div>
                <dt>Tên đăng nhập</dt>
                <dd className="font-mono">@{me.username}</dd>
              </div>
              <div>
                <dt>Vai trò</dt>
                <dd>{ROLE_LABELS[me.role]}</dd>
              </div>
              <div>
                <dt>Gói dịch vụ</dt>
                <dd>
                  {me.isPremium ? (
                    <Badge variant="warn">Premium</Badge>
                  ) : (
                    <Badge>Miễn phí</Badge>
                  )}
                </dd>
              </div>
              <div>
                <dt>Ngày thi cuối kỳ</dt>
                <dd className={me.examDate ? 'font-mono tabular-nums' : undefined}>
                  {formatExamDate(me.examDate)}
                </dd>
              </div>
            </dl>
            <div className={styles.actions}>
              <Button
                icon={<Crown size={16} strokeWidth={1.75} aria-hidden />}
                variant={me.isPremium ? 'secondary' : 'primary'}
                onClick={() => navigate('/premium')}
              >
                {me.isPremium ? 'Quản lý gói Premium' : 'Nâng cấp Premium'}
              </Button>
              <Button
                icon={<BarChart3 size={16} strokeWidth={1.75} aria-hidden />}
                onClick={() => navigate('/analytics')}
              >
                Phân tích học tập
              </Button>
              <Button
                icon={<BookOpen size={16} strokeWidth={1.75} aria-hidden />}
                onClick={() => navigate('/problems')}
              >
                Về ngân hàng bài
              </Button>
              {me.role === 'admin' && (
                <Button
                  icon={<ShieldCheck size={16} strokeWidth={1.75} aria-hidden />}
                  onClick={() => navigate('/admin/users')}
                >
                  Quản lý tài khoản
                </Button>
              )}
            </div>
            <div className={styles.logout}>
              <Button
                variant="danger-ghost"
                icon={<LogOut size={16} strokeWidth={1.75} aria-hidden />}
                loading={logout.isPending}
                onClick={() => void handleLogout()}
              >
                Đăng xuất
              </Button>
            </div>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
