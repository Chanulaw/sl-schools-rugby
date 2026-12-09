import { initials } from '../pages/Players.jsx'

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null)
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function drawBadge(ctx, cx, cy, size, color, label, img) {
  ctx.save()
  roundRect(ctx, cx - size / 2, cy - size / 2, size, size, 24)
  ctx.fillStyle = color || '#173A2E'
  ctx.fill()
  ctx.lineWidth = 4
  ctx.strokeStyle = 'rgba(244, 240, 228, 0.85)'
  ctx.stroke()

  if (img) {
    ctx.clip()
    ctx.drawImage(img, cx - size / 2, cy - size / 2, size, size)
  } else {
    ctx.fillStyle = '#F4F0E4'
    ctx.font = 'bold 46px Anton, Impact, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(initials(label), cx, cy + 3)
  }
  ctx.restore()
}

// Generates a 1200x675 HD PNG scorecard and triggers a download.
export async function downloadScorecardPng({ match, schoolA, schoolB, tournamentLabel, meta }) {
  const W = 1200
  const H = 675
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')

  const colorA = schoolA?.color || '#173A2E'
  const colorB = schoolB?.color || '#173A2E'

  // Background stadium pitch gradient
  const bg = ctx.createLinearGradient(0, 0, W, H)
  bg.addColorStop(0, '#0E251D')
  bg.addColorStop(0.5, '#173A2E')
  bg.addColorStop(1, '#0E251D')
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, H)

  // Mowed turf stripes
  ctx.fillStyle = 'rgba(255,255,255,0.03)'
  for (let x = 0; x < W; x += 120) {
    ctx.fillRect(x, 0, 60, H)
  }

  // Dual team colour top & bottom bars
  ctx.fillStyle = colorA
  ctx.fillRect(0, 0, W / 2, 10)
  ctx.fillStyle = colorB
  ctx.fillRect(W / 2, 0, W / 2, 10)

  // Tournament header
  ctx.fillStyle = '#E3B94F'
  ctx.font = 'bold 24px Inter, Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText((tournamentLabel || 'SL SCHOOLS RUGBY').toUpperCase(), W / 2, 68)

  if (meta) {
    ctx.fillStyle = 'rgba(244, 240, 228, 0.7)'
    ctx.font = '600 18px Inter, Arial, sans-serif'
    ctx.fillText(meta, W / 2, 100)
  }

  // Status pill
  const statusText =
    match.status === 'live'
      ? `LIVE · ${match.minute}'`
      : match.status === 'finished'
        ? 'FULL TIME'
        : match.kickoff || 'UPCOMING'
  roundRect(ctx, W / 2 - 95, 126, 190, 38, 19)
  ctx.fillStyle = match.status === 'live' ? '#DC2626' : '#C99A2E'
  ctx.fill()
  ctx.fillStyle = match.status === 'live' ? '#FFFFFF' : '#1A1A18'
  ctx.font = 'bold 17px Inter, Arial, sans-serif'
  ctx.textBaseline = 'middle'
  ctx.fillText(statusText, W / 2, 145)

  // Load crests in parallel (falls back cleanly if CORS blocks external image)
  const [imgA, imgB] = await Promise.all([loadImage(schoolA?.crest), loadImage(schoolB?.crest)])

  // Team Badges
  drawBadge(ctx, 250, 295, 136, colorA, match.teamA, imgA)
  drawBadge(ctx, W - 250, 295, 136, colorB, match.teamB, imgB)

  // Team Names
  ctx.fillStyle = '#F4F0E4'
  ctx.font = 'bold 30px Inter, Arial, sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'alphabetic'
  ctx.fillText(match.teamA, 250, 415, 360)
  ctx.fillText(match.teamB, W - 250, 415, 360)

  // Scoreboard
  ctx.fillStyle = '#F4F0E4'
  ctx.font = 'bold 124px Anton, Impact, sans-serif'
  ctx.textBaseline = 'middle'
  const scoreStr = match.status === 'upcoming' ? 'VS' : `${match.scoreA}  –  ${match.scoreB}`
  ctx.fillText(scoreStr, W / 2, 310)

  // Try scorers summary (if events exist)
  const events = Array.isArray(match.events) ? match.events : []
  const triesA = events.filter((e) => e.team === 'A' && e.type === 'try')
  const triesB = events.filter((e) => e.team === 'B' && e.type === 'try')
  if (triesA.length > 0 || triesB.length > 0) {
    ctx.fillStyle = 'rgba(244, 240, 228, 0.72)'
    ctx.font = '500 17px Inter, Arial, sans-serif'
    const fmt = (list) => list.slice(0, 3).map((e) => `${e.player || 'Try'} ${e.minute}'`).join(' · ')
    if (triesA.length) ctx.fillText(`Tries: ${fmt(triesA)}`, 250, 456, 390)
    if (triesB.length) ctx.fillText(`Tries: ${fmt(triesB)}`, W - 250, 456, 390)
  }

  // Gold yard-line rule + footer watermark
  ctx.strokeStyle = '#C99A2E'
  ctx.lineWidth = 3
  ctx.setLineDash([16, 12])
  ctx.beginPath()
  ctx.moveTo(80, H - 86)
  ctx.lineTo(W - 80, H - 86)
  ctx.stroke()
  ctx.setLineDash([])

  ctx.fillStyle = 'rgba(244, 240, 228, 0.85)'
  ctx.font = 'bold 22px Anton, Impact, sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('SL SCHOOLS RUGBY', W / 2, H - 42)

  const slug = `${match.teamA}-vs-${match.teamB}`.toLowerCase().replace(/[^a-z0-9]+/g, '-')
  const url = canvas.toDataURL('image/png')
  const a = document.createElement('a')
  a.href = url
  a.download = `scorecard-${slug}.png`
  document.body.appendChild(a)
  a.click()
  a.remove()
}

export function formatShareText({ match, tournamentLabel, meta }) {
  const status =
    match.status === 'live'
      ? `LIVE (${match.minute}')`
      : match.status === 'finished'
        ? 'FULL TIME'
        : `UPCOMING${match.kickoff ? ` · ${match.kickoff}` : ''}`

  const scoreLine =
    match.status === 'upcoming'
      ? `${match.teamA} vs ${match.teamB}`
      : `${match.teamA} ${match.scoreA} – ${match.scoreB} ${match.teamB}`

  const lines = [
    `🏉 ${tournamentLabel || 'SL Schools Rugby'}`,
    `${status}: ${scoreLine}`,
  ]
  if (meta) lines.push(`📍 ${meta}`)
  return lines.join('\n')
}
