import React from 'react';
import { 
  ShieldCheck, 
  LogOut, 
  User, 
  Building2, 
  Award, 
  CheckCircle2, 
  Key, 
  Lock, 
  Radio
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { NyayaVaultLogo } from '../components/NyayaVaultLogo';

export const DashboardView: React.FC = () => {
  const { currentUser, logout, language } = useAuth();

  if (!currentUser) return null;

  return (
    <div className="w-full min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans">
      {/* Top Bar */}
      <header className="bg-[#00283a] border-b border-slate-700 px-6 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <NyayaVaultLogo size={40} className="shrink-0" />
          <div>
            <h1 className="text-base font-black text-white flex items-center gap-2">
              R4C Response & Crime Records Grid
              <span className="text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded font-mono font-bold">
                SSO AUTHENTICATED
              </span>
            </h1>
            <p className="text-xs text-slate-300">
              Government of Rajasthan • DoIT&C Single Sign-On Gateway
            </p>
          </div>
        </div>

        <button
          onClick={logout}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-red-600/20 border border-red-500/40 text-red-300 hover:bg-red-600 hover:text-white text-xs font-bold transition cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{language === 'hi' ? 'लॉगआउट' : 'Logout SSO Session'}</span>
        </button>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-6 space-y-6">
        
        {/* Verification Success Card */}
        <div className="bg-gradient-to-r from-emerald-950/60 to-slate-900 border border-emerald-500/40 rounded-2xl p-6 shadow-xl flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center text-emerald-400">
              <ShieldCheck className="w-7 h-7" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-white">
                  SSO Identity Handshake Verified
                </h2>
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                RajSSO OAuth token validated under TLS 1.3 and SHA3-256 chain integrity.
              </p>
            </div>
          </div>
          <div className="font-mono text-xs bg-slate-800/80 px-3 py-1.5 rounded-lg border border-slate-700 text-slate-300 flex items-center gap-2">
            <Radio className="w-3.5 h-3.5 text-emerald-400 animate-pulse" />
            <span>SESSION: ACTIVE</span>
          </div>
        </div>

        {/* User Profile Details */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Identity Card */}
          <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-6 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-2">
              <User className="w-4 h-4" />
              <span>Officer Profile Details</span>
            </h3>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-700/60">
                <span className="text-slate-400">Officer Name:</span>
                <span className="font-bold text-white">{currentUser.name}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-700/60">
                <span className="text-slate-400">SSO ID:</span>
                <span className="font-mono font-bold text-amber-300">{currentUser.ssoId}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-700/60">
                <span className="text-slate-400">Designation:</span>
                <span className="font-semibold text-slate-200">{currentUser.designation}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-700/60">
                <span className="text-slate-400">Badge Number:</span>
                <span className="font-mono text-emerald-300 font-bold">{currentUser.badgeNumber}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-400">Clearance Level:</span>
                <span className="font-mono text-xs bg-blue-500/20 text-blue-300 border border-blue-400/30 px-2 py-0.5 rounded font-bold">
                  {currentUser.clearanceLevel}
                </span>
              </div>
            </div>
          </div>

          {/* Department Card */}
          <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-6 space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-blue-400 flex items-center gap-2">
              <Building2 className="w-4 h-4" />
              <span>Department & Station Grid</span>
            </h3>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between py-1.5 border-b border-slate-700/60">
                <span className="text-slate-400">Department:</span>
                <span className="font-bold text-white text-right">{currentUser.department}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-700/60">
                <span className="text-slate-400">Station / Court:</span>
                <span className="font-semibold text-slate-200 text-right">{currentUser.stationOrCourt}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-700/60">
                <span className="text-slate-400">Official Email:</span>
                <span className="font-mono text-slate-300">{currentUser.email}</span>
              </div>
              <div className="flex justify-between py-1.5 border-b border-slate-700/60">
                <span className="text-slate-400">Helpline / Phone:</span>
                <span className="font-mono text-slate-300">{currentUser.phone}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-400">Jurisdiction:</span>
                <span className="font-semibold text-amber-200">{currentUser.jurisdiction}</span>
              </div>
            </div>
          </div>

        </div>

        {/* Security Summary Card */}
        <div className="bg-slate-800/40 border border-slate-700/80 rounded-2xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300 uppercase tracking-wide">
            <Lock className="w-4 h-4 text-emerald-400" />
            <span>Cryptographic Chain Audit Record</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono">
            <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-700/60">
              <div className="text-slate-500 text-[10px]">AUTH PROTOCOL</div>
              <div className="font-bold text-emerald-400 mt-0.5">RajSSO OAuth 2.0 / TLS 1.3</div>
            </div>
            <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-700/60">
              <div className="text-slate-500 text-[10px]">BSA COMPLIANCE</div>
              <div className="font-bold text-blue-400 mt-0.5">Section 63 (BSA 2023) Certified</div>
            </div>
            <div className="bg-slate-900/80 p-3 rounded-lg border border-slate-700/60">
              <div className="text-slate-500 text-[10px]">CONSORTIUM ORG</div>
              <div className="font-bold text-amber-400 mt-0.5">CipherCrew SKIT Node #1</div>
            </div>
          </div>
        </div>

      </main>

      {/* Footer */}
      <footer className="bg-[#001d2a] border-t border-slate-800 py-3 px-6 text-center text-xs text-slate-400 font-mono">
        © DoIT&C, Government of Rajasthan • R4C CipherCrew Grid • sso.rajasthan.gov.in
      </footer>
    </div>
  );
};
