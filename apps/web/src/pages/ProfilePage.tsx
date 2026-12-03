import { useNavigate } from 'react-router-dom';
import { BookOpen, LogOut, ShieldCheck } from 'lucide-react';
import { useLogout, useMe } from '../hooks/useAuth';
import { AppShell } from '../components/AppShell';
import { Button, Card } from '../ui';
import { ProfileProgress, ProfileSkeleton, ROLE_LABELS } from './profile/ProfileProgress';
import styles from './profile/ProfilePage.module.css';

function formatExamDate(date: string | null) {
  return date ? date.split('-').reverse().join('/') : 'Chưa đặt';
}

export function ProfilePage() {
  const { data: me, isLoading } = useMe();
  const logout = useLogout();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout.mutateAsync();
    navigate('/login', { replace: true });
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
          <ProfileProgress me={me} />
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
                <dt>Ngày thi cuối kỳ</dt>
                <dd className={me.examDate ? 'font-mono tabular-nums' : undefined}>
                  {formatExamDate(me.examDate)}
                </dd>
              </div>
            </dl>
            <div className={styles.actions}>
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
