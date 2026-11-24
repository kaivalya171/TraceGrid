import React, { useEffect } from 'react';

export const DashboardView: React.FC = () => {
  useEffect(() => {
    const targetUrl = window.location.port === '4173' ? '/index.html' : 'http://localhost:4173/';
    window.location.href = targetUrl;
  }, []);

  const targetUrl = typeof window !== 'undefined' && window.location.port === '4173' ? '/index.html' : 'http://localhost:4173/';

  return (
    <div className="w-full min-h-screen bg-[#07243b] text-white flex flex-col items-center justify-center p-6 text-center font-sans">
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
};
