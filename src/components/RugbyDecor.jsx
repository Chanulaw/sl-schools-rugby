import { motion } from 'framer-motion'

// Stylized stitched rugby ball icon (used in Navbar logo and accents).
export function RugbyBall({ className = 'w-6 h-6' }) {
  return (
    <svg viewBox="0 0 40 28" fill="none" className={className} aria-hidden="true">
      <ellipse cx="20" cy="14" rx="18" ry="11.5" fill="currentColor" opacity="0.16" />
      <path
        d="M3 14C7.5 5.5 32.5 5.5 37 14C32.5 22.5 7.5 22.5 3 14Z"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* End stripes */}
      <path d="M9.5 8.5C8 11.8 8 16.2 9.5 19.5" stroke="#E3B94F" strokeWidth="2" strokeLinecap="round" />
      <path d="M30.5 8.5C32 11.8 32 16.2 30.5 19.5" stroke="#E3B94F" strokeWidth="2" strokeLinecap="round" />
      {/* Center seam + laces */}
      <path d="M13 14H27" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M16.5 11.5V16.5M20 11.2V16.8M23.5 11.5V16.5" stroke="#E3B94F" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  )
}

// Animated rugby pitch chalk lines + H-posts + conversion kick arc behind Hero.
export function PitchBackdrop() {
  return (
    <svg
      viewBox="0 0 1200 440"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 w-full h-full opacity-35"
      aria-hidden="true"
    >
      {/* Try line & 22m dashed line */}
      <motion.line
        x1="0" y1="365" x2="1200" y2="365"
        stroke="#F4F0E4" strokeOpacity="0.22" strokeWidth="1.5"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }}
        transition={{ duration: 1.1, ease: 'easeOut' }}
      />
      <motion.line
        x1="0" y1="295" x2="1200" y2="295"
        stroke="#F4F0E4" strokeOpacity="0.14" strokeWidth="1.5" strokeDasharray="12 10"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }}
        transition={{ duration: 1.3, delay: 0.15, ease: 'easeOut' }}
      />

      {/* Rugby H-posts silhouette on the right */}
      <motion.path
        d="M995 365V90 M1085 365V90 M995 225H1085"
        stroke="#E3B94F" strokeOpacity="0.45" strokeWidth="3" strokeLinecap="round"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }}
        transition={{ duration: 1.2, delay: 0.25, ease: 'easeOut' }}
      />

      {/* Conversion kick trajectory arc sailing through the uprights */}
      <motion.path
        d="M520 355 Q 810 40 1040 155"
        stroke="#E3B94F" strokeOpacity="0.6" strokeWidth="2" strokeDasharray="6 8" strokeLinecap="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 0.7 }}
        transition={{ duration: 1.5, delay: 0.45, ease: 'easeInOut' }}
      />

      {/* Subtle glowing ball at the peak of the kick */}
      <motion.g
        initial={{ opacity: 0, scale: 0.4, x: 520, y: 355 }}
        animate={{
          opacity: [0, 1, 1, 0],
          scale: [0.6, 1, 0.9, 0.7],
          x: [520, 790, 1040, 1110],
          y: [355, 130, 155, 195],
        }}
        transition={{ duration: 3.4, delay: 0.6, repeat: Infinity, repeatDelay: 4.5, ease: 'easeInOut' }}
      >
        <ellipse cx="0" cy="0" rx="9" ry="5.5" fill="#E3B94F" transform="rotate(-18)" />
        <line x1="-4" y1="0" x2="4" y2="0" stroke="#173A2E" strokeWidth="1.2" transform="rotate(-18)" />
      </motion.g>
    </svg>
  )
}

// Pulsing stadium live dot with expanding radar ring.
export function LivePulseDot() {
  return (
    <span className="relative flex h-2.5 w-2.5 shrink-0">
      <span className="live-ring absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75" />
      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500" />
    </span>
  )
}
