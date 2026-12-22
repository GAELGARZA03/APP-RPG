import { lazy, StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './index.css'
import { ErrorBoundary } from './ui/ErrorBoundary'

// Maqueta de la app de lanzamiento. En la app normal esta condición es falsa al compilar y su código no se incluye.
const LaunchApp =
  import.meta.env.MODE === 'lanzamiento'
    ? lazy(() => import('./launch/LaunchApp').then((module) => ({ default: module.LaunchApp })))
    : null

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      {LaunchApp ? (
        <Suspense fallback={null}>
          <LaunchApp />
        </Suspense>
      ) : (
        <App />
      )}
    </ErrorBoundary>
  </StrictMode>,
)
