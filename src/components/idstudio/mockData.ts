export type CardStatus = 'active' | 'expired' | 'draft' | 'pending' | 'expiring' | 'suspended' | 'lost' | 'archived';
export type EmploymentType = 'Full-Time' | 'Part-Time' | 'Contract' | 'Intern' | 'Consultant';

export interface Employee {
  id: string;
  employeeId: string;
  staffNumber: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  dateOfBirth: string;
  gender: string;
  jobTitle: string;
  department: string;
  division: string;
  branch: string;
  employmentType: EmploymentType;
  dateJoined: string;
  supervisor: string;
  gradeLevel: string;
  phone: string;
  email: string;
  address: string;
  emergencyContact: string;
  photoUrl: string;
  cardStatus: CardStatus;
  cardExpiry: string;
  cardIssued: string;
  cardNumber: string;
}

export interface Template {
  id: string;
  name: string;
  category: string;
  orientation: 'portrait' | 'landscape';
  style: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  popular?: boolean;
}

export interface GeneratedCard {
  id: string;
  employeeId: string;
  employeeName: string;
  department: string;
  jobTitle: string;
  templateName: string;
  status: CardStatus;
  created: string;
  expires: string;
  photoUrl: string;
  cardNumber: string;
}

export const ORGANIZATION = {
  name: 'Hyperion Technologies Ltd.',
  shortName: 'Hyperion',
  tagline: 'Technology • Innovation • Excellence',
  logo: null,
  primaryColor: '#1A2BC2',
  secondaryColor: '#0D0D52',
  accentColor: '#4F6AFF',
  website: 'www.hyperiontech.com',
  phone: '+1 (555) 234-5678',
  email: 'hr@hyperiontech.com',
  address: '14 Innovation Drive, Tech City, CA 94102, USA',
};

export const EMPLOYEES: Employee[] = [
  {
    id: 'emp-001',
    employeeId: 'HT-EMP-001',
    staffNumber: 'HT001',
    firstName: 'Idris',
    middleName: 'Abiodun',
    lastName: 'Usman',
    dateOfBirth: '1990-03-15',
    gender: 'Male',
    jobTitle: 'Software Engineer',
    department: 'Software Engineering',
    division: 'Product & Technology',
    branch: 'Head Office',
    employmentType: 'Full-Time',
    dateJoined: '2022-01-10',
    supervisor: 'Sarah Chen',
    gradeLevel: 'L4',
    phone: '+1 (555) 101-0001',
    email: 'idris.usman@hyperiontech.com',
    address: '42 Maple Street, Tech City, CA 94103',
    emergencyContact: 'Fatima Usman – +1 (555) 201-0001',
    photoUrl: 'https://i.pravatar.cc/150?img=12',
    cardStatus: 'active',
    cardExpiry: '2027-08-31',
    cardIssued: '2026-09-01',
    cardNumber: 'HT-CARD-20260901-001',
  },
  {
    id: 'emp-002',
    employeeId: 'HT-EMP-002',
    staffNumber: 'HT002',
    firstName: 'Sarah',
    lastName: 'Chen',
    dateOfBirth: '1985-07-22',
    gender: 'Female',
    jobTitle: 'VP of Engineering',
    department: 'Software Engineering',
    division: 'Product & Technology',
    branch: 'Head Office',
    employmentType: 'Full-Time',
    dateJoined: '2019-03-01',
    supervisor: 'Marcus Williams',
    gradeLevel: 'L7',
    phone: '+1 (555) 101-0002',
    email: 'sarah.chen@hyperiontech.com',
    address: '108 Willowbrook Ave, Tech City, CA 94104',
    emergencyContact: 'Kevin Chen – +1 (555) 202-0002',
    photoUrl: 'https://i.pravatar.cc/150?img=47',
    cardStatus: 'active',
    cardExpiry: '2027-08-31',
    cardIssued: '2026-09-01',
    cardNumber: 'HT-CARD-20260901-002',
  },
  {
    id: 'emp-003',
    employeeId: 'HT-EMP-003',
    staffNumber: 'HT003',
    firstName: 'Marcus',
    lastName: 'Williams',
    dateOfBirth: '1978-11-05',
    gender: 'Male',
    jobTitle: 'Chief Executive Officer',
    department: 'Executive',
    division: 'Executive Office',
    branch: 'Head Office',
    employmentType: 'Full-Time',
    dateJoined: '2015-06-01',
    supervisor: '—',
    gradeLevel: 'C-Suite',
    phone: '+1 (555) 101-0003',
    email: 'marcus.williams@hyperiontech.com',
    address: '5 Executive Terrace, Tech City, CA 94105',
    emergencyContact: 'Diana Williams – +1 (555) 203-0003',
    photoUrl: 'https://i.pravatar.cc/150?img=33',
    cardStatus: 'active',
    cardExpiry: '2027-08-31',
    cardIssued: '2026-09-01',
    cardNumber: 'HT-CARD-20260901-003',
  },
  {
    id: 'emp-004',
    employeeId: 'HT-EMP-004',
    staffNumber: 'HT004',
    firstName: 'Priya',
    lastName: 'Nair',
    dateOfBirth: '1993-02-18',
    gender: 'Female',
    jobTitle: 'UX Designer',
    department: 'Design',
    division: 'Product & Technology',
    branch: 'Head Office',
    employmentType: 'Full-Time',
    dateJoined: '2023-04-15',
    supervisor: 'Sarah Chen',
    gradeLevel: 'L3',
    phone: '+1 (555) 101-0004',
    email: 'priya.nair@hyperiontech.com',
    address: '77 Design District, Tech City, CA 94106',
    emergencyContact: 'Raj Nair – +1 (555) 204-0004',
    photoUrl: 'https://i.pravatar.cc/150?img=45',
    cardStatus: 'expiring',
    cardExpiry: '2026-10-15',
    cardIssued: '2025-10-15',
    cardNumber: 'HT-CARD-20251015-004',
  },
  {
    id: 'emp-005',
    employeeId: 'HT-EMP-005',
    staffNumber: 'HT005',
    firstName: 'David',
    lastName: 'Okafor',
    dateOfBirth: '1988-09-30',
    gender: 'Male',
    jobTitle: 'Finance Manager',
    department: 'Finance',
    division: 'Operations',
    branch: 'Head Office',
    employmentType: 'Full-Time',
    dateJoined: '2020-08-01',
    supervisor: 'Marcus Williams',
    gradeLevel: 'L5',
    phone: '+1 (555) 101-0005',
    email: 'david.okafor@hyperiontech.com',
    address: '33 Finance Quarter, Tech City, CA 94107',
    emergencyContact: 'Ngozi Okafor – +1 (555) 205-0005',
    photoUrl: 'https://i.pravatar.cc/150?img=51',
    cardStatus: 'active',
    cardExpiry: '2027-08-31',
    cardIssued: '2026-09-01',
    cardNumber: 'HT-CARD-20260901-005',
  },
  {
    id: 'emp-006',
    employeeId: 'HT-EMP-006',
    staffNumber: 'HT006',
    firstName: 'Amara',
    lastName: 'Diallo',
    dateOfBirth: '1996-05-12',
    gender: 'Female',
    jobTitle: 'Data Analyst',
    department: 'Analytics',
    division: 'Product & Technology',
    branch: 'West Coast Office',
    employmentType: 'Full-Time',
    dateJoined: '2024-01-08',
    supervisor: 'Sarah Chen',
    gradeLevel: 'L2',
    phone: '+1 (555) 101-0006',
    email: 'amara.diallo@hyperiontech.com',
    address: '21 Data Lane, San Francisco, CA 94108',
    emergencyContact: 'Kofi Diallo – +1 (555) 206-0006',
    photoUrl: 'https://i.pravatar.cc/150?img=44',
    cardStatus: 'pending',
    cardExpiry: '2027-09-01',
    cardIssued: '2026-09-21',
    cardNumber: 'HT-CARD-20260921-006',
  },
  {
    id: 'emp-007',
    employeeId: 'HT-EMP-007',
    staffNumber: 'HT007',
    firstName: 'Leon',
    lastName: 'Marchetti',
    dateOfBirth: '1991-12-08',
    gender: 'Male',
    jobTitle: 'DevOps Engineer',
    department: 'Infrastructure',
    division: 'Product & Technology',
    branch: 'Head Office',
    employmentType: 'Full-Time',
    dateJoined: '2021-09-14',
    supervisor: 'Sarah Chen',
    gradeLevel: 'L4',
    phone: '+1 (555) 101-0007',
    email: 'leon.marchetti@hyperiontech.com',
    address: '55 Cloud Drive, Tech City, CA 94109',
    emergencyContact: 'Sofia Marchetti – +1 (555) 207-0007',
    photoUrl: 'https://i.pravatar.cc/150?img=68',
    cardStatus: 'active',
    cardExpiry: '2027-08-31',
    cardIssued: '2026-09-01',
    cardNumber: 'HT-CARD-20260901-007',
  },
  {
    id: 'emp-008',
    employeeId: 'HT-EMP-008',
    staffNumber: 'HT008',
    firstName: 'Yuki',
    lastName: 'Tanaka',
    dateOfBirth: '1994-06-25',
    gender: 'Female',
    jobTitle: 'HR Specialist',
    department: 'Human Resources',
    division: 'Operations',
    branch: 'Head Office',
    employmentType: 'Full-Time',
    dateJoined: '2022-11-01',
    supervisor: 'Marcus Williams',
    gradeLevel: 'L3',
    phone: '+1 (555) 101-0008',
    email: 'yuki.tanaka@hyperiontech.com',
    address: '8 Harmony Blvd, Tech City, CA 94110',
    emergencyContact: 'Hiroshi Tanaka – +1 (555) 208-0008',
    photoUrl: 'https://i.pravatar.cc/150?img=41',
    cardStatus: 'expired',
    cardExpiry: '2026-08-31',
    cardIssued: '2025-09-01',
    cardNumber: 'HT-CARD-20250901-008',
  },
];

export const TEMPLATES: Template[] = [
  { id: 'tpl-001', name: 'Corporate Blue', category: 'Corporate', orientation: 'portrait', style: 'Professional', primaryColor: '#1A2BC2', secondaryColor: '#0D0D52', accentColor: '#4F6AFF', popular: true },
  { id: 'tpl-002', name: 'Executive Dark', category: 'Corporate', orientation: 'portrait', style: 'Executive', primaryColor: '#0D0D52', secondaryColor: '#1A1A1A', accentColor: '#C9A84C', popular: true },
  { id: 'tpl-003', name: 'Modern Gradient', category: 'Corporate', orientation: 'landscape', style: 'Modern', primaryColor: '#6C5CE7', secondaryColor: '#A29BFE', accentColor: '#FFFFFF', popular: true },
  { id: 'tpl-004', name: 'Clean Minimal', category: 'Corporate', orientation: 'portrait', style: 'Minimal', primaryColor: '#2D3748', secondaryColor: '#718096', accentColor: '#E2E8F0' },
  { id: 'tpl-005', name: 'Medical White', category: 'Healthcare', orientation: 'portrait', style: 'Clean', primaryColor: '#2196F3', secondaryColor: '#0D47A1', accentColor: '#E3F2FD', popular: true },
  { id: 'tpl-006', name: 'Government Formal', category: 'Government', orientation: 'portrait', style: 'Formal', primaryColor: '#1B5E20', secondaryColor: '#2E7D32', accentColor: '#C8E6C9' },
  { id: 'tpl-007', name: 'University Scholar', category: 'Education', orientation: 'portrait', style: 'Academic', primaryColor: '#6A1B9A', secondaryColor: '#4A148C', accentColor: '#CE93D8' },
  { id: 'tpl-008', name: 'School ID', category: 'Education', orientation: 'portrait', style: 'Friendly', primaryColor: '#E65100', secondaryColor: '#BF360C', accentColor: '#FFE0B2' },
  { id: 'tpl-009', name: 'Banking Premier', category: 'Banking', orientation: 'landscape', style: 'Luxury', primaryColor: '#212121', secondaryColor: '#424242', accentColor: '#C9A84C', popular: true },
  { id: 'tpl-010', name: 'Security Force', category: 'Security', orientation: 'portrait', style: 'Strong', primaryColor: '#B71C1C', secondaryColor: '#7F0000', accentColor: '#FFCDD2' },
  { id: 'tpl-011', name: 'Tech Neon', category: 'Technology', orientation: 'landscape', style: 'Futuristic', primaryColor: '#00BCD4', secondaryColor: '#006064', accentColor: '#B2EBF2' },
  { id: 'tpl-012', name: 'Event Badge', category: 'Events', orientation: 'portrait', style: 'Colorful', primaryColor: '#E91E63', secondaryColor: '#880E4F', accentColor: '#FCE4EC' },
  { id: 'tpl-013', name: 'NGO Care', category: 'NGO', orientation: 'portrait', style: 'Warm', primaryColor: '#00695C', secondaryColor: '#004D40', accentColor: '#B2DFDB' },
  { id: 'tpl-014', name: 'Islamic Elegance', category: 'Religious', orientation: 'portrait', style: 'Geometric', primaryColor: '#1A3A2A', secondaryColor: '#0D2D1F', accentColor: '#C9A84C', popular: true },
  { id: 'tpl-015', name: 'Visitor Pass', category: 'Visitor', orientation: 'landscape', style: 'Minimal', primaryColor: '#37474F', secondaryColor: '#263238', accentColor: '#ECEFF1' },
  { id: 'tpl-016', name: 'Membership Card', category: 'Membership', orientation: 'landscape', style: 'Premium', primaryColor: '#4527A0', secondaryColor: '#311B92', accentColor: '#EDE7F6' },
  { id: 'tpl-017', name: 'Green Geometric', category: 'Corporate', orientation: 'portrait', style: 'Geometric', primaryColor: '#2E7D32', secondaryColor: '#1B5E20', accentColor: '#C9A84C' },
  { id: 'tpl-018', name: 'Teal Wave', category: 'Corporate', orientation: 'portrait', style: 'Modern', primaryColor: '#00695C', secondaryColor: '#212121', accentColor: '#00BCD4' },
  { id: 'tpl-019', name: 'Navy Wave', category: 'Corporate', orientation: 'portrait', style: 'Professional', primaryColor: '#0D2B5E', secondaryColor: '#1565C0', accentColor: '#C9A84C' },
  { id: 'tpl-020', name: 'Dark Navy Pro', category: 'Corporate', orientation: 'portrait', style: 'Executive', primaryColor: '#0A1929', secondaryColor: '#0D2B5E', accentColor: '#00BCD4' },
  { id: 'tpl-021', name: 'Red Wave', category: 'Corporate', orientation: 'portrait', style: 'Bold', primaryColor: '#C62828', secondaryColor: '#B71C1C', accentColor: '#FFFFFF' },
];

export const GENERATED_CARDS: GeneratedCard[] = [
  { id: 'gc-001', employeeId: 'HT-EMP-001', employeeName: 'Idris Usman', department: 'Software Engineering', jobTitle: 'Software Engineer', templateName: 'Corporate Blue', status: 'active', created: '2026-09-01', expires: '2027-08-31', photoUrl: 'https://i.pravatar.cc/150?img=12', cardNumber: 'HT-CARD-20260901-001' },
  { id: 'gc-002', employeeId: 'HT-EMP-002', employeeName: 'Sarah Chen', department: 'Software Engineering', jobTitle: 'VP of Engineering', templateName: 'Executive Dark', status: 'active', created: '2026-09-01', expires: '2027-08-31', photoUrl: 'https://i.pravatar.cc/150?img=47', cardNumber: 'HT-CARD-20260901-002' },
  { id: 'gc-003', employeeId: 'HT-EMP-003', employeeName: 'Marcus Williams', department: 'Executive', jobTitle: 'Chief Executive Officer', templateName: 'Executive Dark', status: 'active', created: '2026-09-01', expires: '2027-08-31', photoUrl: 'https://i.pravatar.cc/150?img=33', cardNumber: 'HT-CARD-20260901-003' },
  { id: 'gc-004', employeeId: 'HT-EMP-004', employeeName: 'Priya Nair', department: 'Design', jobTitle: 'UX Designer', templateName: 'Modern Gradient', status: 'expiring', created: '2025-10-15', expires: '2026-10-15', photoUrl: 'https://i.pravatar.cc/150?img=45', cardNumber: 'HT-CARD-20251015-004' },
  { id: 'gc-005', employeeId: 'HT-EMP-005', employeeName: 'David Okafor', department: 'Finance', jobTitle: 'Finance Manager', templateName: 'Corporate Blue', status: 'active', created: '2026-09-01', expires: '2027-08-31', photoUrl: 'https://i.pravatar.cc/150?img=51', cardNumber: 'HT-CARD-20260901-005' },
  { id: 'gc-006', employeeId: 'HT-EMP-006', employeeName: 'Amara Diallo', department: 'Analytics', jobTitle: 'Data Analyst', templateName: 'Corporate Blue', status: 'pending', created: '2026-09-21', expires: '2027-09-01', photoUrl: 'https://i.pravatar.cc/150?img=44', cardNumber: 'HT-CARD-20260921-006' },
  { id: 'gc-007', employeeId: 'HT-EMP-007', employeeName: 'Leon Marchetti', department: 'Infrastructure', jobTitle: 'DevOps Engineer', templateName: 'Tech Neon', status: 'active', created: '2026-09-01', expires: '2027-08-31', photoUrl: 'https://i.pravatar.cc/150?img=68', cardNumber: 'HT-CARD-20260901-007' },
  { id: 'gc-008', employeeId: 'HT-EMP-008', employeeName: 'Yuki Tanaka', department: 'Human Resources', jobTitle: 'HR Specialist', templateName: 'Corporate Blue', status: 'expired', created: '2025-09-01', expires: '2026-08-31', photoUrl: 'https://i.pravatar.cc/150?img=41', cardNumber: 'HT-CARD-20250901-008' },
];

export const DEPARTMENTS = ['Executive', 'Software Engineering', 'Design', 'Finance', 'Human Resources', 'Analytics', 'Infrastructure', 'Marketing', 'Operations', 'Sales'];
export const BRANCHES = ['Head Office', 'West Coast Office', 'East Coast Office', 'International Office'];

// ─── SaaS / Multi-tenant additions ───────────────────────────────────────────

export interface Organization {
  id: string;
  name: string;
  shortName: string;
  slug: string;
  type: string;
  country: string;
  plan: 'Starter' | 'Professional' | 'Business' | 'Enterprise';
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  website: string;
  email: string;
  phone: string;
  address: string;
  employeeCount: number;
  employeeLimit: number;
  cardCount: number;
  cardLimit: number;
  storageGB: number;
  storageLimitGB: number;
  monthlyCards: number;
  monthlyCardLimit: number;
}

export const ORGANIZATIONS: Organization[] = [
  {
    id: 'org-001',
    name: 'Hyperion Technologies Ltd.',
    shortName: 'Hyperion',
    slug: 'hyperion',
    type: 'Company',
    country: 'United States',
    plan: 'Professional',
    primaryColor: '#1A2BC2',
    secondaryColor: '#0D0D52',
    accentColor: '#4F6AFF',
    website: 'www.hyperiontech.com',
    email: 'hr@hyperiontech.com',
    phone: '+1 (555) 234-5678',
    address: '14 Innovation Drive, Tech City, CA 94102, USA',
    employeeCount: 243,
    employeeLimit: 500,
    cardCount: 243,
    cardLimit: 500,
    storageGB: 1.8,
    storageLimitGB: 10,
    monthlyCards: 182,
    monthlyCardLimit: 1000,
  },
  {
    id: 'org-002',
    name: 'Bright Olivelight Schools',
    shortName: 'Bright Olivelight',
    slug: 'bright-olivelight',
    type: 'School',
    country: 'United Kingdom',
    plan: 'Starter',
    primaryColor: '#065F46',
    secondaryColor: '#064E3B',
    accentColor: '#10B981',
    website: 'www.brightoliveschools.edu',
    email: 'admin@brightoliveschools.edu',
    phone: '+44 20 7946 0958',
    address: '12 Olive Court, London, UK, WC2N 5DU',
    employeeCount: 38,
    employeeLimit: 50,
    cardCount: 38,
    cardLimit: 50,
    storageGB: 0.4,
    storageLimitGB: 2,
    monthlyCards: 38,
    monthlyCardLimit: 100,
  },
  {
    id: 'org-003',
    name: 'ABC Security Ltd.',
    shortName: 'ABC Security',
    slug: 'abc-security',
    type: 'Security Company',
    country: 'Canada',
    plan: 'Business',
    primaryColor: '#7F1D1D',
    secondaryColor: '#450A0A',
    accentColor: '#EF4444',
    website: 'www.abcsecurity.ca',
    email: 'hr@abcsecurity.ca',
    phone: '+1 (416) 555-0182',
    address: '88 Security Plaza, Toronto, ON M5H 2N2, Canada',
    employeeCount: 1248,
    employeeLimit: 0,
    cardCount: 1180,
    cardLimit: 0,
    storageGB: 12.4,
    storageLimitGB: 0,
    monthlyCards: 420,
    monthlyCardLimit: 0,
  },
];

export const SUBSCRIPTION_PLANS = [
  {
    id: 'starter',
    name: 'Starter',
    price: 29,
    period: 'mo',
    description: 'Perfect for small teams getting started.',
    color: '#6366F1',
    limits: { employees: 50, cards: 50, storage: 2, monthlyCards: 100, templates: 10 },
    features: ['Up to 50 employees', 'Basic templates', 'PNG/JPG export', 'Email support', '2 GB storage'],
    missing: ['Bulk generation', 'QR verification', 'Custom domain', 'API access'],
  },
  {
    id: 'professional',
    name: 'Professional',
    price: 79,
    period: 'mo',
    description: 'For growing organizations.',
    color: '#1A2BC2',
    popular: true,
    limits: { employees: 500, cards: 500, storage: 10, monthlyCards: 1000, templates: 50 },
    features: ['Up to 500 employees', 'All templates', 'Bulk generation', 'QR verification', 'Advanced branding', 'PDF export', 'Priority support', '10 GB storage'],
    missing: ['Custom domain', 'API access', 'Dedicated deployment'],
  },
  {
    id: 'business',
    name: 'Business',
    price: 199,
    period: 'mo',
    description: 'For large organizations.',
    color: '#0D0D52',
    limits: { employees: 0, cards: 0, storage: 50, monthlyCards: 0, templates: 0 },
    features: ['Unlimited employees', 'Multiple admins', 'Approval workflows', 'API access', 'Advanced reporting', 'Custom domain', '50 GB storage', 'Phone support'],
    missing: ['Dedicated deployment', 'SSO'],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: 0,
    period: 'mo',
    description: 'For enterprise with custom needs.',
    color: '#1B1C1E',
    limits: { employees: 0, cards: 0, storage: 0, monthlyCards: 0, templates: 0 },
    features: ['Dedicated deployment', 'Custom domain', 'SSO / SAML', 'Dedicated database', 'SLA guarantee', 'White-label option', 'Dedicated support', 'Advanced security'],
    missing: [],
  },
];

export const AUDIT_LOGS = [
  { id: 'log-001', user: 'Idris Usman', avatar: 'https://i.pravatar.cc/150?img=12', action: 'Created employee', resource: 'Amara Diallo (HT-EMP-006)', time: '2026-09-21 14:32', ip: '192.168.1.101', status: 'success' },
  { id: 'log-002', user: 'Yuki Tanaka', avatar: 'https://i.pravatar.cc/150?img=41', action: 'Generated ID card', resource: 'HT-CARD-20260921-006', time: '2026-09-21 14:45', ip: '192.168.1.104', status: 'success' },
  { id: 'log-003', user: 'Sarah Chen', avatar: 'https://i.pravatar.cc/150?img=47', action: 'Approved card', resource: 'HT-CARD-20260921-006', time: '2026-09-21 15:10', ip: '192.168.1.102', status: 'success' },
  { id: 'log-004', user: 'Priya Nair', avatar: 'https://i.pravatar.cc/150?img=45', action: 'Modified template', resource: 'Corporate Blue v2', time: '2026-09-21 16:00', ip: '192.168.1.105', status: 'success' },
  { id: 'log-005', user: 'Yuki Tanaka', avatar: 'https://i.pravatar.cc/150?img=41', action: 'Imported employees', resource: '48 records from HR_batch_09.csv', time: '2026-09-20 09:15', ip: '192.168.1.104', status: 'success' },
  { id: 'log-006', user: 'Marcus Williams', avatar: 'https://i.pravatar.cc/150?img=33', action: 'Updated organization branding', resource: 'Brand Kit — Corporate Blue theme', time: '2026-09-19 11:42', ip: '192.168.1.103', status: 'success' },
  { id: 'log-007', user: 'Unknown', avatar: '', action: 'Failed login attempt', resource: 'admin@hyperiontech.com', time: '2026-09-18 23:07', ip: '203.0.113.42', status: 'warning' },
  { id: 'log-008', user: 'Idris Usman', avatar: 'https://i.pravatar.cc/150?img=12', action: 'Downloaded card bundle', resource: '8 cards (ZIP)', time: '2026-09-18 10:30', ip: '192.168.1.101', status: 'success' },
];

export const PLATFORM_ORGS = [
  { id: 'org-001', name: 'Hyperion Technologies Ltd.', plan: 'Professional', employees: 243, cards: 243, storage: '1.8 GB', status: 'active', joined: '2025-03-01', domain: 'hyperion.hyperionid.com' },
  { id: 'org-002', name: 'Bright Olivelight Schools', plan: 'Starter', employees: 38, cards: 38, storage: '0.4 GB', status: 'active', joined: '2025-06-12', domain: 'bright-olivelight.hyperionid.com' },
  { id: 'org-003', name: 'ABC Security Ltd.', plan: 'Business', employees: 1248, cards: 1180, storage: '12.4 GB', status: 'active', joined: '2024-11-05', domain: 'id.abcsecurity.ca' },
  { id: 'org-004', name: 'Coastal General Hospital', plan: 'Professional', employees: 892, cards: 840, storage: '8.1 GB', status: 'active', joined: '2025-01-20', domain: 'coastal.hyperionid.com' },
  { id: 'org-005', name: 'Riverdale University', plan: 'Business', employees: 3240, cards: 3100, storage: '28.6 GB', status: 'active', joined: '2024-09-01', domain: 'id.riverdale.edu' },
  { id: 'org-006', name: 'Summit NGO Alliance', plan: 'Starter', employees: 22, cards: 20, storage: '0.2 GB', status: 'trialing', joined: '2026-09-10', domain: 'summit.hyperionid.com' },
];
