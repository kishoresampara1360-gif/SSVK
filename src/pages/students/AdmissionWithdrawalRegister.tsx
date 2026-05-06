import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, orderBy, getDoc, doc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Button, Input, Card } from '../../components/UI';
import { Search, Printer, Download, ArrowLeft, Loader2, FileText } from 'lucide-react';
import { Student, Admission, SchoolProfile } from '../../types';
import { useNavigate } from 'react-router-dom';
import html2pdf from 'html2pdf.js';

export default function AdmissionWithdrawalRegister() {
  const [students, setStudents] = useState<any[]>([]);
  const [school, setSchool] = useState<SchoolProfile | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    async function fetchData() {
      try {
        const schoolSnap = await getDoc(doc(db, 'settings', 'school_profile'));
        if (schoolSnap.exists()) setSchool(schoolSnap.data() as SchoolProfile);

        const q = query(collection(db, 'students'), orderBy('admissionNumber', 'asc'));
        const snap = await getDocs(q);
        
        // Fetch all admissions once to avoid repeated queries in loop if possible, 
        // OR fetch per student. Given it's a register, we might have hundreds.
        // Let's fetch all admissions and group them.
        const adSnap = await getDocs(collection(db, 'admissions'));
        const admissionsByStudent: Record<string, any[]> = {};
        adSnap.docs.forEach(d => {
          const ad = d.data();
          if (!admissionsByStudent[ad.studentId]) admissionsByStudent[ad.studentId] = [];
          admissionsByStudent[ad.studentId].push(ad);
        });

        const studentList = snap.docs.map(sDoc => {
          const s = sDoc.data() as Student;
          const studentAdmissions = (admissionsByStudent[sDoc.id] || []).sort((a, b) => a.academicYear.localeCompare(b.academicYear));
          const firstAdmission = studentAdmissions[0];

          return {
            ...s,
            id: sDoc.id,
            firstAdmission
          };
        });
        setStudents(studentList);
      } catch (err) {
        console.error('Error fetching register:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const filteredStudents = students.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.admissionNumber.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    const element = document.getElementById('register-table');
    if (!element) return;
    setIsGenerating(true);
    const opt = {
      margin: 5,
      filename: `Register_Admission_Withdrawals.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: 'mm', format: 'a3', orientation: 'landscape' }
    };
    html2pdf().set(opt).from(element).save().then(() => setIsGenerating(false));
  };

  if (loading) return <div className="p-10 text-center flex flex-col items-center gap-4"><Loader2 className="animate-spin text-blue-600" size={40} /> <p className="font-bold text-slate-500">Loading Register...</p></div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between no-print">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Register of Admission and Withdrawals</h1>
          <p className="text-slate-500 font-medium text-sm">Comprehensive legal record of all students.</p>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" icon={ArrowLeft} onClick={() => navigate(-1)}>Back</Button>
          <Button variant="secondary" icon={Printer} onClick={handlePrint}>Print Register</Button>
          <Button variant="primary" icon={Download} onClick={handleDownload} loading={isGenerating}>Export PDF</Button>
        </div>
      </div>

      <Card className="p-4 no-print mb-6">
         <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <Input 
              placeholder="Search by Name or Admission Number..." 
              className="pl-10"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
         </div>
      </Card>

      <div id="register-table" className="bg-white p-4 overflow-x-auto min-w-full">
        {/* Register Header (Only for Print/PDF) */}
        <div className="hidden print:block mb-8 text-center border-b-2 border-slate-900 pb-4">
           <h1 className="text-3xl font-black uppercase text-slate-900">{school?.name || 'Sri Srinivasa Vidya Kshetra'}</h1>
           <h2 className="text-xl font-bold uppercase tracking-widest text-slate-700 mt-1">Register of Admission and Withdrawals</h2>
           <p className="text-xs font-medium text-slate-500 mt-1">{school?.address}</p>
        </div>

        <table className="w-full text-[10px] border-collapse border border-slate-900 leading-tight">
          <thead>
            <tr className="bg-slate-50 text-slate-900 font-bold text-center">
              <th className="border border-slate-900 p-1 w-12">No. (Adm)</th>
              <th className="border border-slate-900 p-1 w-40">Name of the Pupil (in full)</th>
              <th className="border border-slate-900 p-1 w-24">AADHAAR No</th>
              <th className="border border-slate-900 p-1 w-12">Sex</th>
              <th className="border border-slate-900 p-1 w-20">Mother Tongue</th>
              <th className="border border-slate-900 p-1 w-32">DOB (Figures & Words)</th>
              <th className="border border-slate-900 p-1 w-24">Nationality & State</th>
              <th className="border border-slate-900 p-1 w-16">Relgn</th>
              <th className="border border-slate-900 p-1 w-16">Caste</th>
              <th className="border border-slate-900 p-1 w-40">Parents / Guardian Name & Aadhaar</th>
              <th className="border border-slate-900 p-1 w-20">Occup.</th>
              <th className="border border-slate-900 p-1 w-32">Residence</th>
              <th className="border border-slate-900 p-1 w-32">Prv School & Class</th>
              <th className="border border-slate-900 p-1 w-20">Adm Date</th>
              <th className="border border-slate-900 p-1 w-20">Class on Adm</th>
              <th className="border border-slate-900 p-1 w-24">TC/RS Attached (No/Date)</th>
              <th className="border border-slate-900 p-1 w-32">Ident. Marks</th>
              <th className="border border-slate-900 p-1 w-16">Med.</th>
              <th className="border border-slate-900 p-1 w-20">Class Leaving</th>
              <th className="border border-slate-900 p-1 w-20">Date Leaving</th>
              <th className="border border-slate-900 p-1 w-24">Reason of Leaving</th>
              <th className="border border-slate-900 p-1 w-24">TC/RS Issued (No/Date)</th>
              <th className="border border-slate-900 p-1 w-32">Next School</th>
              <th className="border border-slate-900 p-1 w-24">Sign. of Head</th>
              <th className="border border-slate-900 p-1 w-32">Remarks</th>
            </tr>
          </thead>
          <tbody className="font-medium text-slate-800">
            {filteredStudents.map((s) => {
              const dobWords = new Date(s.dob).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' });
              return (
                <tr key={s.id} className="hover:bg-slate-50">
                  <td className="border border-slate-900 p-1 text-center font-bold">{s.admissionNumber}</td>
                  <td className="border border-slate-900 p-1 font-bold">{s.name}</td>
                  <td className="border border-slate-900 p-1 text-center font-mono">{s.aadhaar}</td>
                  <td className="border border-slate-900 p-1 text-center">{s.gender}</td>
                  <td className="border border-slate-900 p-1">{s.motherTongue || ''}</td>
                  <td className="border border-slate-900 p-1 text-[9px] leading-none">
                    {s.dob}<br/>
                    <span className="italic">{dobWords}</span>
                  </td>
                  <td className="border border-slate-900 p-1">{s.nationality || 'Indian'} - {s.state || 'A.P.'}</td>
                  <td className="border border-slate-900 p-1 text-center">{s.religion}</td>
                  <td className="border border-slate-900 p-1 text-center">{s.caste}</td>
                  <td className="border border-slate-900 p-1 leading-tight">
                    <div className="border-b border-slate-200 pb-0.5">F: {s.fatherName}</div>
                    <div className="pt-0.5">M: {s.motherName}</div>
                  </td>
                  <td className="border border-slate-900 p-1">{s.occupation || ''}</td>
                  <td className="border border-slate-900 p-1 text-[9px]">{s.address}</td>
                  <td className="border border-slate-900 p-1">{s.previousSchool || ''} / {s.previousClass || ''}</td>
                  <td className="border border-slate-900 p-1 text-center">{s.firstAdmission?.dateOfAdmission || ''}</td>
                  <td className="border border-slate-900 p-1 text-center">{s.firstAdmission?.class || ''}</td>
                  <td className="border border-slate-900 p-1">{s.tcNumberDate || (s.tcAttached ? 'YES' : '')}</td>
                  <td className="border border-slate-900 p-1 text-[9px]">{s.identificationMarks || ''}</td>
                  <td className="border border-slate-900 p-1 text-center">{s.firstAdmission?.medium || 'English'}</td>
                  <td className="border border-slate-900 p-1 text-center">{s.classOnLeaving || (s.status === 'TC Issued' ? 'N/A' : '')}</td>
                  <td className="border border-slate-900 p-1 text-center">{s.dateOfLeaving || ''}</td>
                  <td className="border border-slate-900 p-1">{s.reasonForLeaving || ''}</td>
                  <td className="border border-slate-900 p-1">{s.tcIssuedNumberDate || ''}</td>
                  <td className="border border-slate-900 p-1">{s.nextSchool || ''}</td>
                  <td className="border border-slate-900 p-1"></td>
                  <td className="border border-slate-900 p-1 italic">{s.remarks || ''}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
