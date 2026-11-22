import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserRole, UserProfile, Language } from '../types';
import { VALID_CREDENTIALS, R4C_SSO_PRESETS } from '../config/credentials';

interface AuthContextType {
  isAuthenticated: boolean;
  currentUser: UserProfile | null;
  activeRole: UserRole;
  language: Language;
  setLanguage: (lang: Language) => void;
  loginWithSSO: (
    ssoId: string,
    department: string,
    designation: string,
    loginType: 'official' | 'citizen',
    password?: string
  ) => Promise<boolean>;
  logout: () => void;
  notification: string | null;
  setNotification: (msg: string | null) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem('r4c_auth_state') === 'true';
  });

  const [activeRole, setActiveRole] = useState<UserRole>(() => {
    return (localStorage.getItem('r4c_auth_role') as UserRole) || 'admin';
  });

  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem('r4c_user_profile');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return null;
      }
    }
    return null;
  });

  const [language, setLanguageState] = useState<Language>(() => {
    return (localStorage.getItem('r4c_lang') as Language) || 'en';
  });

  const [notification, setNotification] = useState<string | null>(null);

  const setLanguage = (lang: Language) => {
    localStorage.setItem('r4c_lang', lang);
    setLanguageState(lang);
  };

  const loginWithSSO = async (
    ssoId: string,
    department: string,
    designation: string,
    loginType: 'official' | 'citizen',
    password?: string
  ): Promise<boolean> => {
    // Artificial verification delay to simulate authentic SSO gateway handshake
    await new Promise((res) => setTimeout(res, 600));

    const trimmedSsoId = ssoId.trim();
    const cred = VALID_CREDENTIALS[trimmedSsoId];

    // If password provided and user matches preset, verify
    if (password && cred && cred.password !== password) {
      throw new Error(
        language === 'hi' 
          ? 'अमान्य क्रेडेंशियल्स! पासवर्ड सही नहीं है।' 
          : 'Invalid credentials! The password entered does not match.'
      );
    }

    const matchedPreset = R4C_SSO_PRESETS.find(p => p.ssoId === trimmedSsoId);
    const role: UserRole = matchedPreset ? matchedPreset.role : (loginType === 'citizen' ? 'citizen' : 'admin');

    const profile: UserProfile = {
      id: `USR-${trimmedSsoId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase()}`,
      role,
      name: cred ? cred.name : `${trimmedSsoId.toUpperCase()} (Officer)`,
      hindiName: matchedPreset?.hindiRoleName || 'अधिकारी',
      designation: designation || matchedPreset?.designation || 'Special Duty Officer',
      badgeNumber: matchedPreset?.badge || `R4C-${trimmedSsoId.slice(0, 6).toUpperCase()}`,
      department: department || matchedPreset?.department || 'RAJASTHAN POLICE & CYBER CELL',
      stationOrCourt: 'Jaipur HQ / State Cyber Command Center',
      jurisdiction: 'State of Rajasthan - Unified Jurisdiction',
      clearanceLevel: role === 'admin' ? 'LEVEL_5_ROOT_ADMIN' : 'LEVEL_3_OPERATIONAL',
      email: `${trimmedSsoId}@rajasthan.gov.in`,
      phone: '+91 141 222 7100',
      ssoId: trimmedSsoId
    };

    setCurrentUser(profile);
    setActiveRole(role);
    setIsAuthenticated(true);

    localStorage.setItem('r4c_auth_state', 'true');
    localStorage.setItem('r4c_auth_role', role);
    localStorage.setItem('r4c_user_profile', JSON.stringify(profile));

    setNotification(
      language === 'hi'
        ? `सफलतापूर्वक लॉगिन: ${profile.name}`
        : `Successfully authenticated: ${profile.name} (${profile.badgeNumber})`
    );

    return true;
  };

  const logout = () => {
    setIsAuthenticated(false);
    setCurrentUser(null);
    localStorage.removeItem('r4c_auth_state');
    localStorage.removeItem('r4c_auth_role');
    localStorage.removeItem('r4c_user_profile');
  };

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated,
        currentUser,
        activeRole,
        language,
        setLanguage,
        loginWithSSO,
        logout,
        notification,
        setNotification
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
export { useAuth as useApp };
