import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { registerSW } from 'virtual:pwa-register'
import { BrowserRouter } from 'react-router-dom'

import { AppProvider } from './context/AppContext.jsx'
import { NotificationsProvider } from './context/NotificationsContext.jsx'
import { DataProvider } from './context/DataContext.jsx'
import { ActionsProvider } from './context/ActionsContext.jsx'
import { ToastProvider } from './components/Toast.jsx'

registerSW({ immediate: true, onRegisterError(error) { console.error('SW registration error', error) } })

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <BrowserRouter>
            <AppProvider>
                <ToastProvider>
                    <NotificationsProvider>
                        <DataProvider>
                            <ActionsProvider>
                                <App />
                            </ActionsProvider>
                        </DataProvider>
                    </NotificationsProvider>
                </ToastProvider>
            </AppProvider>
        </BrowserRouter>
    </React.StrictMode>,
)
