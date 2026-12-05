import { lazy, Suspense, useState } from 'react';
import { Code2, Lightbulb, ListChecks, Pause, Play } from 'lucide-react';
import { BrandMark, IconButton } from '../../ui';
import styles from './LoginPage.module.css';

const MatlabSurfacePlot = lazy(() => import('../../components/MatlabSurfacePlot'));

const features = [
  {
    Icon: Code2,
    title: 'Thực hành trực tiếp',
    description: 'Chạy lệnh MATLAB và xem đồ thị trên trình duyệt',
  },
  {
    Icon: ListChecks,
    title: 'Chấm bài tự động',
    description: 'Chấm theo từng tiêu chí và điểm thành phần',
  },
  {
    Icon: Lightbulb,
    title: 'Học theo tiến độ',
    description: 'Gợi ý 3 nấc và lời giải mẫu chi tiết',
  },
];

export function LoginHero() {
  const [paused, setPaused] = useState(false);
  const MotionIcon = paused ? Play : Pause;

  return (
    <section className={styles.hero} aria-labelledby="login-hero-heading" data-paused={paused}>
      <div className={styles.topGlow} aria-hidden />
      <svg className={styles.waves} viewBox="0 0 900 850" preserveAspectRatio="none" aria-hidden>
        <defs>
          <linearGradient id="login-top-wave" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#1E6FFF" stopOpacity=".15" />
            <stop offset="55%" stopColor="#63D6FF" stopOpacity=".72" />
            <stop offset="100%" stopColor="#A6ECFF" stopOpacity=".88" />
          </linearGradient>
          <linearGradient id="login-mid-ribbon" x1="0%" y1="60%" x2="100%" y2="20%">
            <stop offset="0%" stopColor="#63D6FF" stopOpacity=".65" />
            <stop offset="52%" stopColor="#3D8CFF" stopOpacity=".28" />
            <stop offset="100%" stopColor="#63D6FF" stopOpacity=".06" />
          </linearGradient>
          <linearGradient id="login-bottom-wave" x1="0%" y1="0%" x2="70%" y2="100%">
            <stop offset="0%" stopColor="#3D8CFF" stopOpacity=".72" />
            <stop offset="55%" stopColor="#1E6FFF" stopOpacity=".46" />
            <stop offset="100%" stopColor="#63D6FF" stopOpacity=".2" />
          </linearGradient>
        </defs>
        <g className={styles.topWave}>
          <path d="M510-24C645 48 730 176 924 164V-24Z" fill="url(#login-top-wave)" />
          <path
            d="M640-24C726 78 802 146 924 128V-24Z"
            fill="url(#login-top-wave)"
            stroke="#9EEBFF"
            strokeOpacity=".45"
            strokeWidth="1.5"
          />
        </g>
        <g className={styles.bottomWave}>
          <path
            d="M-24 532C155 496 296 420 510 472S760 568 924 468V874H-24Z"
            fill="url(#login-mid-ribbon)"
            opacity=".55"
          />
          <path
            d="M-24 468C184 434 246 664 484 656S740 554 924 704V874H-24Z"
            fill="url(#login-bottom-wave)"
          />
          <path
            d="M-24 580C170 460 308 738 526 696S742 638 924 770V874H-24Z"
            fill="url(#login-bottom-wave)"
            stroke="#82E2FF"
            strokeOpacity=".36"
            strokeWidth="1.2"
          />
        </g>
      </svg>

      <div className={styles.brand}>
        <span className={styles.brandIcon}>
          <BrandMark aria-hidden />
        </span>
        <span>
          MATLAB <span className={styles.brandAccent}>Lab</span>
        </span>
      </div>

      <div className={styles.heroBody}>
        <div className={styles.copy}>
          <h2 id="login-hero-heading">
            Luyện <em>MATLAB</em>
            <br />
            ôn thi cuối kỳ
          </h2>
          <p>Ôn tập theo bài tập, chủ đề và đề thi MATLAB ngay trên trình duyệt.</p>
        </div>
        <div className={styles.plot}>
          <Suspense fallback={<div className={styles.canvas} aria-hidden="true" />}>
            <MatlabSurfacePlot className={styles.canvas} paused={paused} />
          </Suspense>
          <IconButton
            className={styles.motionToggle}
            size="sm"
            aria-label={paused ? 'Tiếp tục hiệu ứng đồ họa' : 'Tạm dừng hiệu ứng đồ họa'}
            onClick={() => setPaused((value) => !value)}
          >
            <MotionIcon size={15} aria-hidden />
          </IconButton>
        </div>
      </div>

      <ul className={styles.features} aria-label="Môi trường thực hành">
        {features.map(({ Icon, title, description }) => (
          <li key={title}>
            <span className={styles.featureIcon}>
              <Icon size={21} strokeWidth={1.8} aria-hidden />
            </span>
            <div>
              <h3>{title}</h3>
              <p>{description}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className={styles.disclaimer}>
        Dự án học tập phi lợi nhuận, không liên kết với MathWorks.
      </p>
    </section>
  );
}
