import { Star } from './star'

type WordmarkProps = { reversed?: boolean; compact?: boolean }

/** `compact` shows the mark alone on very narrow screens, keeping the name for screen readers. */
export function Wordmark({ reversed = false, compact = false }: WordmarkProps) {
  return (
    <span className="inline-flex items-center gap-2">
      <span
        className={`grid size-8 shrink-0 place-items-center rounded-control md:size-10 ${reversed ? 'bg-white/10' : 'bg-navy'}`}
      >
        <Star className="size-full" />
      </span>
      <span className={`font-heading leading-none whitespace-nowrap ${compact ? 'max-[24rem]:sr-only' : ''}`}>
        <span
          className={`block text-field font-bold md:text-group ${reversed ? 'text-white' : 'text-navy'}`}
        >
          Northstar{' '}
        </span>
        <span className={`mt-0.5 block text-meta ${reversed ? 'text-white' : 'text-slate'}`}>
          Office Supply
        </span>
      </span>
    </span>
  )
}
