import React, { useEffect, useState } from 'react';
import { collection, query, where, getDocs, count, getCountFromServer } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { useAcademicYear } from '../context/AcademicYearContext';
import { 
  Users, 
  CreditCard, 
  TrendingUp, 
  UserCheck, 
  Bus, 
  AlertCircle,
  ArrowUpRight
} from 'lucide-react';
import { formatCurrency, cn } from '../lib/utils';

export default function Dashboard() {
  const { currentYear } = useAcademicYear();
  const [stats, setStats] = useState({
    totalStudents: 0,
    newAdmissions: 0,
    totalFees: 0,
    pendingDues: 0,
    transportStudents: 0,
    presentStaff: 0
  });

  useEffect(() => {
    const fetchStats = async () => {
      // Total Students in current year
      const qAdmission = query(collection(db, 'admissions'), where('academicYear', '==', currentYear));
      const admissionSnapshot = await getCountFromServer(qAdmission);
      
      // Transport Students
      const qTransport = query(collection(db, 'admissions'), 
        where('academicYear', '==', currentYear),
        where('transportEnabled', '==', true)
      );
      const transportSnapshot = await getCountFromServer(qTransport);

      // Fee collection (summary from payments)
      const qPayments = query(collection(db, 'payments'), where('academicYear', '==', currentYear));
      const paySnap = await getDocs(qPayments);
      let totalFees = 0;
      paySnap.forEach(doc => totalFees += doc.data().amount);

      setStats({
        totalStudents: admissionSnapshot.data().count,
        newAdmissions: 0, // In real app, filter admissionDate == today
        totalFees: totalFees,
        pendingDues: 500000, // Placeholder
        transportStudents: transportSnapshot.data().count,
        presentStaff: 12
      });
    };
    fetchStats();
  }, [currentYear]);

  const StatCard = ({ title, value, icon: Icon, color, detail }: any) => (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 relative overflow-hidden group hover:shadow-md transition-shadow">
      <div className={`absolute top-0 right-0 w-24 h-24 -mt-8 -mr-8 rounded-full opacity-10 ${color}`}></div>
      <div className="flex justify-between items-start mb-4">
        <div className={`p-3 rounded-xl ${color.replace('bg-', 'bg-opacity-20 text-')}`}>
           <Icon size={24} />
        </div>
        <span className="flex items-center text-xs font-bold text-green-500 bg-green-50 px-2 py-1 rounded-full">
          <ArrowUpRight size={12} className="mr-1" />
          Live
        </span>
      </div>
      <div>
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <h3 className="text-3xl font-extrabold text-slate-900 mt-1">{value}</h3>
        {detail && <p className="text-xs text-slate-400 mt-2">{detail}</p>}
      </div>
    </div>
  );

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Total Students" 
          value={stats.totalStudents} 
          icon={Users} 
          color="bg-blue-600"
          detail="Enrolled in current session"
        />
        <StatCard 
          title="Fees Collected" 
          value={formatCurrency(stats.totalFees)} 
          icon={CreditCard} 
          color="bg-green-600"
          detail="Total payments received"
        />
        <StatCard 
          title="Pending Dues" 
          value={formatCurrency(stats.pendingDues)} 
          icon={AlertCircle} 
          color="bg-red-600"
          detail="Overdue as of today"
        />
        <StatCard 
          title="Transport Usage" 
          value={stats.transportStudents} 
          icon={Bus} 
          color="bg-orange-600"
          detail="Using school vehicles"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
           <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
             <TrendingUp size={20} className="text-blue-600" />
             Admission & Fee Trends
           </h3>
           <div className="h-64 flex items-center justify-center text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
             Collection Chart (Recharts)
           </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
           <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center gap-2">
              <UserCheck size={20} className="text-green-600" />
              Staff Activity
           </h3>
           <div className="space-y-4">
              {[
                { name: 'Dr. Ramesh Kumar', role: 'Principal', status: 'Present', time: '08:50 AM' },
                { name: 'Smt. Lakshmi Devi', role: 'Accountant', status: 'Present', time: '09:05 AM' },
                { name: 'Mr. Satish Varma', role: 'Teacher', status: 'Late', time: '09:45 AM' },
                { name: 'Ms. Anjali Rao', role: 'Clerk', status: 'Present', time: '08:55 AM' },
              ].map((staff, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-bold text-xs">
                      {staff.name[0]}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-800">{staff.name}</p>
                      <p className="text-[10px] text-slate-500 uppercase font-semibold">{staff.role}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={cn("text-xs font-bold", staff.status === 'Late' ? 'text-orange-500' : 'text-green-500')}>{staff.status}</p>
                    <p className="text-[10px] text-slate-400">{staff.time}</p>
                  </div>
                </div>
              ))}
           </div>
        </div>
      </div>
    </div>
  );
}
