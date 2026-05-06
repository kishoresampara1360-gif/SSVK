import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAcademicYear } from '../../context/AcademicYearContext';
import { Card, Button, Input } from '../../components/UI';
import { Search, Save, Award, ArrowRight } from 'lucide-react';
import { formatCurrency } from '../../lib/utils';

export default function MarksheetManagement() {
  const { currentYear } = useAcademicYear();
  const [selectedExam, setSelectedExam] = useState<string>('');
  const [selectedClass, setSelectedClass] = useState('1');
  const [exams, setExams] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [marks, setMarks] = useState<Record<string, Record<string, number>>>({}); // studentId -> { subject -> score }
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const classes = ['Nursery', 'LKG', 'UKG', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];

  useEffect(() => {
    const fetchExams = async () => {
      const q = query(collection(db, 'exams'), 
        where('academicYear', '==', currentYear),
        where('class', '==', selectedClass)
      );
      const snap = await getDocs(q);
      setExams(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    };
    fetchExams();
  }, [currentYear, selectedClass]);

  useEffect(() => {
    if (!selectedClass || !selectedExam) return;
    const fetchStudents = async () => {
      setLoading(true);
      const qA = query(collection(db, 'admissions'), 
        where('academicYear', '==', currentYear),
        where('class', '==', selectedClass)
      );
      const aSnap = await getDocs(qA);
      const admissions = aSnap.docs.map(d => d.data());

      const sData = await Promise.all(admissions.map(async (adm: any) => {
        const sSnap = await getDoc(doc(db, 'students', adm.studentId));
        return { ...sSnap.data(), id: adm.studentId };
      }));
      setStudents(sData);

      // Fetch existing marks if any
      const qM = query(collection(db, 'marks'), 
        where('examId', '==', selectedExam),
        where('academicYear', '==', currentYear)
      );
      const mSnap = await getDocs(qM);
      const existingMarks: any = {};
      mSnap.forEach(d => {
        const data = d.data();
        existingMarks[data.studentId] = data.subjects;
      });
      setMarks(existingMarks);
      setLoading(false);
    };
    fetchStudents();
  }, [selectedClass, selectedExam, currentYear]);

  const updateMark = (studentId: string, subject: string, value: string) => {
    const score = parseInt(value) || 0;
    setMarks(prev => ({
      ...prev,
      [studentId]: {
        ...(prev[studentId] || {}),
        [subject]: score
      }
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const exam = exams.find(e => e.id === selectedExam);
      await Promise.all(Object.keys(marks).map(studentId => {
        const studentMarks = marks[studentId] || {};
        const total = Object.values(studentMarks).reduce((a: number, b: any) => a + (Number(b) || 0), 0);
        const examTotal = (exam?.subjects?.length || 0) * (Number(exam?.maxMarks) || 100);
        const percentage = examTotal > 0 ? ((total as number) / examTotal) * 100 : 0;
        
        const id = `${selectedExam}_${studentId}`;
        return setDoc(doc(db, 'marks', id), {
          studentId,
          examId: selectedExam,
          academicYear: currentYear,
          subjects: studentMarks,
          total,
          percentage,
          result: percentage >= 35 ? 'Pass' : 'Fail',
          updatedAt: serverTimestamp()
        });
      }));
      alert('Marks updated successfully');
    } catch (error) {
       console.error(error);
       alert('Error saving marks');
    } finally {
       setSaving(false);
    }
  };

  const currentExam = exams.find(e => e.id === selectedExam);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm items-center">
         <Award size={24} className="text-blue-600" />
         <div className="flex-1">
            <h1 className="text-xl font-bold text-slate-900">Marksheet Entry</h1>
            <p className="text-sm text-slate-500 font-medium">Academic Year: {currentYear}</p>
         </div>
         <div className="flex gap-4">
            <select 
              value={selectedExam} 
              onChange={(e) => setSelectedExam(e.target.value)}
              className="rounded-lg border-slate-200"
            >
              <option value="">Select Exam</option>
              {exams.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
            <select 
              value={selectedClass} 
              onChange={(e) => setSelectedClass(e.target.value)}
              className="rounded-lg border-slate-200"
            >
              {classes.map(c => <option key={c} value={c}>Class {c}</option>)}
            </select>
            <Button icon={Save} loading={saving} onClick={handleSave} disabled={!selectedExam}>Save All Marks</Button>
         </div>
      </div>

      {!currentExam ? (
        <Card className="p-12 text-center text-slate-400 font-medium">
           Please select an Exam and Class to start marks entry.
        </Card>
      ) : (
        <Card className="overflow-hidden">
           <div className="overflow-x-auto">
             <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase min-w-[200px]">Student Name</th>
                    {currentExam.subjects.map((sub: string) => (
                      <th key={sub} className="px-4 py-4 text-xs font-bold text-slate-500 uppercase text-center">{sub}</th>
                    ))}
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase text-center">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                    {students.map(s => {
                      const studentMarks = marks[s.id] || {};
                      const total = Object.values(studentMarks).reduce((a: number, b: any) => a + (Number(b) || 0), 0);
                      return (
                        <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                           <td className="px-6 py-4">
                              <p className="font-bold text-slate-800">{s.name}</p>
                              <p className="text-[10px] text-slate-400 font-mono">{s.admissionNumber}</p>
                           </td>
                           {currentExam.subjects.map((sub: string) => (
                             <td key={sub} className="px-4 py-4">
                                <input 
                                  type="number"
                                  className="w-16 mx-auto bg-slate-50 border-slate-200 rounded text-center text-sm font-bold"
                                  value={studentMarks[sub] || ''}
                                  max={currentExam.maxMarks}
                                  onChange={(e) => updateMark(s.id, sub, e.target.value)}
                                />
                             </td>
                           ))}
                           <td className="px-6 py-4 text-center">
                              <span className="font-bold text-blue-600">{total}</span>
                           </td>
                        </tr>
                      );
                   })}
                </tbody>
             </table>
           </div>
        </Card>
      )}
    </div>
  );
}
