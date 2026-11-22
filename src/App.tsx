import React from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoginView } from './views/LoginView';
import { DashboardView } from './views/DashboardView';

const AppContent: React.FC = () => {
  const { isAuthenticated, notification, setNotification } = useAuth();

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans">
      {/* Toast Notification */}
      {notification && (
        <div className="fixed top-4 right-4 z-50 bg-emerald-700 text-white text-xs font-bold px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 border border-emerald-500 animate-in fade-in slide-in-from-top-2">
          <span>{notification}</span>
          <button
            onClick={() => setNotification(null)}
            className="text-white/80 hover:text-white cursor-pointer font-black text-sm"
          >
            ✕
          </button>
        </div>
      )}

      {isAuthenticated ? <DashboardView /> : <LoginView />}
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
