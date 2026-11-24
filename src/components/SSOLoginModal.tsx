// =========================================================================
// 🔐 SSOLoginModal - Mock Rajasthan SSO Modal (R4C Demo)
// Simulates sso.rajasthan.gov.in for offline/demo authentication
// =========================================================================

import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  ShieldCheck,
  Eye,
  EyeOff,
  AlertCircle,
  Loader2,
  ExternalLink,
  Lock,
  User,
  Building2,
  ChevronDown,
} from 'lucide-react';
import { NyayaVaultLogo } from './NyayaVaultLogo';
import { VALID_CREDENTIALS } from '../config/credentials';

export type SSOLoginType = 'official' | 'citizen';

interface SSOLoginModalProps {
  isOpen: boolean;
  loginType: SSOLoginType;
  onClose: () => void;
  onSuccess: (ssoId: string, department: string, designation: string, loginType: SSOLoginType) => Promise<void>;
  language: 'en' | 'hi';
}

const OFFICIAL_DEPARTMENTS = [
  { value: 'RAJASTHAN POLICE & CYBER CELL', label: 'Rajasthan Police & Cyber Cell', emoji: '🚔' },
  { value: 'RAJASTHAN JUDICIARY', label: 'Rajasthan Judiciary / न्यायपालिका', emoji: '⚖️' },
  { value: 'RAJASTHAN FORENSIC SCIENCE LABORATORY (RFSL)', label: 'Forensic Science Lab (RFSL)', emoji: '🔬' },
  { value: 'PROSECUTION DEPARTMENT RAJASTHAN', label: 'Prosecution Department', emoji: '📋' },
  { value: 'R4C / CIPHERCREW ADMIN', label: 'R4C Cyber Operations Administrator', emoji: '🏛️' },
];

export const SSOLoginModal: React.FC<SSOLoginModalProps> = ({
  isOpen,
  loginType,
  onClose,
  onSuccess,
  language,
}) => {
  const [ssoId, setSsoId] = useState('r4c.admin');
  const [password, setPassword] = useState('R4C@CipherCrew2026');
  const [showPassword, setShowPassword] = useState(false);
  const [department, setDepartment] = useState(OFFICIAL_DEPARTMENTS[0].value);
  const [designation, setDesignation] = useState('Cyber Operations Lead');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      if (loginType === 'citizen') {
        setSsoId('citizen.r4c');
        setPassword('Citizen@2026');
      } else {
        setSsoId('r4c.admin');
        setPassword('R4C@CipherCrew2026');
      }
      setError('');
      setShowPassword(false);
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen, loginType]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!ssoId.trim()) {
      setError(language === 'hi' ? 'कृपया अपना SSO ID दर्ज करें।' : 'Please enter your SSO ID.');
      return;
    }
    if (!password.trim()) {
      setError(language === 'hi' ? 'कृपया अपना पासवर्ड दर्ज करें।' : 'Please enter your password.');
      return;
    }

    const trimmedSsoId = ssoId.trim();
    const cred = VALID_CREDENTIALS[trimmedSsoId];
    if (cred && cred.password !== password.trim()) {
      setError(language === 'hi' ? 'अमान्य पासवर्ड।' : 'Invalid password for this SSO ID.');
      return;
    }

    setIsLoading(true);
    try {
      await onSuccess(trimmedSsoId, department, designation, loginType);
      const targetUrl = window.location.port === '4173' ? '/index.html' : 'http://localhost:4173/';
      window.location.href = targetUrl;
      onClose();
    } catch (err: any) {
      setError(err.message || (language === 'hi' ? 'प्रमाणीकरण विफल।' : 'Authentication failed.'));
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="relative bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden border border-slate-200">

        {/* ── Rajasthan Govt Header ─────────────────────────────────────── */}
        <div className="bg-[#003087] text-white px-5 py-4">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <NyayaVaultLogo size={42} className="shrink-0" />
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
                  Government of Rajasthan - DoIT&C
                </div>
                <div className="text-base font-extrabold leading-tight text-white">
                  राजस्थान एकल लॉगिन (SSO) • R4C
                </div>
                <div className="text-[11px] text-blue-200 mt-0.5">
                  Single Sign-On Portal
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="text-white/60 hover:text-white transition mt-0.5 cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="mt-3 flex items-center gap-2 bg-white/10 rounded-lg px-3 py-1.5 text-[11px] font-mono text-blue-100">
            <Lock className="w-3 h-3 text-emerald-300 shrink-0" />
            <span className="truncate">sso.rajasthan.gov.in</span>
            <span className="ml-auto text-[10px] bg-emerald-600/70 text-white px-1.5 py-0.5 rounded font-sans font-bold shrink-0">
              🔒 HTTPS
            </span>
          </div>
        </div>

        <div className="h-1 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-400" />

        <div className="px-5 pt-4 pb-0 flex items-center gap-2">
          <span className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border ${
            loginType === 'official'
              ? 'bg-blue-50 text-[#003087] border-blue-300'
              : 'bg-emerald-50 text-emerald-800 border-emerald-300'
          }`}>
            {loginType === 'official'
              ? (language === 'hi' ? '🔐 आधिकारिक लॉगिन (R4C)' : '🔐 Official Login (R4C)')
              : (language === 'hi' ? '🌐 नागरिक लॉगिन (R4C)' : '🌐 Citizen / Public Login (R4C)')}
          </span>
          <span className="ml-auto text-[10px] bg-amber-100 text-amber-800 border border-amber-300 px-2 py-0.5 rounded font-bold uppercase tracking-wide">
            Demo Mode
          </span>
        </div>

        <form onSubmit={handleSubmit} className="px-5 py-4 space-y-3.5">
          {error && (
            <div className="flex items-center gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-slate-500" />
              SSO ID (R4C)
            </label>
            <input
              ref={inputRef}
              type="text"
              required
              value={ssoId}
              onChange={(e) => { setSsoId(e.target.value); setError(''); }}
              placeholder={loginType === 'official' ? 'e.g. r4c.admin, sho.r4c' : 'e.g. citizen.r4c'}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-900 font-mono focus:border-[#003087] focus:ring-1 focus:ring-[#003087] focus:outline-none transition"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-slate-500" />
                Password
              </span>
              <span className="text-[10px] text-slate-400 font-mono">R4C@CipherCrew2026</span>
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(''); }}
                placeholder="••••••••"
                className="w-full px-3 py-2 pr-9 border border-slate-300 rounded-lg text-sm text-slate-900 font-mono focus:border-[#003087] focus:ring-1 focus:ring-[#003087] focus:outline-none transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword(v => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {loginType === 'official' && (
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-slate-500" />
                Department
              </label>
              <div className="relative">
                <select
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full appearance-none px-3 py-2 pr-8 border border-slate-300 rounded-lg text-sm text-slate-900 focus:border-[#003087] focus:ring-1 focus:ring-[#003087] focus:outline-none transition bg-white"
                >
                  {OFFICIAL_DEPARTMENTS.map(d => (
                    <option key={d.value} value={d.value}>
                      {d.emoji} {d.label}
                    </option>
                  ))}
                </select>
                <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2.5 bg-[#003087] hover:bg-[#00256b] disabled:opacity-50 text-white font-bold text-sm rounded-lg transition flex items-center justify-center gap-2 shadow-sm cursor-pointer"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Authenticating...</span>
              </>
            ) : (
              <>
                <ShieldCheck className="w-4 h-4" />
                <span>Login with SSO ID</span>
              </>
            )}
          </button>
        </form>

        <div className="bg-slate-50 border-t border-slate-200 px-5 py-2.5 text-[10px] text-slate-400 text-center font-mono">
          © DoIT&C, Government of Rajasthan • sso.rajasthan.gov.in • Secured with R4C
        </div>
      </div>
    </div>
  );
};
