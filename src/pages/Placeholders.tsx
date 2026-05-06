import React from 'react';

const Placeholder = ({ name }: { name: string }) => (
  <div className="bg-white p-8 rounded-xl shadow-sm border border-slate-200">
    <h2 className="text-xl font-bold text-slate-800 mb-4">{name} Module</h2>
    <p className="text-slate-600">This module is under development. It will feature full data management, printable reports, and multi-year support.</p>
  </div>
);

export const AdmissionReport = () => <Placeholder name="Admission Report" />;
export const AdmissionFee = () => <Placeholder name="Admission Fee Entry" />;
export const StudentList = () => <Placeholder name="Student List" />;
export const StudentDetails = () => <Placeholder name="Student Details" />;
export const UpdateStudents = () => <Placeholder name="Update Students" />;
export const FeeSetup = () => <Placeholder name="Fee Setup" />;
export const SubmitFee = () => <Placeholder name="Submit Fee" />;
export const FeeReports = () => <Placeholder name="Fee Reports" />;
export const Vehicles = () => <Placeholder name="Vehicle Registration" />;
export const Assignment = () => <Placeholder name="Student Transport Assignment" />;
export const StudentAttendance = () => <Placeholder name="Student Attendance" />;
export const StaffAttendance = () => <Placeholder name="Staff Attendance" />;
export const DuesList = () => <Placeholder name="Student Dues List" />;
export const DueDuesReport = () => <Placeholder name="Due Dues Report" />;
export const ExamSetup = () => <Placeholder name="Exam Setup" />;
export const MarksheetManagement = () => <Placeholder name="Marksheet Management" />;
export const ReportCards = () => <Placeholder name="Marks Report Card" />;
export const AdmitCardSetup = () => <Placeholder name="Admit Card Setup" />;
export const AdmitCardApprove = () => <Placeholder name="Admit Card Approve" />;
export const AdmitCardDownload = () => <Placeholder name="Admit Card Download" />;
export const ApproveStaff = () => <Placeholder name="Approve Staff" />;
