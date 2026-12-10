// Vercel Serverless Function: safe read-only proxy for ThePapare Schools Rugby
// fixtures & results page so live sync works in production without CORS errors.

const ALLOWED_PREFIX = 'schoolsrugby/'

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const rawPath = String(req.query.path || 'schoolsrugby/fixtures-results/').replace(/^\/+/, '')
  if (!rawPath.startsWith(ALLOWED_PREFIX) || rawPath.includes('..')) {
    return res.status(400).json({ error: 'Invalid path' })
  }

  try {
    const upstream = await fetch(`https://www.thepapare.com/${rawPath}`, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      },
    })

    if (!upstream.ok) {
      return res.status(upstream.status).send(`Upstream error (${upstream.status})`)
    }

    const html = await upstream.text()
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    res.setHeader('Cache-Control', 's-maxage=120, stale-while-revalidate=300')
    return res.status(200).send(html)
  } catch (err) {
    return res.status(502).json({ error: err?.message || 'Failed to fetch upstream page' })
  }
}
