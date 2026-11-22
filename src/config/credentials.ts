import React from 'react';
import { 
  Shield, 
  Briefcase, 
  BookOpen, 
  Microscope, 
  Scale, 
  Building2, 
  User 
} from 'lucide-react';
import { DepartmentPreset } from '../types';

/**
 * 🔐 R4C - CIPHERCREW AUTHENTICATION CREDENTIALS & PRESETS
 * Replaced NyayaVault credentials with updated R4C credentials
 */

export const DEFAULT_R4C_CREDENTIALS = {
  defaultSsoId: 'r4c.admin',
  defaultPassword: 'R4C@CipherCrew2026',
  defaultCaptcha: '639256',
};

export const R4C_SSO_PRESETS: DepartmentPreset[] = [
  {
    role: 'admin',
    ssoId: 'r4c.admin',
    password: 'R4C@CipherCrew2026',
    roleName: 'R4C System & Crime Response Administrator',
    hindiRoleName: 'आर4सी सिस्टम व अपराध नियंत्रण प्रशासक',
    department: 'RAJASTHAN POLICE & CYBER CELL',
    designation: 'Cyber Security Operations Lead',
    icon: Shield,
    badge: 'R4C-CC-ADMIN-01'
  },
  {
    role: 'sho',
    ssoId: 'sho.r4c',
    password: 'R4CPolice@2026',
    roleName: 'Station House Officer (SHO)',
    hindiRoleName: 'थाना प्रभारी (एसएचओ)',
    department: 'RAJASTHAN POLICE',
    designation: 'Inspector / SHO (Cyber & Special Ops)',
    icon: Shield,
    badge: 'RJ-R4C-SHO-101'
  },
  {
    role: 'io',
    ssoId: 'io.r4c',
    password: 'R4CInvestigate@2026',
    roleName: 'Investigating Officer (IO)',
    hindiRoleName: 'जांच अधिकारी (आईओ)',
    department: 'RAJASTHAN POLICE',
    designation: 'Sub-Inspector (SI) / Case Lead',
    icon: Briefcase,
    badge: 'RJ-R4C-IO-8812'
  },
  {
    role: 'duty_officer',
    ssoId: 'do.r4c',
    password: 'R4CDuty@2026',
    roleName: 'Duty Officer (DO / Station Moharrir)',
    hindiRoleName: 'ड्यूटी ऑफिसर (जीडी लेखक)',
    department: 'POLICE STATION (ROZNAMCHA)',
    designation: 'Duty Officer (DO) / GD Writer',
    icon: BookOpen,
    badge: 'RJ-R4C-DO-4421'
  },
  {
    role: 'forensic',
    ssoId: 'cyber.expert',
    password: 'R4CCyber@2026',
    roleName: 'Digital Forensics & Evidence Expert',
    hindiRoleName: 'डिजिटल फॉरेंसिक व साक्ष्य विशेषज्ञ',
    department: 'RAJASTHAN FORENSIC SCIENCE LABORATORY (RFSL)',
    designation: 'Senior Scientific Officer (Cyber Forensics)',
    icon: Microscope,
    badge: 'RFSL-R4C-552'
  },
  {
    role: 'prosecutor',
    ssoId: 'prosecutor.r4c',
    password: 'R4CLegal@2026',
    roleName: 'Public Prosecutor (PP)',
    hindiRoleName: 'सरकारी वकील (लोक अभियोजक)',
    department: 'PROSECUTION DEPARTMENT RAJASTHAN',
    designation: 'Chief Public Prosecutor',
    icon: Scale,
    badge: 'DP-R4C-991'
  },
  {
    role: 'judge',
    ssoId: 'judge.court',
    password: 'R4CJuris@2026',
    roleName: 'Judicial Magistrate / Special Judge',
    hindiRoleName: 'न्यायिक मजिस्ट्रेट / विशेष न्यायाधीश',
    department: 'RAJASTHAN JUDICIARY',
    designation: 'Chief Judicial Magistrate / Special Court',
    icon: Building2,
    badge: 'RHJS-R4C-2026'
  },
  {
    role: 'citizen',
    ssoId: 'citizen.r4c',
    password: 'Citizen@2026',
    roleName: 'Citizen / Incident Reporting Portal',
    hindiRoleName: 'नागरिक / घटना रिपोर्टिंग पोर्टल',
    department: 'CITIZEN PORTAL',
    designation: 'Public Verification Terminal',
    icon: User,
    badge: 'JAN-AADHAAR-R4C'
  }
];

export const VALID_CREDENTIALS: Record<string, { password: string; role: string; name: string }> = {
  'r4c.admin': { password: 'R4C@CipherCrew2026', role: 'admin', name: 'R4C Grid Administrator' },
  'sho.r4c': { password: 'R4CPolice@2026', role: 'sho', name: 'Inspector R. K. Sharma (SHO)' },
  'io.r4c': { password: 'R4CInvestigate@2026', role: 'io', name: 'SI Ajay Singh (IO)' },
  'do.r4c': { password: 'R4CDuty@2026', role: 'duty_officer', name: 'ASI Vinod Sharma (DO)' },
  'cyber.expert': { password: 'R4CCyber@2026', role: 'forensic', name: 'Dr. Priya Swaminathan (RFSL)' },
  'prosecutor.r4c': { password: 'R4CLegal@2026', role: 'prosecutor', name: 'Adv. Manmohan Verma (PP)' },
  'judge.court': { password: 'R4CJuris@2026', role: 'judge', name: 'Hon. Justice K. L. Meena' },
  'citizen.r4c': { password: 'Citizen@2026', role: 'citizen', name: 'Citizen Public User' }
};
