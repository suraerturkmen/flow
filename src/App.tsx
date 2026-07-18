import { ConfigBar } from '@/components/config/ConfigBar'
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
        <p className="app-main__placeholder">Typing session placeholder</p>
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
