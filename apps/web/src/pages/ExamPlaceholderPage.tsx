import { useNavigate } from 'react-router-dom';
import { Award } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { Button } from '../components/Button';
import { EmptyState } from '../components/Feedback';

export function ExamPlaceholderPage() {
  const navigate = useNavigate();

  return (
    <AppShell>
      <div className="page-header">
        <div>
          <h1 className="page-title">Thi thử</h1>
          <p style={{ margin: '4px 0 0 0', fontSize: 13, color: 'var(--text-2)' }}>
            Mô phỏng đề thi cuối kỳ 4 câu × 2.5 điểm trong 60 phút.
          </p>
        </div>
      </div>

      <div className="panel">
        <EmptyState
          icon={<Award size={32} strokeWidth={1.5} />}
          title="Sắp ra mắt"
          description="Tính năng thi thử tự do và thi thử tuần đang được hoàn thiện. Trong lúc chờ đợi, bạn có thể luyện tập trong Ngân hàng bài."
          action={
            <Button variant="primary" onClick={() => navigate('/problems')}>
              Về ngân hàng bài
            </Button>
          }
        />
      </div>
    </AppShell>
  );
}
