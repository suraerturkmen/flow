import { ConfigBar } from '@/components/config/ConfigBar'
import { ResultsScreen } from '@/components/results/ResultsScreen'
import { TypingArea } from '@/components/typing/TypingArea'
import { useHotkeys } from '@/hooks/useHotkeys'
import { TestSessionProvider, useTestSession } from '@/state'

const version = import.meta.env.VITE_APP_VERSION

function FooterHelp() {
  return (
    <p className="app-footer__help" aria-label="Keyboard shortcuts">
      <span className="visually-hidden">Keyboard shortcuts: </span>
      <kbd>esc</kbd>
      <span> restart</span>
      <span aria-hidden="true"> · </span>
      <kbd>enter</kbd>
      <span> next</span>
      <span aria-hidden="true"> · </span>
      <kbd>1</kbd>
      <kbd>2</kbd>
      <kbd>3</kbd>
      <span> duration</span>
    </p>
  )
}

function AppShell() {
  useHotkeys()
  const { state } = useTestSession()
  const finished = state.status === 'finished'

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1 className="app-header__title">Flow</h1>
      </header>

      <main className="app-main">
        <ConfigBar />
        {finished ? <ResultsScreen /> : <TypingArea />}
      </main>

      <footer className="app-footer">
        <FooterHelp />
        <span className="app-footer__version">v{version}</span>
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
