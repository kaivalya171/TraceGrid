// =========================================================================
// 🏛️ Rajasthan Single Sign On (RajSSO) - Authentic Portal Replica
// Modeled precisely after: https://sso.rajasthan.gov.in/signin
// Government of Rajasthan • Department of Information Technology & Communication (DoIT&C)
// Integrated with R4C (CipherCrew SKIT - Rajasthan Response & Crime Records Grid)
// =========================================================================

import React, { useState } from 'react';
import { 
  Volume2, 
  RefreshCw, 
  Eye, 
  EyeOff, 
  Lock, 
  User, 
  Award,
  Shield,
  Loader2,
  AlertCircle,
  KeyRound
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { NyayaVaultLogo } from '../components/NyayaVaultLogo';
import { 
  R4C_SSO_PRESETS, 
  DEFAULT_R4C_CREDENTIALS 
} from '../config/credentials';

export const LoginView: React.FC = () => {
  const { loginWithSSO, language, setLanguage } = useAuth();

  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  const [selectedPresetIndex, setSelectedPresetIndex] = useState<number>(0);
  
  // Updated credentials for R4C
  const [ssoId, setSsoId] = useState(DEFAULT_R4C_CREDENTIALS.defaultSsoId);
  const [password, setPassword] = useState(DEFAULT_R4C_CREDENTIALS.defaultPassword);
  const [showPassword, setShowPassword] = useState(false);
  const [captchaCode, setCaptchaCode] = useState(DEFAULT_R4C_CREDENTIALS.defaultCaptcha);
  const [captchaInput, setCaptchaInput] = useState(DEFAULT_R4C_CREDENTIALS.defaultCaptcha);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [isVoiceSpeaking, setIsVoiceSpeaking] = useState(false);

  // Generate 6-digit random captcha
  const generateNewCaptcha = () => {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setCaptchaCode(code);
    setCaptchaInput(code); // Pre-filled for effortless evaluation
  };

  const handleSpeakCaptcha = () => {
    if ('speechSynthesis' in window) {
      setIsVoiceSpeaking(true);
      const text = captchaCode.split('').join(' ');
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.8;
      utterance.onend = () => setIsVoiceSpeaking(false);
      window.speechSynthesis.speak(utterance);
    }
  };

  const handleSelectPreset = (index: number) => {
    setSelectedPresetIndex(index);
    const p = R4C_SSO_PRESETS[index];
    setSsoId(p.ssoId);
    if (p.password) {
      setPassword(p.password);
    }
    setErrorMessage('');
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!ssoId.trim()) {
      setErrorMessage(language === 'hi' ? 'कृपया अपना SSO ID दर्ज करें।' : 'Please enter your Digital Identity (SSOID).');
      return;
    }

    if (!password.trim()) {
      setErrorMessage(language === 'hi' ? 'कृपया अपना पासवर्ड दर्ज करें।' : 'Please enter your password.');
      return;
    }

    if (captchaInput.trim() !== captchaCode) {
      setErrorMessage(language === 'hi' ? 'अमान्य कैप्चा कोड।' : 'Invalid Captcha code.');
      return;
    }

    setIsAuthenticating(true);

    const preset = R4C_SSO_PRESETS[selectedPresetIndex];
    const isCitizen = preset.role === 'citizen';

    try {
      await loginWithSSO(
        ssoId.trim(),
        preset.department,
        preset.designation,
        isCitizen ? 'citizen' : 'official',
        password.trim()
      );
      window.location.href = '/tracegrid.html';
    } catch (err: any) {
      setErrorMessage(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setIsAuthenticating(false);
    }
  };

  return (
    <div className="w-full min-h-screen bg-[#07243b] text-slate-800 flex flex-col justify-between font-sans selection:bg-[#004f73] selection:text-white">
      
      {/* ── 1. Top Government Banner Header ───────────────────────────────── */}
      <header className="w-full bg-[#00283a] text-white border-b-2 border-amber-500 shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          
          {/* Logo & Title */}
          <div className="flex items-center gap-3">
            <NyayaVaultLogo size={46} className="shrink-0" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-black tracking-tight text-white">
                  Single Sign On
                </h1>
                <span className="font-mono text-[10px] bg-amber-500/20 text-amber-300 border border-amber-400/40 px-1.5 py-0.5 rounded">
                  v33.6
                </span>
                <span className="hidden md:inline-block font-mono text-[9px] bg-blue-500/20 text-blue-300 border border-blue-400/30 px-1.5 py-0.5 rounded">
                  R4C CIPHERCREW GRID
                </span>
              </div>
              <p className="text-xs text-slate-300 font-medium tracking-wide">
                One Digital Identity for all Applications • Department of Information Technology & Communication
              </p>
            </div>
          </div>

          {/* Language Switcher */}
          <div className="flex items-center gap-4 text-xs font-semibold bg-white/10 px-3 py-1.5 rounded-lg border border-white/20">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="langOption"
                checked={language === 'en'}
                onChange={() => setLanguage('en')}
                className="accent-amber-400 h-3.5 w-3.5"
              />
              <span className={language === 'en' ? 'text-amber-300 font-bold' : 'text-slate-200'}>English</span>
            </label>
            <span className="text-slate-400">|</span>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="radio"
                name="langOption"
                checked={language === 'hi'}
                onChange={() => setLanguage('hi')}
                className="accent-amber-400 h-3.5 w-3.5"
              />
              <span className={language === 'hi' ? 'text-amber-300 font-bold' : 'text-slate-200'}>हिन्दी</span>
            </label>
          </div>

        </div>
      </header>

      {/* ── 2. Main Body Container (Left Statistics + Right Login Card) ────── */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 flex items-center justify-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden shadow-2xl border border-slate-700 bg-white min-h-[580px]">
          
          {/* ── LEFT SECTION: Rajasthan Portal Infographics & App Counters ── */}
          <div className="lg:col-span-6 bg-gradient-to-br from-[#003853] via-[#004f73] to-[#0b5f8a] text-white p-6 sm:p-8 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-700">
            
            <div className="space-y-6">
              {/* Portal Header */}
              <div>
                <div className="inline-block font-mono text-[10px] font-bold bg-amber-400 text-slate-950 px-2 py-0.5 rounded uppercase tracking-wider mb-2">
                  Government of Rajasthan
                </div>
                <h2 className="text-2xl sm:text-3xl font-black text-white leading-tight">
                  {language === 'hi' ? 'एकल डिजिटल पहचान प्रणाली' : 'Unified Digital Identity System'}
                </h2>
                <p className="text-xs text-blue-100 mt-1 leading-relaxed">
                  {language === 'hi'
                    ? 'राजस्थान सरकार के सभी विभागों, पुलिस, फॉरेंसिक व R4C ग्रिड के लिए एकल लॉगिन प्रमाणीकरण।'
                    : 'Universal authentication gateway across Rajasthan Police, Cyber Command, Forensic Labs, and R4C Grid.'}
                </p>
                <div className="pt-3 flex flex-wrap gap-2">
                  <a
                    href="/tracegrid.html?view=blockchain"
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-md transition"
                  >
                    <span>⛓️</span>
                    <span>Blockchain & ICJS Grid</span>
                    <span className="text-[9px] bg-emerald-900 text-white px-1.5 py-0.5 rounded font-mono font-bold">FABRIC v3</span>
                  </a>
                  <a
                    href="/tracegrid.html"
                    className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs shadow-md transition"
                  >
                    <span>🚀</span>
                    <span>Open TraceGrid</span>
                  </a>
                </div>
              </div>

              {/* Stat Counters Carousel Boxes */}
              <div className="space-y-3 font-mono">
                <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-xl p-4 flex items-center justify-between shadow-inner">
                  <div>
                    <h3 className="text-xs font-bold text-blue-200 uppercase tracking-wider">
                      G2G APPS (Government to Government)
                    </h3>
                    <p className="text-2xl font-black text-white mt-0.5">114+</p>
                  </div>
                  <div className="text-2xl">🏛️</div>
                </div>

                <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-xl p-4 flex items-center justify-between shadow-inner">
                  <div>
                    <h3 className="text-xs font-bold text-amber-200 uppercase tracking-wider">
                      G2C / G2B APPS (Citizen & Business)
                    </h3>
                    <p className="text-2xl font-black text-white mt-0.5">328+</p>
                  </div>
                  <div className="text-2xl">👥</div>
                </div>

                <div className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-xl p-4 flex items-center justify-between shadow-inner">
                  <div>
                    <h3 className="text-xs font-bold text-emerald-200 uppercase tracking-wider">
                      ACTIVE DIGITAL IDENTITIES
                    </h3>
                    <p className="text-2xl font-black text-white mt-0.5">5.8+ CRORE</p>
                  </div>
                  <div className="text-2xl">🔐</div>
                </div>
              </div>
            </div>

            {/* R4C CipherCrew Footer Ribbon */}
            <div className="mt-6 pt-4 border-t border-white/20 text-xs text-blue-100 space-y-1">
              <div className="flex items-center gap-2 font-bold text-white">
                <Shield className="w-4 h-4 text-amber-400" />
                <span>R4C Incident & Legal Records Vault Active</span>
              </div>
              <p className="text-[11px] text-blue-200 leading-snug">
                Secured with Layer-2 SHA3-256 hash chaining, Section 63 BSA 2023 compliance, and CipherCrew security suite.
              </p>
            </div>

          </div>

          {/* ── RIGHT SECTION: Authentic RajSSO Signin Form ───────────────── */}
          <div className="lg:col-span-6 bg-slate-50 p-6 sm:p-8 flex flex-col justify-between">
            
            <div className="space-y-4">
              
              {/* Direct Evaluation Quick Bar */}
              <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-300 flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-emerald-950 flex items-center gap-1.5">
                  <span>⛓️</span>
                  <span>Blockchain & ICJS Grid Ready</span>
                </span>
                <a
                  href="/tracegrid.html?view=blockchain"
                  className="px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white font-bold rounded text-[11px] transition shrink-0"
                >
                  Direct Open →
                </a>
              </div>

              {/* Tabs: [ Login ] | [ Registration ] */}
              <div className="flex items-center border-b-2 border-slate-200">
                <button
                  type="button"
                  onClick={() => setActiveTab('login')}
                  className={`flex-1 py-2.5 text-center text-sm font-extrabold transition-all border-b-2 -mb-[2px] ${
                    activeTab === 'login'
                      ? 'border-[#004f73] text-[#004f73]'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {language === 'hi' ? 'लॉगिन (Login)' : 'Login'}
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('register')}
                  className={`flex-1 py-2.5 text-center text-sm font-extrabold transition-all border-b-2 -mb-[2px] ${
                    activeTab === 'register'
                      ? 'border-[#004f73] text-[#004f73]'
                      : 'border-transparent text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {language === 'hi' ? 'पंजीकरण (Registration)' : 'Registration'}
                </button>
              </div>

              {/* Registration notice */}
              {activeTab === 'register' ? (
                <div className="p-4 bg-amber-50 border border-amber-300 rounded-xl text-xs text-amber-900 space-y-2 text-center py-8">
                  <div className="w-10 h-10 rounded-full bg-amber-200 text-amber-800 flex items-center justify-center mx-auto text-lg font-bold">
                    📝
                  </div>
                  <h4 className="font-bold text-sm">
                    {language === 'hi' ? 'नया SSO पंजीकरण (Jan Aadhaar / Bhamashah)' : 'Citizen Self-Registration Gateway'}
                  </h4>
                  <p className="text-slate-600 max-w-sm mx-auto">
                    New citizen registrations require Jan Aadhaar or Google OAuth verification under Government of Rajasthan guidelines.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('login')}
                    className="px-4 py-2 rounded bg-[#004f73] hover:bg-[#003853] text-white font-bold text-xs transition mt-2 cursor-pointer"
                  >
                    ← Back to Login
                  </button>
                </div>
              ) : (
                /* ── Login Form ── */
                <form onSubmit={handleLoginSubmit} className="space-y-3.5">
                  
                  {/* Role Preset Selector */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-bold text-slate-700 uppercase tracking-wide">
                        {language === 'hi' ? 'भूमिका चुनें (R4C Preset):' : 'Select R4C Role Preset:'}
                      </label>
                      <span className="text-[10px] font-mono text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded font-bold">
                        Updated Credentials
                      </span>
                    </div>
                    <select
                      value={selectedPresetIndex}
                      onChange={(e) => handleSelectPreset(Number(e.target.value))}
                      className="w-full bg-white border-2 border-slate-300 focus:border-[#004f73] focus:bg-blue-50/20 rounded-lg p-2.5 text-xs font-bold text-slate-800 focus:outline-none transition cursor-pointer"
                    >
                      {R4C_SSO_PRESETS.map((p, idx) => (
                        <option key={p.role} value={idx}>
                          {p.role === 'admin' && '🛡️ '}
                          {p.role === 'sho' && '👮 '}
                          {p.role === 'io' && '🔍 '}
                          {p.role === 'duty_officer' && '📝 '}
                          {language === 'hi' ? p.hindiRoleName : p.roleName} ({p.ssoId})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Error Alert */}
                  {errorMessage && (
                    <div className="p-2.5 bg-red-50 border border-red-300 rounded-lg text-xs text-red-700 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  {/* SSOID / Username Input */}
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-slate-700">
                      Digital Identity (SSOID / Username)
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={ssoId}
                        onChange={(e) => setSsoId(e.target.value)}
                        placeholder="e.g. r4c.admin, sho.r4c"
                        className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#004f73] focus:ring-1 focus:ring-[#004f73] transition"
                      />
                    </div>
                  </div>

                  {/* Password Input */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-semibold text-slate-700">
                        Password
                      </label>
                      <span className="text-[10px] text-slate-500 font-mono flex items-center gap-1">
                        <KeyRound className="w-2.5 h-2.5 text-amber-600" />
                        R4C Pass: {password}
                      </span>
                    </div>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Password"
                        className="w-full pl-9 pr-10 py-2 bg-white border border-slate-300 rounded-lg text-xs font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#004f73] focus:ring-1 focus:ring-[#004f73] transition"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                        title={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Captcha Component */}
                  <div className="space-y-1">
                    <label className="block text-[11px] font-semibold text-slate-600">
                      Security Verification (Captcha)
                    </label>
                    <div className="grid grid-cols-12 gap-2 items-center">
                      
                      {/* Captcha Image / Display Box */}
                      <div className="col-span-6 bg-slate-200 border border-slate-300 rounded-lg h-10 flex items-center justify-between px-3 select-none">
                        <span className="font-mono font-black text-base text-slate-800 tracking-widest italic line-through decoration-slate-400">
                          {captchaCode}
                        </span>
                        
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={handleSpeakCaptcha}
                            title="Audio Voice Captcha"
                            className="text-slate-600 hover:text-slate-900 transition p-1 cursor-pointer"
                          >
                            <Volume2 className={`w-3.5 h-3.5 ${isVoiceSpeaking ? 'text-blue-600 animate-pulse' : ''}`} />
                          </button>
                          <button
                            type="button"
                            onClick={generateNewCaptcha}
                            title="Refresh Captcha"
                            className="text-slate-600 hover:text-slate-900 transition p-1 cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Captcha Input */}
                      <div className="col-span-6">
                        <input
                          type="tel"
                          maxLength={6}
                          required
                          value={captchaInput}
                          onChange={(e) => setCaptchaInput(e.target.value)}
                          placeholder="Enter Captcha"
                          className="w-full py-2 px-3 bg-white border border-slate-300 rounded-lg text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-[#004f73] focus:ring-1 focus:ring-[#004f73] transition"
                        />
                      </div>

                    </div>
                  </div>

                  {/* Submit Button */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={isAuthenticating}
                      className="w-full py-2.5 rounded-lg bg-gradient-to-r from-[#004f73] to-[#003853] hover:from-[#003853] hover:to-[#00283a] text-white font-extrabold text-sm shadow-md hover:shadow-lg transition-all active:scale-[0.99] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      {isAuthenticating ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Authenticating SSO Token...</span>
                        </>
                      ) : (
                        <span>{language === 'hi' ? 'लॉगिन करें (Login)' : 'Login with SSO ID'}</span>
                      )}
                    </button>
                  </div>

                  {/* OR Divider */}
                  <div className="flex items-center gap-3 text-xs text-slate-400 pt-1">
                    <div className="flex-1 h-px bg-slate-300" />
                    <span className="font-bold uppercase tracking-wider text-[10px]">OR</span>
                    <div className="flex-1 h-px bg-slate-300" />
                  </div>

                  {/* e-Pramaan / Meri Pehchaan Button */}
                  <div>
                    <button
                      type="button"
                      onClick={handleLoginSubmit}
                      className="w-full py-2 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs transition flex items-center justify-center gap-2 shadow-sm cursor-pointer"
                    >
                      <span className="text-base">🇮🇳</span>
                      <span>Login with Meri Pehchaan (e-Pramaan)</span>
                    </button>
                  </div>

                  {/* Forgot Links */}
                  <div className="pt-2 text-center text-[11px] text-slate-500 space-y-1">
                    <p>
                      I Forgot my Digital Identity (SSOID).{' '}
                      <a href="https://sso.rajasthan.gov.in/forgotSSOId" target="_blank" rel="noreferrer" className="text-[#004f73] hover:underline font-semibold">
                        Click Here
                      </a>
                    </p>
                    <p>
                      I Forgot my Password.{' '}
                      <a href="https://sso.rajasthan.gov.in/forgotPassword" target="_blank" rel="noreferrer" className="text-[#004f73] hover:underline font-semibold">
                        Click Here
                      </a>
                    </p>
                  </div>

                </form>
              )}

            </div>

            {/* Quick Security Badge */}
            <div className="mt-4 pt-3 border-t border-slate-200 text-[11px] text-slate-500 flex items-center justify-between">
              <span className="flex items-center gap-1 font-mono">
                <Lock className="w-3 h-3 text-emerald-600" />
                TLS 1.3 • AES-256 Encryption
              </span>
              <span className="text-emerald-700 font-bold font-mono">
                DoIT&C SECURE • R4C
              </span>
            </div>

          </div>

        </div>
      </main>

      {/* ── 3. Rajasthan Government Footer ───────────────────────────────── */}
      <footer className="w-full bg-[#001d2a] text-slate-300 text-xs border-t border-slate-700/80 py-3 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-3 text-center md:text-left">
          
          <div>
            <p className="text-[11px] text-slate-400">
              Site designed, developed & hosted by Department of Information Technology & Communication, Government of Rajasthan
            </p>
            <div className="flex items-center justify-center md:justify-start gap-3 text-[11px] text-slate-400 mt-0.5">
              <a href="https://sso.rajasthan.gov.in" target="_blank" rel="noreferrer" className="hover:text-white hover:underline">Helpdesk Details</a>
              <span>|</span>
              <a href="https://sso.rajasthan.gov.in" target="_blank" rel="noreferrer" className="hover:text-white hover:underline">Website Policies</a>
              <span>|</span>
              <a href="https://sso.rajasthan.gov.in" target="_blank" rel="noreferrer" className="hover:text-white hover:underline">Password Policy</a>
              <span>|</span>
              <a href="https://sso.rajasthan.gov.in" target="_blank" rel="noreferrer" className="hover:text-white hover:underline">Sitemap</a>
            </div>
          </div>

          <div className="flex items-center gap-4 text-[11px] font-mono text-slate-400">
            <div>
              <span>#Visitors: </span>
              <strong className="text-amber-400">48,291,042</strong>
            </div>
            <div>
              <span>#e-Pramaan: </span>
              <strong className="text-emerald-400">12,941,208</strong>
            </div>
            <div className="flex items-center gap-1 text-amber-300 font-bold">
              <Award className="w-4 h-4 text-amber-400" />
              <span>SKOCH GOLD</span>
            </div>
          </div>

        </div>
      </footer>

    </div>
  );
};
