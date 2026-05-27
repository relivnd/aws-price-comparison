import { Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import { comparisons } from './comparisons/registry'

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {comparisons.map((mod) => (
          <Route
            key={mod.id}
            path={mod.path}
            element={
              <Suspense
                fallback={
                  <div className="flex items-center justify-center h-64">
                    <div className="text-gray-400">Loading...</div>
                  </div>
                }
              >
                <mod.component />
              </Suspense>
            }
          />
        ))}
        <Route path="*" element={
          comparisons.length > 0
            ? <Navigate to={comparisons[0].path} replace />
            : <div className="flex items-center justify-center h-64"><div className="text-gray-400">No comparisons available.</div></div>
        } />
      </Route>
    </Routes>
  )
}
