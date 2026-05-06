import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, doc, getDoc, limit } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAcademicYear } from '../../context/AcademicYearContext';
import { Button, Card, Input } from '../../components/UI';
import { Search, Filter, User, MoreHorizontal, Printer, Download } from 'lucide-react';
import { Link } from 'react-router-dom';
import { formatDate, cn } from '../../lib/utils';

export default function StudentList() {
  const { currentYear } = useAcademicYear();
  const [students, setStudents] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState<string>('All');

  const fetchStudents = async () => {
    setLoading(true);
    // 1. Get admissions for current year
    const qA = query(collection(db, 'admissions'), where('academicYear', '==', currentYear));
    const aSnap = await getDocs(qA);
    const admissions = aSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

    // 2. Fetch full student records for these admissions
    const studentData = await Promise.all(admissions.map(async (adm: any) => {
      const sRef = doc(db, 'students', adm.studentId);
      const sSnap = await getDoc(sRef);
      return { ...sSnap.data(), ...adm, admissionId: adm.id };
    }));

    setStudents(studentData);
    setLoading(false);
  };

  useEffect(() => {
    fetchStudents();
  }, [currentYear]);

  const filteredStudents = students.filter(s => {
    const matchesSearch = s.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.admissionNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.class?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'All' || s.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Student Directory</h1>
          <p className="text-slate-500">Showing all records for academic year {currentYear}</p>
        </div>
        <div className="flex gap-2">
            <Button variant="outline" icon={Printer}>Print List</Button>
            <Button variant="outline" icon={Download}>Export Excel</Button>
        </div>
      </div>

      <Card className="p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text" 
              placeholder="Search by student name, admission number, or class..."
              className="w-full pl-10 pr-4 py-2 rounded-lg border-slate-200 focus:ring-blue-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex gap-2 min-w-[150px]">
             <select 
               value={statusFilter}
               onChange={(e) => setStatusFilter(e.target.value)}
               className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none"
             >
               <option value="All">All Status</option>
               <option value="Active">Active</option>
               <option value="Left">Left School</option>
               <option value="TC Issued">TC Issued</option>
             </select>
          </div>
          <Button variant="outline" icon={Filter}>Filters</Button>
        </div>
      </Card>

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Admission No</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Student Name</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Class/Sec</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Phone</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {loading ? (
                <tr><td colSpan={6} className="px-6 py-8 text-center text-slate-500">Loading student records...</td></tr>
              ) : filteredStudents.length === 0 ? (
                <tr><td colSpan={6} className="px-6 py-8 text-center text-slate-500">No students found.</td></tr>
              ) : filteredStudents.map((student) => (
                <tr key={student.admissionId} className="hover:bg-slate-50 transition-colors group">
                  <td className="px-6 py-4 font-mono text-sm text-slate-600">{student.admissionNumber}</td>
                  <td className="px-6 py-4">
                     <div className="font-bold text-slate-900">{student.name}</div>
                     <div className="text-xs text-slate-500">{student.gender} • {formatDate(student.dob)}</div>
                  </td>
                  <td className="px-6 py-4">
                     <span className="px-2 py-1 bg-blue-50 text-blue-700 rounded-md text-xs font-bold">
                       Class {student.class}-{student.section || 'A'}
                     </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600">{student.phone}</td>
                  <td className="px-6 py-4">
                     <span className={cn(
                       "px-2 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border",
                       student.status === 'Active' ? 'bg-green-50 text-green-700 border-green-100' : 
                       student.status === 'Left' ? 'bg-orange-50 text-orange-700 border-orange-100' :
                       student.status === 'TC Issued' ? 'bg-purple-50 text-purple-700 border-purple-100' :
                       'bg-red-50 text-red-700 border-red-100'
                     )}>
                       {student.status}
                     </span>
                  </td>
                  <td className="px-6 py-4">
                     <Link to={`/students/details/${student.studentId}`} className="p-2 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-blue-600 transition-colors inline-block">
                        <MoreHorizontal size={18} />
                     </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
