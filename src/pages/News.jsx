import { getNews } from '../lib/store.js'
import { useLiveData } from '../lib/useLiveData.js'

export default function News() {
  const news = useLiveData(getNews)
  const sorted = [...news].sort((a, b) => new Date(b.date) - new Date(a.date))

  return (
    <div className="max-w-3xl mx-auto px-5 py-16">
      <h1 className="font-display text-4xl mb-10">NEWS</h1>
      <div className="space-y-8">
        {sorted.map((item) => (
          <article key={item.id} className="border-b border-ink/10 pb-8">
            <p className="text-xs text-ink/50 mb-2">{item.date}</p>
            <h2 className="font-semibold text-xl mb-2">{item.title}</h2>
            <p className="text-ink/70">{item.summary}</p>
          </article>
        ))}
        {sorted.length === 0 && <p className="text-ink/50">No news posted yet.</p>}
      </div>
    </div>
  )
}
