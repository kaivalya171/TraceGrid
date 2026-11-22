import React from 'react';

export type UserRole = 
  | 'admin'
  | 'sho'
  | 'io'
  | 'duty_officer'
  | 'forensic'
  | 'prosecutor'
  | 'judge'
  | 'citizen';

export type Language = 'en' | 'hi';

export interface UserProfile {
  id: string;
  role: UserRole;
  name: string;
  hindiName: string;
  designation: string;
  hindiDesignation?: string;
  badgeNumber: string;
  department: string;
  hindiDepartment?: string;
  stationOrCourt: string;
  hindiStationOrCourt?: string;
  jurisdiction: string;
  clearanceLevel: string;
  email: string;
  phone: string;
  ssoId: string;
}

export interface DepartmentPreset {
  role: UserRole;
  ssoId: string;
  password?: string;
  roleName: string;
  hindiRoleName: string;
  department: string;
  designation: string;
  icon: React.ElementType;
  badge: string;
}
