import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, addDoc, serverTimestamp, doc, getDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAcademicYear } from '../../context/AcademicYearContext';
import { Button, Checkbox } from '../../components/UI';
import { UserCheck, ArrowRight, Loader2, Search, CheckCircle2 } from 'lucide-react';
import { Student, Admission } from '../../types';

const CLASSES = [
  'Nursery', 'LKG', 'UKG',
  '1st Class', '2nd Class', '3rd Class', '4th Class', '5th Class',
  '6th Class', '7th Class', '8th Class', '9th Class', '10th Class'
];

export default function PromoteStudents() {
  const { availableYears, currentYear } = useAcademicYear();
  const [fromYear, setFromYear] = useState('2023-24');
  const [toYear, setToYear] = useState(currentYear);
  const [fromClass, setFromClass] = useState('LKG');
  const [toClass, setToClass] = useState('UKG');
  
  const [students, setStudents] = useState<(Student & { admissionId: string })[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [promoting, setPromoting] = useState(false);
  const [success, setSuccess] = useState('');

  const fetchStudents = async () => {
    setLoading(true);
    setSuccess('');
    setSelectedIds([]);
    try {
      // 1. Get admissions for the selected fromYear and fromClass
      const admissionQuery = query(
        collection(db, 'admissions'),
        where('academicYear', '==', fromYear),
        where('class', '==', fromClass)
      );
      const admissionSnap = await getDocs(admissionQuery);
      
      const studentData: (Student & { admissionId: string })[] = [];
      
      for (const adDoc of admissionSnap.docs) {
        const ad = adDoc.data() as Admission;
        const studentSnap = await getDoc(doc(db, 'students', ad.studentId));
        if (studentSnap.exists()) {
          const student = studentSnap.data() as Student;
          if (student.status === 'Active') {
            studentData.push({ ...student, admissionId: adDoc.id });
          }
        }
      }
      
      setStudents(studentData);
    } catch (err) {
      console.error('Error fetching students:', err);
    } finally {
      setLoading(false);
    }
  };

  const handlePromote = async () => {
    if (selectedIds.length === 0) return;
    setPromoting(true);
    setSuccess('');
    
    try {
      let count = 0;
      for (const studentId of selectedIds) {
        // Check if already admitted in toYear
        const checkQuery = query(
          collection(db, 'admissions'),
          where('studentId', '==', studentId),
          where('academicYear', '==', toYear)
        );
        const checkSnap = await getDocs(checkQuery);
        
        if (checkSnap.empty) {
          // Add new admission for the toYear
          await addDoc(collection(db, 'admissions'), {
            studentId,
            academicYear: toYear,
            class: toClass,
            section: 'A', // Default section
            dateOfAdmission: new Date().toISOString().split('T')[0],
            medium: 'English',
            transportEnabled: false,
            createdAt: serverTimestamp()
          });
          count++;
        }
      }
      setSuccess(`Successfully promoted ${count} students to ${toClass} for ${toYear}!`);
      setStudents([]);
      setSelectedIds([]);
    } catch (err) {
      console.error('Promotion failed:', err);
    } finally {
      setPromoting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Student Promotion</h1>
          <p className="text-slate-500 font-medium text-sm">Move students from one academic year to the next.</p>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
        <div>
          <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2">From Year</label>
          <select 
            value={fromYear} 
            onChange={(e) => setFromYear(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 h-11 text-sm font-bold outline-none focus:ring-2 focus:ring-blue-500"
          >
            {availableYears.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2">From Class</label>
          <select 
            value={fromClass} 
            onChange={(e) => setFromClass(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 h-11 text-sm font-bold outline-none focus:ring-2 focus:ring-blue-500"
          >
            {CLASSES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="flex items-center justify-center py-2">
          <ArrowRight className="text-slate-300" size={24} />
        </div>
        <Button 
          variant="secondary" 
          icon={Search} 
          onClick={fetchStudents} 
          loading={loading}
          className="h-11 font-black"
        >
          Find Students
        </Button>

        <div>
          <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2">To Year</label>
          <select 
            value={toYear} 
            onChange={(e) => setToYear(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 h-11 text-sm font-bold outline-none focus:ring-2 focus:ring-blue-500"
          >
            {availableYears.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2">To Class</label>
          <select 
            value={toClass} 
            onChange={(e) => setToClass(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 h-11 text-sm font-bold outline-none focus:ring-2 focus:ring-blue-500"
          >
            {CLASSES.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      </div>

      {success && (
        <div className="p-4 bg-green-50 border border-green-100 rounded-xl flex items-center gap-3 text-green-700 font-bold">
          <CheckCircle2 size={20} />
          {success}
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-lg font-black text-slate-900 uppercase tracking-tight">Eligible Students</h2>
          {students.length > 0 && (
            <Button 
              variant="primary" 
              icon={UserCheck} 
              onClick={handlePromote}
              disabled={selectedIds.length === 0 || promoting}
              loading={promoting}
              className="h-10 font-bold"
            >
              Promote Selected ({selectedIds.length})
            </Button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-100 font-black text-[10px] text-slate-400 uppercase tracking-widest">
              <tr>
                <th className="px-6 py-4 w-10">
                  <Checkbox 
                    id="select-all" 
                    checked={students.length > 0 && selectedIds.length === students.length} 
                    onChange={() => {
                      if (selectedIds.length === students.length) setSelectedIds([]);
                      else setSelectedIds(students.map(s => s.id));
                    }}
                  />
                </th>
                <th className="px-6 py-4">Adm. No</th>
                <th className="px-6 py-4">Student Name</th>
                <th className="px-6 py-4">Father Name</th>
                <th className="px-6 py-4">Gender</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {students.map((student) => (
                <tr key={student.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <Checkbox 
                      id={`student-${student.id}`} 
                      checked={selectedIds.includes(student.id)} 
                      onChange={() => {
                        setSelectedIds(prev => prev.includes(student.id) 
                          ? prev.filter(id => id !== student.id) 
                          : [...prev, student.id]
                        );
                      }}
                    />
                  </td>
                  <td className="px-6 py-4 font-mono font-bold text-slate-600">{student.admissionNumber}</td>
                  <td className="px-6 py-4">
                    <div className="font-bold text-slate-900">{student.name}</div>
                  </td>
                  <td className="px-6 py-4 font-medium text-slate-600">{student.fatherName}</td>
                  <td className="px-6 py-4 font-medium text-slate-400">{student.gender}</td>
                </tr>
              ))}
              {!loading && students.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-400 font-medium italic">
                    {fromYear && fromClass ? 'No active students found in this class/year.' : 'Select criteria to find students.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
