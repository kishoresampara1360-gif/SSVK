import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAcademicYear } from '../../context/AcademicYearContext';
import { Card, Button, Input } from '../../components/UI';
import { Search, Printer, Ticket, Download } from 'lucide-react';
import { formatDate } from '../../lib/utils';
import jsPDF from 'jspdf';

export default function AdmitCardDownload() {
  const { currentYear } = useAcademicYear();
  const [searchTerm, setSearchTerm] = useState('');
  const [students, setStudents] = useState<any[]>([]);
  const [selectedExam, setSelectedExam] = useState<string>('');
  const [exams, setExams] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchExams = async () => {
      const q = query(collection(db, 'exams'), where('academicYear', '==', currentYear));
      const snap = await getDocs(q);
      setExams(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    };
    fetchExams();
  }, [currentYear]);

  useEffect(() => {
    if (searchTerm.length < 3) return;
    const delay = setTimeout(async () => {
       setLoading(true);
       const qS = query(collection(db, 'students'), where('status', '==', 'Active'));
       const sSnap = await getDocs(qS);
       const results = sSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as any))
         .filter(s => s.name?.toLowerCase().includes(searchTerm.toLowerCase()) || s.admissionNumber?.includes(searchTerm));
       setStudents(results);
       setLoading(false);
    }, 500);
    return () => clearTimeout(delay);
  }, [searchTerm]);

  const generateAdmitCard = async (student: any) => {
    const exam = exams.find(e => e.id === selectedExam);
    if (!exam) return alert('Select an exam first');

    const doc = new jsPDF('p', 'mm', 'a5'); // A5 size is common for admit cards
    doc.setFontSize(16);
    doc.text('VIDYALEDGER SCHOOL ERP', 74, 15, { align: 'center' });
    doc.setFontSize(10);
    doc.text('EXAMINATION ADMIT CARD', 74, 22, { align: 'center' });
    doc.line(10, 25, 138, 25);

    doc.text(`Exam: ${exam.name}`, 15, 35);
    doc.text(`Term: ${exam.term}`, 100, 35);
    doc.text(`Session: ${currentYear}`, 15, 42);

    doc.setFillColor(240, 240, 240);
    doc.rect(10, 48, 128, 20, 'F');
    doc.setFontSize(12);
    doc.text(`Student: ${student.name}`, 15, 56);
    doc.text(`Admn No: ${student.admissionNumber}`, 15, 63);

    doc.setFontSize(10);
    doc.text('Subjects Included:', 15, 78);
    let y = 85;
    exam.subjects.forEach((s: string) => {
      doc.text(`• ${s}`, 20, y);
      y += 7;
    });

    doc.setFontSize(8);
    doc.text('Instructions:', 15, 120);
    doc.text('1. Bring this card to the exam hall.', 15, 125);
    doc.text('2. Report 15 minutes before the start time.', 15, 130);

    doc.line(100, 180, 140, 180);
    doc.text('Principal Signature', 105, 185);

    doc.save(`AdmitCard_${student.admissionNumber}.pdf`);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="text-center">
         <Ticket size={48} className="mx-auto text-blue-600 mb-2" />
         <h1 className="text-2xl font-bold text-slate-800">Print Admit Cards</h1>
         <p className="text-slate-500">Search student and generate examination entry pass</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
         <Card className="p-1">
           <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
              <input 
                type="text" 
                placeholder="Student name or number..." 
                className="w-full pl-12 pr-4 py-4 border-none"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
           </div>
         </Card>
         <select 
           value={selectedExam}
           onChange={(e) => setSelectedExam(e.target.value)}
           className="rounded-xl border-slate-200 shadow-sm"
         >
           <option value="">Select Examination</option>
           {exams.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
         </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {students.map(s => (
          <Card key={s.id} className="p-6 flex items-center justify-between">
             <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center font-bold text-lg text-slate-600">
                   {s.name[0]}
                </div>
                <div>
                   <h4 className="font-bold text-slate-900">{s.name}</h4>
                   <p className="text-xs text-slate-400 font-mono">{s.admissionNumber}</p>
                </div>
             </div>
             <Button 
               icon={Download} 
               size="sm" 
               disabled={!selectedExam}
               onClick={() => generateAdmitCard(s)}
             >
               Admit Card
             </Button>
          </Card>
        ))}
      </div>
    </div>
  );
}
