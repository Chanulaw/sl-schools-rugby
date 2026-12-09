import { initials } from '../pages/Players.jsx'

const SIZES = {
  xs: 'w-5 h-5 text-[9px] rounded',
  sm: 'w-7 h-7 text-[11px] rounded-md',
  md: 'w-9 h-9 text-xs rounded-lg',
  lg: 'w-12 h-12 text-base rounded-xl',
}

// Reusable school crest (uploaded image or coloured monogram shield).
export default function SchoolBadge({ school, name, size = 'sm', className = '' }) {
  const label = school?.name || name || '?'
  const bg = school?.color || '#173A2E'
  const crest = school?.crest

  return (
    <span
      className={`inline-flex items-center justify-center overflow-hidden shrink-0 font-display text-cream shadow-sm border border-black/10 ${SIZES[size] || SIZES.sm} ${className}`}
      style={{ backgroundColor: bg }}
      aria-hidden="true"
    >
      {crest ? (
        <img src={crest} alt="" className="w-full h-full object-cover" />
      ) : (
        initials(label)
      )}
    </span>
  )
}
