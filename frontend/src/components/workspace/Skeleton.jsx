export function Spinner({ label = 'Loading...', centered = false }) {
  return (
    <div
      className={centered ? 'ws-spinner-wrap ws-spinner-center' : 'ws-spinner-wrap'}
      role="status"
      aria-live="polite"
    >
      <span className="ws-spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  )
}

export function SkeletonBox({ width = '100%', height = '14px', style = {} }) {
  return <div className="sk-box" style={{ width, height, ...style }} aria-hidden="true" />
}

export function TableSkeleton({ rows = 4, cols = 5 }) {
  return (
    <div className="ws-panel" role="status" aria-label="Loading records">
      <div className="ws-panel-heading">
        <div>
          <SkeletonBox width="160px" height="20px" style={{ marginBottom: '8px' }} />
          <SkeletonBox width="240px" height="12px" />
        </div>
        <SkeletonBox width="140px" height="36px" />
      </div>
      {Array.from({ length: rows }).map((_, rIdx) => (
        <div
          key={rIdx}
          className="sk-table-row"
          style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: cols }).map((__, cIdx) => (
            <SkeletonBox key={cIdx} height="14px" width={cIdx === 0 ? '85%' : '65%'} />
          ))}
        </div>
      ))}
    </div>
  )
}

export function DashboardSkeleton() {
  return (
    <div role="status" aria-label="Loading workspace">
      <div className="sk-metrics">
        {Array.from({ length: 4 }).map((_, i) => (
          <div className="sk-card" key={i}>
            <SkeletonBox width="55%" height="12px" style={{ marginBottom: '12px' }} />
            <SkeletonBox width="40%" height="26px" style={{ marginBottom: '8px' }} />
            <SkeletonBox width="70%" height="11px" />
          </div>
        ))}
      </div>
      <div className="ws-overview-grid">
        <div className="sk-card">
          <SkeletonBox width="45%" height="18px" style={{ marginBottom: '16px' }} />
          {Array.from({ length: 3 }).map((_, i) => (
            <SkeletonBox key={i} height="42px" style={{ marginBottom: '10px' }} />
          ))}
        </div>
        <div className="sk-card">
          <SkeletonBox width="50%" height="18px" style={{ marginBottom: '16px' }} />
          <SkeletonBox height="16px" width="80%" style={{ marginBottom: '10px' }} />
          <SkeletonBox height="14px" width="60%" />
        </div>
      </div>
    </div>
  )
}

export function JobsGridSkeleton({ count = 6 }) {
  return (
    <div className="jobs-grid" role="status" aria-label="Loading jobs">
      {Array.from({ length: count }).map((_, i) => (
        <div className="sk-card" key={i}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px' }}>
            <SkeletonBox width="41px" height="41px" />
            <SkeletonBox width="78px" height="24px" />
          </div>
          <SkeletonBox width="75%" height="18px" style={{ marginBottom: '8px' }} />
          <SkeletonBox width="50%" height="13px" style={{ marginBottom: '16px' }} />
          <SkeletonBox width="90%" height="12px" style={{ marginBottom: '8px' }} />
          <SkeletonBox width="65%" height="12px" style={{ marginBottom: '18px' }} />
          <SkeletonBox width="100%" height="32px" />
        </div>
      ))}
    </div>
  )
}
