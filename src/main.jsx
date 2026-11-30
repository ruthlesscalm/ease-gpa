import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { ThemeProvider } from './context/ThemeContext.jsx'

const DevSubjectEditorPage = import.meta.env.DEV
  ? lazy(() => import('./dev/SubjectEditorPage.jsx'))
  : null

const isDevSubjectsPage =
  import.meta.env.DEV && window.location.pathname.replace(/\/+$/, '') === '/dev/subjects'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {isDevSubjectsPage && DevSubjectEditorPage ? (
      <ThemeProvider>
        <Suspense fallback={<div className="p-6 text-sm text-muted-foreground">Loading dev editor...</div>}>
          <DevSubjectEditorPage />
        </Suspense>
      </ThemeProvider>
    ) : (
      <ThemeProvider>
        <App />
      </ThemeProvider>
    )}
  </StrictMode>,
)
