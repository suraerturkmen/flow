import {
  createContext,
  useContext,
  useMemo,
  useReducer,
  type Dispatch,
  type ReactNode,
} from 'react'
import { createInitialSession, type TestSessionState } from '@/engine'
import { loadSettings, settingsToConfig } from './settings'
import {
  testSessionReducer,
  type TestSessionAction,
} from './testSessionReducer'

export interface TestSessionContextValue {
  state: TestSessionState
  dispatch: Dispatch<TestSessionAction>
}

const TestSessionContext = createContext<TestSessionContextValue | null>(null)

function createSessionFromStorage(): TestSessionState {
  const settings = loadSettings()
  return createInitialSession(settingsToConfig(settings))
}

export function TestSessionProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(
    testSessionReducer,
    undefined,
    createSessionFromStorage,
  )

  const value = useMemo(
    () => ({ state, dispatch }),
    [state, dispatch],
  )

  return (
    <TestSessionContext.Provider value={value}>
      {children}
    </TestSessionContext.Provider>
  )
}

// Hook colocated with provider; separate export is intentional for consumers.
// eslint-disable-next-line react-refresh/only-export-components -- useTestSession pairs with provider
export function useTestSession(): TestSessionContextValue {
  const ctx = useContext(TestSessionContext)
  if (ctx == null) {
    throw new Error('useTestSession must be used within TestSessionProvider')
  }
  return ctx
}
