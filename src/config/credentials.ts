import React from 'react';
import { 
  Shield, 
  Briefcase, 
  BookOpen
} from 'lucide-react';
import { DepartmentPreset } from '../types';

/**
 * 🔐 R4C - CIPHERCREW AUTHENTICATION CREDENTIALS & PRESETS
 * Law enforcement and crime response roles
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
  }
];

export const VALID_CREDENTIALS: Record<string, { password: string; role: string; name: string }> = {
  'r4c.admin': { password: 'R4C@CipherCrew2026', role: 'admin', name: 'R4C Grid Administrator' },
  'sho.r4c': { password: 'R4CPolice@2026', role: 'sho', name: 'Inspector R. K. Sharma (SHO)' },
  'io.r4c': { password: 'R4CInvestigate@2026', role: 'io', name: 'SI Ajay Singh (IO)' },
  'do.r4c': { password: 'R4CDuty@2026', role: 'duty_officer', name: 'ASI Vinod Sharma (DO)' }
};
