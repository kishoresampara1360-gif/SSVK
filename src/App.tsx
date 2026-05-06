import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AcademicYearProvider } from './context/AcademicYearContext';
import Layout from './components/Layout';

// Pages - Real and Placeholders
import Dashboard from './pages/Dashboard';
import NewAdmission from './pages/admission/NewAdmission';
import AdmissionReport from './pages/admission/AdmissionReport';
import StudentList from './pages/students/StudentList';
import StudentDetails from './pages/students/StudentDetails';
import FeeSetupPage from './pages/fees/FeeSetup';
import SubmitFee from './pages/fees/SubmitFee';
import VehicleRegistration from './pages/transport/Vehicles';
import StudentAttendance from './pages/attendance/StudentAttendance';
import StaffAttendancePage from './pages/staff/StaffAttendance';
import StaffManagement from './pages/staff/StaffManagement';
import PayrollPage from './pages/staff/Payroll';
import ExamSetup from './pages/exams/ExamSetup';
import MarksheetManagement from './pages/exams/MarksheetManagement';
import AdmitCardDownload from './pages/admit-cards/AdmitCardDownload';
import LoginPage from './pages/Login';
import Profile from './pages/Profile';
import SchoolSettings from './pages/SchoolSettings';

import PromoteStudents from './pages/students/PromoteStudents';
import TransferCertificate from './pages/students/TransferCertificate';
import AdmissionWithdrawalRegister from './pages/students/AdmissionWithdrawalRegister';

// Use placeholders for the rest to avoid build errors
import { 
  AdmissionFee, 
  UpdateStudents, 
  FeeReports, 
  Assignment as StudentTransport,
  StaffAttendance,
  DuesList as StudentDues,
  DueDuesReport,
  ReportCards,
  AdmitCardSetup,
  AdmitCardApprove,
  ApproveStaff
} from './pages/Placeholders';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  
  if (loading) return <div className="flex h-screen items-center justify-center">Loading...</div>;
  if (!user) return <Navigate to="/login" />;
  
  return <Layout>{children}</Layout>;
}

export default function App() {
  return (
    <Router>
      <AuthProvider>
        <AcademicYearProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            
            <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            
            {/* Admission */}
            <Route path="/admission/new" element={<ProtectedRoute><NewAdmission /></ProtectedRoute>} />
            <Route path="/admission/report" element={<ProtectedRoute><AdmissionReport /></ProtectedRoute>} />
            <Route path="/admission/fee" element={<ProtectedRoute><AdmissionFee /></ProtectedRoute>} />
            
            {/* Students */}
            <Route path="/students" element={<ProtectedRoute><StudentList /></ProtectedRoute>} />
            <Route path="/students/details/:id" element={<ProtectedRoute><StudentDetails /></ProtectedRoute>} />
            <Route path="/students/update" element={<ProtectedRoute><UpdateStudents /></ProtectedRoute>} />
            <Route path="/attendance/students" element={<ProtectedRoute><StudentAttendance /></ProtectedRoute>} />
            <Route path="/dues" element={<ProtectedRoute><StudentDues /></ProtectedRoute>} />
            
            {/* Fees */}
            <Route path="/fee/setup" element={<ProtectedRoute><FeeSetupPage /></ProtectedRoute>} />
            <Route path="/fee/submit" element={<ProtectedRoute><SubmitFee /></ProtectedRoute>} />
            <Route path="/fee/reports" element={<ProtectedRoute><FeeReports /></ProtectedRoute>} />
            <Route path="/finance/due-report" element={<ProtectedRoute><DueDuesReport /></ProtectedRoute>} />
            
            {/* Transport */}
            <Route path="/transport/vehicles" element={<ProtectedRoute><VehicleRegistration /></ProtectedRoute>} />
            <Route path="/transport/assignment" element={<ProtectedRoute><StudentTransport /></ProtectedRoute>} />
            
            {/* Academics */}
            <Route path="/exams/setup" element={<ProtectedRoute><ExamSetup /></ProtectedRoute>} />
            <Route path="/exams/marks" element={<ProtectedRoute><MarksheetManagement /></ProtectedRoute>} />
            <Route path="/exams/report-cards" element={<ProtectedRoute><ReportCards /></ProtectedRoute>} />
            
            {/* Admit Cards */}
            <Route path="/admit-cards/setup" element={<ProtectedRoute><AdmitCardSetup /></ProtectedRoute>} />
            <Route path="/admit-cards/approve" element={<ProtectedRoute><AdmitCardApprove /></ProtectedRoute>} />
            <Route path="/admit-cards/download" element={<ProtectedRoute><AdmitCardDownload /></ProtectedRoute>} />
            
            {/* Staff */}
            <Route path="/staff/manage" element={<ProtectedRoute><StaffManagement /></ProtectedRoute>} />
            <Route path="/attendance/staff" element={<ProtectedRoute><StaffAttendancePage /></ProtectedRoute>} />
            <Route path="/students/promote" element={<ProtectedRoute><PromoteStudents /></ProtectedRoute>} />
            <Route path="/students/register" element={<ProtectedRoute><AdmissionWithdrawalRegister /></ProtectedRoute>} />
            <Route path="/students/:studentId/tc" element={<ProtectedRoute><TransferCertificate /></ProtectedRoute>} />
            <Route path="/staff/payroll" element={<ProtectedRoute><PayrollPage /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
            <Route path="/settings/school" element={<ProtectedRoute><SchoolSettings /></ProtectedRoute>} />
            
            <Route path="*" element={<Navigate to="/" />} />
          </Routes>
        </AcademicYearProvider>
      </AuthProvider>
    </Router>
  );
}
