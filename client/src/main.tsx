import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { motionCapabilities } from './core/motion'
import { initSavedTheme } from './core/store/theme.store'
import { initSavedUiPrefs } from './core/store/ui-prefs.store'
import './theme.css'

initSavedTheme()
initSavedUiPrefs()
motionCapabilities.enableScrollPauseGuard()

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 10 * 60_000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
)
