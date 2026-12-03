import { Skeleton } from './Feedback';

export function RouteFallback() {
  return (
    <div className="route-fallback" role="status" aria-live="polite" aria-busy="true">
      <span className="sr-only">Đang tải trang...</span>
      <Skeleton className="route-fallback-bar" />
      <div className="route-fallback-columns">
        <div className="route-fallback-panel">
          <Skeleton className="route-fallback-heading" />
          <Skeleton />
          <Skeleton />
          <Skeleton className="route-fallback-heading" />
        </div>
        <div className="route-fallback-panel">
          <Skeleton className="route-fallback-editor" />
          <Skeleton className="route-fallback-console" />
        </div>
      </div>
    </div>
  );
}
