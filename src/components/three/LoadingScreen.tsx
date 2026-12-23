export function LoadingScreen({ label = 'Preparing 3D view…' }: { label?: string }) {
  return (
    <div className="scene-loader" role="status" aria-live="polite">
      <span className="scene-loader-dot" aria-hidden="true" />
      <span>{label}</span>
    </div>
  )
}
