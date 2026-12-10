import { Component } from 'react'

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { hasError: false, message: '' }
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, message: error?.message || 'An unexpected error occurred.' }
  }

  render() {
    if (!this.state.hasError) return this.props.children
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-5 py-20">
        <div className="max-w-md w-full bg-white border border-ink/10 rounded-xl p-6 text-center space-y-4 shadow-sm">
          <h1 className="font-display text-3xl text-pitch">SOMETHING WENT WRONG</h1>
          <p className="text-sm text-ink/70">{this.state.message}</p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="bg-pitch text-cream text-sm font-semibold px-4 py-2 rounded-lg"
            >
              Try again
            </button>
            <a
              href="/"
              className="border border-ink/20 text-sm font-semibold px-4 py-2 rounded-lg hover:bg-ink/5"
            >
              Go home
            </a>
          </div>
        </div>
      </div>
    )
  }
}
