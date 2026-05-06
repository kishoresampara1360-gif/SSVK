import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, setDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAcademicYear } from '../../context/AcademicYearContext';
import { Card, Button, Select } from '../../components/UI';
import { CalendarCheck, Save, Check, X, User } from 'lucide-react';
import { formatDate, cn } from '../../lib/utils';

export default function StudentAttendance() {
  const { currentYear } = useAcademicYear();
  const [selectedClass, setSelectedClass] = useState('1');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [students, setStudents] = useState<any[]>([]);
  const [attendance, setAttendance] = useState<Record<string, 'Present' | 'Absent' | 'Late' | 'Leave'>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const classes = ['LKG', 'UKG', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];

  const fetchStudents = async () => {
    setLoading(true);
    const qA = query(collection(db, 'admissions'), 
      where('academicYear', '==', currentYear),
      where('class', '==', selectedClass)
    );
    const aSnap = await getDocs(qA);
    const admissions = aSnap.docs.map(d => ({ id: d.id, ...d.data() }));

    const studentData = await Promise.all(admissions.map(async (adm: any) => {
      const sSnap = await getDocs(query(collection(db, 'students'), where('__name__', '==', adm.studentId)));
      return { ...sSnap.docs[0]?.data(), id: adm.studentId };
    }));

    setStudents(studentData);
    
    // Default everyone to Present
    const initial: any = {};
    studentData.forEach(s => initial[s.id] = 'Present');
    setAttendance(initial);
    setLoading(false);
  };

  useEffect(() => {
    fetchStudents();
  }, [selectedClass, currentYear]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await Promise.all(students.map(s => {
        const id = `${date}_${s.id}`;
        return setDoc(doc(db, 'attendance_student', id), {
          date,
          studentId: s.id,
          class: selectedClass,
          status: attendance[s.id],
          academicYear: currentYear,
          updatedAt: serverTimestamp()
        });
      }));
      alert('Attendance saved successfully');
    } catch (error) {
       console.error(error);
       alert('Error saving attendance');
    } finally {
       setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
        <div className="flex items-center gap-4">
           <div className="p-3 bg-blue-100 text-blue-600 rounded-xl">
             <CalendarCheck size={24} />
           </div>
           <div>
             <h1 className="text-xl font-bold text-slate-900">Student Attendance</h1>
             <p className="text-sm text-slate-500 font-medium">Class: {selectedClass} | Date: {formatDate(date)}</p>
           </div>
        </div>
        
        <div className="flex items-center gap-4">
          <input 
            type="date" 
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-lg border-slate-200 text-sm py-2"
          />
          <select 
            value={selectedClass}
            onChange={(e) => setSelectedClass(e.target.value)}
            className="rounded-lg border-slate-200 text-sm py-2"
          >
            {classes.map(c => <option key={c} value={c}>Class {c}</option>)}
          </select>
          <Button icon={Save} loading={saving} onClick={handleSave}>Save Record</Button>
        </div>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Student Name</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase">Current Stat</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase text-center">Mark Attendance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr><td colSpan={3} className="p-10 text-center">Loading class list...</td></tr>
              ) : students.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4 font-bold text-slate-800 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-blue-600">{s.name[0]}</div>
                    {s.name}
                  </td>
                  <td className="px-6 py-4">
                     <span className={cn(
                       "px-2 py-1 rounded text-[10px] font-bold uppercase",
                       attendance[s.id] === 'Present' ? 'bg-green-100 text-green-700' : 
                       attendance[s.id] === 'Absent' ? 'bg-red-100 text-red-700' : 'bg-orange-100 text-orange-700'
                     )}>
                       {attendance[s.id]}
                     </span>
                  </td>
                  <td className="px-6 py-4">
                     <div className="flex justify-center gap-2">
                        {[
                          { label: 'P', val: 'Present', color: 'bg-green-600' },
                          { label: 'A', val: 'Absent', color: 'bg-red-600' },
                          { label: 'L', val: 'Late', color: 'bg-orange-500' },
                          { label: 'O', val: 'Leave', color: 'bg-slate-400' },
                        ].map(st => (
                          <button
                            key={st.val}
                            onClick={() => setAttendance({ ...attendance, [s.id]: st.val as any })}
                            className={cn(
                              "w-8 h-8 rounded-full font-bold text-xs transition-all flex items-center justify-center",
                              attendance[s.id] === st.val ? `${st.color} text-white shadow-lg scale-110` : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                            )}
                          >
                            {st.label}
                          </button>
                        ))}
                     </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
