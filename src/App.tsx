import React, { useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LoginView } from './views/LoginView';

const AppContent: React.FC = () => {
  const { isAuthenticated, notification, setNotification } = useAuth();

  useEffect(() => {
    if (isAuthenticated) {
      const targetUrl = window.location.port === '4173' ? '/index.html' : 'http://localhost:4173/';
      window.location.href = targetUrl;
    }
  }, [isAuthenticated]);

  if (isAuthenticated) {
    const targetUrl = typeof window !== 'undefined' && window.location.port === '4173' ? '/index.html' : 'http://localhost:4173/';
    return (
      <div className="min-h-screen bg-[#07243b] text-white flex flex-col items-center justify-center p-6 text-center font-sans">
        <div className="w-12 h-12 border-4 border-amber-400 border-t-transparent rounded-full animate-spin mb-4"></div>
        <h2 className="text-xl font-bold text-white">SSO Authenticated Successfully</h2>
        <p className="text-slate-300 text-sm mt-2">Redirecting to TraceGrid Investigation Workspace...</p>
        <a
          href={targetUrl}
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-900 font-bold rounded-xl text-sm transition"
        >
          Click here if not redirected automatically →
        </a>
      </div>
    );
  }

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

      <LoginView />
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
