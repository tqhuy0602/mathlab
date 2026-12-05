import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Me } from '@mlab/schemas';
import { toast } from '../../components/ToastProvider';
import { ME_QUERY_KEY, SESSIONS_QUERY_KEY } from '../../hooks/useAuth';
import { api, ApiClientError } from '../../lib/api';
import { Badge, Button, Card, Field, Input } from '../../ui';
import styles from './ProfilePage.module.css';

export function ProfileSettings({ me }: { me: Me }) {
  const queryClient = useQueryClient();
  const [displayName, setDisplayName] = useState<string>();
  const [examDate, setExamDate] = useState<string>();

  const currentName = displayName ?? me.displayName ?? '';
  const currentDate = examDate ?? me.examDate ?? '';
  const changed =
    currentName.trim() !== (me.displayName ?? '') || currentDate !== (me.examDate ?? '');
  const save = useMutation({
    mutationFn: api.patchMe,
    onSuccess: async (updated) => {
      await queryClient.cancelQueries({ queryKey: ME_QUERY_KEY });
      queryClient.setQueryData(ME_QUERY_KEY, updated);
      setDisplayName(undefined);
      setExamDate(undefined);
      toast({ title: 'Đã lưu hồ sơ', variant: 'ok' });
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (changed && !save.isPending) {
      save.mutate({
        ...(displayName !== undefined ? { displayName: currentName.trim() || null } : {}),
        ...(examDate !== undefined ? { examDate: currentDate || null } : {}),
      });
    }
  };

  return (
    <Card as="section" className={styles.account} aria-labelledby="profile-settings-title">
      <h2 id="profile-settings-title">Chỉnh sửa hồ sơ</h2>
      <form className={styles.settingsForm} onSubmit={submit}>
        <Field htmlFor="profile-name" label="Tên hiển thị">
          <Input
            id="profile-name"
            value={currentName}
            maxLength={100}
            disabled={save.isPending}
            onChange={(event) => setDisplayName(event.target.value)}
          />
        </Field>
        <Field htmlFor="profile-exam-date" label="Ngày thi cuối kỳ">
          <Input
            id="profile-exam-date"
            type="date"
            value={currentDate}
            disabled={save.isPending}
            onChange={(event) => setExamDate(event.target.value)}
          />
        </Field>
        {save.isError && (
          <p className="ui-alert" data-variant="bad" role="alert">
            {save.error instanceof ApiClientError
              ? save.error.message
              : 'Không thể lưu hồ sơ. Vui lòng thử lại.'}
          </p>
        )}
        <Button type="submit" variant="primary" loading={save.isPending} disabled={!changed}>
          Lưu hồ sơ
        </Button>
      </form>
    </Card>
  );
}

const sessionDate = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' });

export function ProfileSessions({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const queryKey = [...SESSIONS_QUERY_KEY, userId];
  const sessions = useQuery({
    queryKey,
    queryFn: api.getSessions,
    refetchOnWindowFocus: true,
  });
  const revoke = useMutation({
    mutationFn: api.revokeSession,
    onSuccess: async (_, id) => {
      await queryClient.cancelQueries({ queryKey });
      queryClient.setQueryData(
        queryKey,
        sessions.data?.filter((session) => session.id !== id),
      );
      await queryClient.invalidateQueries({ queryKey });
      toast({ title: 'Đã thu hồi phiên đăng nhập', variant: 'ok' });
    },
  });

  return (
    <Card as="section" className={styles.account} aria-labelledby="profile-sessions-title">
      <h2 id="profile-sessions-title">Phiên đăng nhập</h2>
      {sessions.isPending && <p role="status">Đang tải phiên đăng nhập…</p>}
      {sessions.isError && (
        <div className={styles.settingsForm}>
          <p role="alert">Không thể tải phiên đăng nhập.</p>
          <Button loading={sessions.isFetching} onClick={() => void sessions.refetch()}>
            Thử lại
          </Button>
        </div>
      )}
      {revoke.isError && (
        <p className="ui-alert" data-variant="bad" role="alert">
          {revoke.error instanceof ApiClientError
            ? revoke.error.message
            : 'Không thể thu hồi phiên. Vui lòng thử lại.'}
        </p>
      )}
      {sessions.data?.length === 0 && <p>Không có phiên đang hoạt động.</p>}
      {Boolean(sessions.data?.length) && (
        <ul className={styles.sessionList}>
          {sessions.data?.map((session) => (
            <li key={session.id}>
              <div>
                <strong>{session.current ? 'Thiết bị này' : 'Thiết bị khác'}</strong>
                {session.current && <Badge variant="ok">Hiện tại</Badge>}
                <small>Hoạt động gần nhất {sessionDate.format(new Date(session.lastSeenAt))}</small>
                <small>{[session.ip, session.userAgent].filter(Boolean).join(' · ')}</small>
              </div>
              {!session.current && (
                <Button
                  variant="danger-ghost"
                  size="sm"
                  disabled={revoke.isPending}
                  loading={revoke.isPending && revoke.variables === session.id}
                  onClick={() => revoke.mutate(session.id)}
                >
                  Thu hồi phiên
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
