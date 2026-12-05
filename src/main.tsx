import { StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
const App = lazy(() => import('./App.tsx'))
const Portal = lazy(() => import('./Portal.tsx'))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={<div style={{minHeight:'100vh',background:'#F7F3EC'}} aria-label='Carregando'/>}>
    {/^\/(area-do-cliente|cadastro)\/?$/.test(location.pathname) ? <Portal /> : <App />}
  </Suspense>
  </StrictMode>,
)

