function ProgressBar({ value = 0, max = 100, label = '' }) {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100)

  return (
    <div className="progress-bar-wrapper" style={{ marginBottom: '16px' }}>
      {label && <div className="progress-bar-label">{label}</div>}
      <div className="progress-bar-track">
        <div
          className="progress-bar-fill"
          style={{ width: `${percentage}%` }}
          role="progressbar"
          aria-valuenow={value}
          aria-valuemin={0}
          aria-valuemax={max}
        />
      </div>
      <div className="progress-bar-text">{Math.round(percentage)}%</div>
    </div>
  )
}

export default ProgressBar