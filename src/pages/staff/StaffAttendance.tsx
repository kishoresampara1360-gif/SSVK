import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, where, setDoc, doc, getDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Card, Button } from '../../components/UI';
import { Calendar, CheckCircle, XCircle, Clock, Save, ChevronLeft, ChevronRight } from 'lucide-react';

interface Staff {
  id: string;
  name: string;
  type: string;
  designation: string;
}

interface AttendanceRecord {
  [staffId: string]: 'Present' | 'Absent' | 'Half Day';
}

export default function StaffAttendance() {
  const [staffList, setStaffList] = useState<Staff[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [attendance, setAttendance] = useState<AttendanceRecord>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchStaffAndAttendance();
  }, [selectedDate]);

  const fetchStaffAndAttendance = async () => {
    setLoading(true);
    try {
      // Fetch active staff
      const staffSnap = await getDocs(query(collection(db, 'staff'), where('status', '==', 'Active')));
      const list = staffSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Staff));
      setStaffList(list);

      // Fetch attendance for the day
      const attDoc = await getDoc(doc(db, 'staff_attendance', selectedDate));
      if (attDoc.exists()) {
        setAttendance(attDoc.data().records || {});
      } else {
        // Default all to Present
        const initial: AttendanceRecord = {};
        list.forEach(s => initial[s.id] = 'Present');
        setAttendance(initial);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await setDoc(doc(db, 'staff_attendance', selectedDate), {
        date: selectedDate,
        records: attendance,
        updatedAt: new Date().toISOString()
      });
      alert('Attendance saved successfully');
    } catch (error) {
      alert('Error saving attendance');
    } finally {
      setSaving(false);
    }
  };

  const updateStatus = (staffId: string, status: 'Present' | 'Absent' | 'Half Day') => {
    setAttendance(prev => ({ ...prev, [staffId]: status }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Staff Attendance</h1>
          <p className="text-slate-500 text-sm">Mark daily attendance for all staff</p>
        </div>
        <div className="flex items-center gap-4 bg-white p-2 rounded-xl border border-slate-200">
           <Button variant="ghost" size="sm" onClick={() => {
             const d = new Date(selectedDate);
             d.setDate(d.getDate() - 1);
             setSelectedDate(d.toISOString().split('T')[0]);
           }}>
             <ChevronLeft size={16} />
           </Button>
           <input 
             type="date" 
             value={selectedDate} 
             onChange={(e) => setSelectedDate(e.target.value)}
             className="border-none font-bold text-slate-700 focus:ring-0"
           />
           <Button variant="ghost" size="sm" onClick={() => {
             const d = new Date(selectedDate);
             d.setDate(d.getDate() + 1);
             setSelectedDate(d.toISOString().split('T')[0]);
           }}>
             <ChevronRight size={16} />
           </Button>
        </div>
      </div>

      <Card className="overflow-hidden border-slate-100">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Staff Name</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Type</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr>
                  <td colSpan={3} className="px-6 py-12 text-center text-slate-400">Loading...</td>
                </tr>
              ) : staffList.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-bold text-slate-800">{s.name}</div>
                    <div className="text-xs text-slate-500">{s.designation}</div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`text-[10px] uppercase font-black px-2 py-1 rounded ${s.type === 'Teaching' ? 'bg-blue-50 text-blue-600' : 'bg-emerald-50 text-emerald-600'}`}>
                      {s.type}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex justify-center gap-2">
                      <Button 
                         id={`att-present-${s.id}`}
                         variant={attendance[s.id] === 'Present' ? 'primary' : 'outline'}
                         size="sm"
                         onClick={() => { console.log('Marking present:', s.name); updateStatus(s.id, 'Present'); }}
                         className={attendance[s.id] === 'Present' ? 'bg-green-600 border-none hover:bg-green-700' : ''}
                      >
                         <CheckCircle size={14} className={attendance[s.id] === 'Present' ? 'text-white' : 'text-green-500'} /> Present
                      </Button>
                      <Button 
                         id={`att-half-${s.id}`}
                         variant={attendance[s.id] === 'Half Day' ? 'primary' : 'outline'}
                         size="sm"
                         onClick={() => { console.log('Marking half day:', s.name); updateStatus(s.id, 'Half Day'); }}
                         className={attendance[s.id] === 'Half Day' ? 'bg-amber-500 border-none hover:bg-amber-600' : ''}
                      >
                         <Clock size={14} className={attendance[s.id] === 'Half Day' ? 'text-white' : 'text-amber-500'} /> Half Day
                      </Button>
                      <Button 
                         id={`att-absent-${s.id}`}
                         variant={attendance[s.id] === 'Absent' ? 'primary' : 'outline'}
                         size="sm"
                         onClick={() => { console.log('Marking absent:', s.name); updateStatus(s.id, 'Absent'); }}
                         className={attendance[s.id] === 'Absent' ? 'bg-red-500 border-none hover:bg-red-600' : ''}
                      >
                         <XCircle size={14} className={attendance[s.id] === 'Absent' ? 'text-white' : 'text-red-500'} /> Absent
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="bg-slate-50 p-4 border-t border-slate-100 flex justify-end">
          <Button id="btn-save-attendance" icon={Save} onClick={handleSave} loading={saving}>Save Attendance</Button>
        </div>
      </Card>
    </div>
  );
}
