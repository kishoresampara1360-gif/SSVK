import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAcademicYear } from '../../context/AcademicYearContext';
import { Card, Button } from '../../components/UI';
import { FileText, Printer, Download, Search } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';

export default function AdmissionReport() {
  const { currentYear } = useAcademicYear();
  const navigate = useNavigate();
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = async () => {
    setLoading(true);
    const q = query(collection(db, 'admissions'), where('academicYear', '==', currentYear));
    const snap = await getDocs(q);
    
    const records = await Promise.all(snap.docs.map(async (d) => {
      const adm = d.data();
      const sRef = doc(db, 'students', adm.studentId);
      const sSnap = await getDoc(sRef);
      return { ...sSnap.data(), ...adm, id: d.id };
    }));
    
    setData(records);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, [currentYear]);

  const exportToExcel = () => {
    const ws = XLSX.utils.json_to_sheet(data.map(r => ({
      'Admn No': r.admissionNumber,
      'Name': r.name,
      'Class': r.class,
      'Date': r.dateOfAdmission,
      'Phone': r.phone,
      'Gender': r.gender,
      'Aadhaar': r.aadhaar
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Admissions");
    XLSX.writeFile(wb, `Admission_Report_${currentYear}.xlsx`);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Admission Reports</h1>
          <p className="text-slate-500 font-medium tracking-tight">Yearly registration and enrollment overview.</p>
        </div>
        <div className="flex gap-2">
           <Button variant="outline" icon={FileText} onClick={() => navigate('/students/register')}>Open A&W Register</Button>
           <Button variant="outline" icon={Printer} onClick={() => window.print()}>Print</Button>
           <Button variant="outline" icon={Download} onClick={exportToExcel}>Excel</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         <Card className="p-6 bg-blue-600 text-white">
           <p className="text-blue-100 text-sm font-medium">Total Admitted</p>
           <h3 className="text-3xl font-bold">{data.length}</h3>
         </Card>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Admn No</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Student Name</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Class</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Adm Date</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Medium</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 italic print:not-italic">
              {loading ? (
                <tr><td colSpan={5} className="p-10 text-center">Loading records...</td></tr>
              ) : data.length === 0 ? (
                <tr><td colSpan={5} className="p-10 text-center">No records for this year.</td></tr>
              ) : data.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-6 py-4 font-mono text-sm">{r.admissionNumber}</td>
                  <td className="px-6 py-4 font-bold">{r.name}</td>
                  <td className="px-6 py-4">Class {r.class}</td>
                  <td className="px-6 py-4">{r.dateOfAdmission}</td>
                  <td className="px-6 py-4">{r.medium}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
