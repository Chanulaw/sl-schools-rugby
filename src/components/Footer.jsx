export default function Footer() {
  return (
    <footer className="bg-pitch-dark text-cream/70 mt-20">
      <div className="max-w-6xl mx-auto px-5 py-8 text-sm flex flex-col md:flex-row justify-between gap-2">
        <p>&copy; {new Date().getFullYear()} SL Schools Rugby League. Built for the schools game.</p>
        <p>Scores and standings update automatically as they're entered by admins.</p>
      </div>
    </footer>
  )
}
