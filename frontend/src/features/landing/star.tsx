/** The four points from public/favicon.svg, without the square behind them. */
export function Star({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true" focusable="false">
      <path
        className="fill-marigold"
        d="M24 5l5 14-5 5-5-5zM43 24l-14 5-5-5 5-5zM24 43l-5-14 5-5 5 5zM5 24l14-5 5 5-5 5z"
      />
      <path
        className="fill-marigold-dark"
        d="M24 5l5 14-5 5zM43 24l-14 5-5-5zM24 43l-5-14 5-5zM5 24l14-5 5 5z"
      />
    </svg>
  )
}
