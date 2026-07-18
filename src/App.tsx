import { ConfigBar } from '@/components/config/ConfigBar'
import { TypingArea } from '@/components/typing/TypingArea'
import { TestSessionProvider } from '@/state'

const version = import.meta.env.VITE_APP_VERSION

function AppShell() {
  return (
    <div className="app-shell">
      <header className="app-header">
        <h1 className="app-header__title">Flow</h1>
      </header>

      <main className="app-main">
        <ConfigBar />
        <TypingArea />
      </main>

      <footer className="app-footer">
        <span>v{version}</span>
      </footer>
    </div>
  )
}

function App() {
  return (
    <TestSessionProvider>
      <AppShell />
    </TestSessionProvider>
  )
}

export default App
