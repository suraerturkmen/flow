const version = import.meta.env.VITE_APP_VERSION

function App() {
  return (
    <div className="app-shell">
      <header className="app-header">
        <h1 className="app-header__title">Flow</h1>
      </header>

      <main className="app-main">
        <p className="app-main__placeholder">Typing session placeholder</p>
      </main>

      <footer className="app-footer">
        <span>v{version}</span>
      </footer>
    </div>
  )
}

export default App
