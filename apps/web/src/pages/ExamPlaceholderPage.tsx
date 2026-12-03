import { useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { AppShell } from '../components/AppShell';
import { Badge, Button, Card, Illustration } from '../ui';
import styles from './exam/ExamPlaceholderPage.module.css';

export function ExamPlaceholderPage() {
  const navigate = useNavigate();

  return (
    <AppShell>
      <header className={styles.header}>
        <h1>Thi thử</h1>
        <p>Mô phỏng đề thi cuối kỳ 4 câu × 2.5 điểm trong 60 phút.</p>
      </header>

      <Card
        as="section"
        aria-labelledby="exam-placeholder-title"
        padding="none"
        className={styles.card}
      >
        <div className={`surface-grid ${styles.specimen}`}>
          <Illustration name="exam-clock" className={styles.clock} aria-hidden />
        </div>
        <div className={styles.content}>
          <Badge variant="brand">Sắp ra mắt</Badge>
          <h2 id="exam-placeholder-title">Phòng thi mô phỏng đang được hoàn thiện</h2>
          <p>
            Tính năng thi thử tự do và thi thử tuần đang được hoàn thiện. Trong lúc chờ đợi, bạn có
            thể luyện tập trong Ngân hàng bài.
          </p>

          <h3>Cấu trúc đề thi dự kiến</h3>
          <dl className={styles.ledger}>
            <div>
              <dt>Số câu hỏi</dt>
              <dd>
                <span className="font-mono tabular-nums">4</span> câu ×{' '}
                <span className="font-mono tabular-nums">2.5</span> điểm (thang{' '}
                <span className="font-mono tabular-nums">10</span>)
              </dd>
            </div>
            <div>
              <dt>Thời gian</dt>
              <dd>
                <span className="font-mono tabular-nums">60</span> phút · đồng hồ theo máy chủ
              </dd>
            </div>
            <div>
              <dt>Chế độ</dt>
              <dd>Thi thử tự do và Thi thử tuần</dd>
            </div>
            <div>
              <dt>Lưu bài</dt>
              <dd>Tự động lưu nháp khi chuyển câu</dd>
            </div>
          </dl>
          <Button variant="primary" onClick={() => navigate('/problems')}>
            Về ngân hàng bài
            <ArrowRight size={16} strokeWidth={1.75} aria-hidden />
          </Button>
        </div>
      </Card>
    </AppShell>
  );
}
