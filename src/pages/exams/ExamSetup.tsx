import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAcademicYear } from '../../context/AcademicYearContext';
import { Card, Button, Input } from '../../components/UI';
import { Plus, Save, Calendar, GraduationCap } from 'lucide-react';

export default function ExamSetup() {
  const { currentYear } = useAcademicYear();
  const [exams, setExams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const classes = ['Nursery', 'LKG', 'UKG', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];

  const fetchExams = async () => {
    setLoading(true);
    const q = query(collection(db, 'exams'), where('academicYear', '==', currentYear));
    const snap = await getDocs(q);
    setExams(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    setLoading(false);
  };

  useEffect(() => {
    fetchExams();
  }, [currentYear]);

  const handleAdd = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const data = Object.fromEntries(fd);
    await addDoc(collection(db, 'exams'), {
      ...data,
      academicYear: currentYear,
      subjects: (data.subjects as string).split(',').map(s => s.trim()),
      createdAt: serverTimestamp()
    });
    setShowAdd(false);
    fetchExams();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Exam Setup</h1>
          <p className="text-slate-500">Define examination schedules and subjects for {currentYear}</p>
        </div>
        <Button icon={Plus} onClick={() => setShowAdd(true)}>New Exam</Button>
      </div>

      {showAdd && (
        <Card className="p-6 border-blue-200">
           <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-4">
                <Input name="name" label="Exam Name" required placeholder="e.g. Unit Test - I" />
                <Input name="term" label="Term" placeholder="e.g. Term 1" />
                <div className="flex flex-col">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Class*</label>
                  <select name="class" required className="h-11 rounded-xl border-slate-200 font-medium focus:ring-2 focus:ring-blue-500">
                    <option value="">Select Class</option>
                    {classes.map(c => <option key={c} value={c}>Class {c}</option>)}
                  </select>
                </div>
              </div>
              <Input name="subjects" label="Subjects (comma separated)" required placeholder="English, Maths, Science" className="md:col-span-2" />
              <div className="grid grid-cols-2 gap-4">
                <Input name="maxMarks" label="Max Marks" type="number" required />
                <Input name="passMarks" label="Pass Marks" type="number" required />
              </div>
              <div className="md:col-span-2 flex justify-end gap-2 pt-4">
                 <Button variant="outline" type="button" onClick={() => setShowAdd(false)}>Cancel</Button>
                 <Button type="submit" icon={Save}>Create Exam</Button>
              </div>
           </form>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
             <p>Loading exams...</p>
        ) : exams.map(exam => (
          <Card key={exam.id} className="p-6">
             <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                   <GraduationCap size={20} />
                </div>
                <div>
                   <h3 className="font-bold text-slate-800">{exam.name}</h3>
                   <div className="flex items-center gap-2">
                     <p className="text-xs text-slate-400 font-medium uppercase tracking-wider">{exam.term}</p>
                     <span className="text-[10px] bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full font-black uppercase tracking-tighter">Class {exam.class}</span>
                   </div>
                </div>
             </div>

             <div className="space-y-3">
                <div className="flex justify-between text-sm">
                   <span className="text-slate-500">Subjects</span>
                   <span className="font-medium text-slate-700">{exam.subjects.length} Total</span>
                </div>
                <div className="flex justify-between text-sm">
                   <span className="text-slate-500">Marks Scale</span>
                   <span className="font-medium text-slate-700">{exam.passMarks}/{exam.maxMarks}</span>
                </div>
                <div className="pt-2 flex flex-wrap gap-1">
                   {exam.subjects.map((s: string) => (
                      <span key={s} className="text-[10px] bg-slate-100 px-2 py-0.5 rounded text-slate-600">{s}</span>
                   ))}
                </div>
             </div>

             <div className="mt-6 flex justify-end gap-2">
                <Button variant="outline" size="sm">Edit</Button>
                <Button size="sm">Manage Marks</Button>
             </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
