export type Role = 'Admin' | 'Principal' | 'Office Staff' | 'Accountant' | 'Transport Manager' | 'Teacher' | 'Clerk';

export interface Staff {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: 'Active' | 'Pending' | 'Inactive';
}

export interface Student {
  id: string;
  admissionNumber: string;
  name: string;
  gender: string;
  dob: string;
  aadhaar: string;
  religion: string;
  caste: string;
  subCaste: string;
  fatherName: string;
  motherName: string;
  phone: string;
  address: string;
  status: 'Active' | 'Inactive' | 'Left' | 'TC Issued';
  motherTongue?: string;
  nationality?: string;
  state?: string;
  fatherAadhaar?: string;
  motherAadhaar?: string;
  guardianName?: string;
  guardianAadhaar?: string;
  occupation?: string;
  previousSchool?: string;
  previousClass?: string;
  tcAttached?: boolean;
  tcNumberDate?: string;
  identificationMarks?: string;
  classOnLeaving?: string;
  dateOfLeaving?: string;
  reasonForLeaving?: string;
  tcIssuedNumberDate?: string;
  nextSchool?: string;
  remarks?: string;
}

export interface Admission {
  id: string;
  studentId: string;
  academicYear: string;
  class: string;
  section: string;
  dateOfAdmission: string;
  medium: string;
  transportEnabled: boolean;
  routeId?: string;
}

export interface FeeHead {
  name: string;
  amount: number;
}

export interface FeeSetup {
  id: string;
  academicYear: string;
  className: string;
  heads: {
    admissionFee: number;
    tuitionFee: number;
    examFee: number;
    annualFee: number;
    computerFee: number;
    labFee: number;
    libraryFee: number;
  };
}

export interface Payment {
  id: string;
  studentId: string;
  academicYear: string;
  receiptNumber: string;
  amount: number;
  date: string;
  mode: 'Cash' | 'UPI' | 'Bank Transfer' | 'Card';
  remarks: string;
}

export interface Vehicle {
  id: string;
  vehicleNumber: string;
  vehicleType: string;
  driverName: string;
  driverPhone: string;
  capacity: number;
}

export interface Route {
  id: string;
  name: string;
  code: string;
  startPoint: string;
  endPoint: string;
  viaPoints: string;
  charge: number;
  vehicleId: string;
}

export interface Attendance {
  id: string;
  date: string;
  entityId: string; // studentId or staffId
  type: 'Student' | 'Staff';
  status: 'Present' | 'Absent' | 'Late' | 'Leave';
  class?: string;
}

export interface Exam {
  id: string;
  name: string;
  academicYear: string;
  term: string;
  subjects: string[];
  maxMarks: number;
  passMarks: number;
}

export interface Marksheet {
  id: string;
  studentId: string;
  examId: string;
  academicYear: string;
  marks: Record<string, number>;
  total: number;
  percentage: number;
  result: 'Pass' | 'Fail';
}

export interface SchoolProfile {
  id: string;
  name: string;
  tagline: string;
  logoUrl?: string;
  udiseCode: string;
  recognizedBy: string;
  address: string;
  phone: string;
  email: string;
  establishedYear: string;
}
