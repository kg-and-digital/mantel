import { createBrowserRouter, Navigate, RouterProvider } from 'react-router'
import { AppShell } from './components/AppShell'
import { RequireAuth } from './components/RequireAuth'
import { SetupGate } from './components/SetupGate'
import { ToastProvider } from './components/Toast'
import { AuthPage } from './pages/AuthPage'
import { ContactDetailPage } from './pages/ContactDetailPage'
import { ContactsPage } from './pages/ContactsPage'
import { EntryDetailPage } from './pages/EntryDetailPage'
import { EntryFormPage } from './pages/EntryFormPage'
import { ItemFormPage } from './pages/ItemFormPage'
import { ItemPage } from './pages/ItemPage'
import { SettingsPage } from './pages/SettingsPage'
import { SetupPage } from './pages/SetupPage'
import { SpaceDetailPage } from './pages/SpaceDetailPage'
import { SpacesPage } from './pages/SpacesPage'
import { TimelinePage } from './pages/TimelinePage'

const router = createBrowserRouter([
  { path: '/login', element: <AuthPage /> },
  {
    path: '/setup',
    element: (
      <RequireAuth>
        <SetupPage />
      </RequireAuth>
    ),
  },
  {
    element: (
      <RequireAuth>
        <SetupGate>
          <AppShell />
        </SetupGate>
      </RequireAuth>
    ),
    children: [
      { path: '/', element: <TimelinePage /> },
      { path: '/entries/new', element: <EntryFormPage /> },
      { path: '/entries/:id', element: <EntryDetailPage /> },
      { path: '/entries/:id/edit', element: <EntryFormPage /> },
      { path: '/contacts', element: <ContactsPage /> },
      { path: '/contacts/:id', element: <ContactDetailPage /> },
      { path: '/settings', element: <SettingsPage /> },
      { path: '/home', element: <Navigate to="/settings" replace /> },
      { path: '/spaces', element: <SpacesPage /> },
      { path: '/spaces/:id', element: <SpaceDetailPage /> },
      { path: '/things/new', element: <ItemFormPage /> },
      { path: '/things/:id', element: <ItemPage /> },
      { path: '/things/:id/edit', element: <ItemFormPage /> },
    ],
  },
  { path: '*', element: <Navigate to="/" replace /> },
])

export default function App() {
  return (
    <ToastProvider>
      <RouterProvider router={router} />
    </ToastProvider>
  )
}
