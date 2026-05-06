import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc, setDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAcademicYear } from '../../context/AcademicYearContext';
import { Card, Button } from '../../components/UI';
import { User, Mail, Phone, MapPin, Calendar, CreditCard, ClipboardList, Award, Bus, Printer } from 'lucide-react';
import { formatCurrency, formatDate, cn } from '../../lib/utils';

export default function StudentDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { currentYear } = useAcademicYear();
  const [student, setStudent] = useState<any>(null);
  const [admission, setAdmission] = useState<any>(null);
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;
      setLoading(true);
      
      // Student Master
      const sSnap = await getDoc(doc(db, 'students', id));
      if (!sSnap.exists()) {
        navigate('/students');
        return;
      }
      setStudent(sSnap.data());

      // Admission for current year
      const qA = query(collection(db, 'admissions'), where('studentId', '==', id), where('academicYear', '==', currentYear));
      const aSnap = await getDocs(qA);
      setAdmission(aSnap.docs[0]?.data());

      // Payments
      const qP = query(collection(db, 'payments'), where('studentId', '==', id), where('academicYear', '==', currentYear));
      const pSnap = await getDocs(qP);
      setPayments(pSnap.docs.map(d => d.data()));

      setLoading(false);
    };
    fetchData();
  }, [id, currentYear]);

  const handleIssueTC = async () => {
    if (!id || !student) return;
    if (confirm('Are you sure you want to issue TC for this student? This will change status to TC Issued.')) {
      try {
        const leavingData = {
          status: 'TC Issued' as const,
          classOnLeaving: admission?.class || 'N/A',
          dateOfLeaving: new Date().toISOString().split('T')[0],
          reasonForLeaving: 'TC Issued',
          tcIssuedNumberDate: `TC/${new Date().getFullYear()}/${student.admissionNumber}`
        };
        await setDoc(doc(db, 'students', id), { ...student, ...leavingData });
        setStudent({ ...student, ...leavingData });
        navigate(`/students/${id}/tc`);
      } catch (err) {
        console.error('Error issuing TC:', err);
      }
    }
  };

  const handleMarkAsLeft = async () => {
    if (!id || !student) return;
    if (confirm('Mark this student as Left the School?')) {
      try {
        const leavingData = {
          status: 'Left' as const,
          classOnLeaving: admission?.class || 'N/A',
          dateOfLeaving: new Date().toISOString().split('T')[0],
          reasonForLeaving: 'Discontinued / Left'
        };
        await setDoc(doc(db, 'students', id), { ...student, ...leavingData });
        setStudent({ ...student, ...leavingData });
      } catch (err) {
        console.error('Error marking as left:', err);
      }
    }
  };

  if (loading) return <div className="p-10 text-center">Loading student profile...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
           <div className="w-16 h-16 rounded-2xl bg-blue-600 text-white flex items-center justify-center text-3xl font-bold shadow-lg shadow-blue-100">
             {student.name[0]}
           </div>
           <div>
              <h1 className="text-2xl font-bold text-slate-900">{student.name}</h1>
              <p className="text-slate-500 font-medium">Adm No: {student.admissionNumber} | Class: {admission?.class || 'N/A'}</p>
              <div className="mt-1 flex items-center gap-2">
                <span className={cn(
                  "px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-widest border",
                  student.status === 'Active' ? "bg-green-50 text-green-700 border-green-100" :
                  student.status === 'Left' ? "bg-orange-50 text-orange-700 border-orange-100" :
                  student.status === 'TC Issued' ? "bg-purple-50 text-purple-700 border-purple-100" :
                  "bg-slate-50 text-slate-700 border-slate-100"
                )}>
                  {student.status}
                </span>
              </div>
           </div>
        </div>
        <div className="flex gap-2">
           <Button variant="outline" icon={Printer} onClick={() => window.print()}>Print Profile</Button>
           <Button>Edit Profile</Button> 
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Details */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="p-6">
             <h3 className="text-lg font-bold text-slate-800 mb-6 border-b pb-2 flex items-center gap-2">
                <User size={20} className="text-blue-600" />
                Personal Information
             </h3>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-8">
                <InfoItem label="Date of Birth" value={formatDate(student.dob)} />
                <InfoItem label="Gender" value={student.gender} />
                <InfoItem label="Aadhaar" value={student.aadhaar || 'Not Provided'} />
                <InfoItem label="Religion" value={student.religion} />
                <InfoItem label="Caste" value={`${student.caste} (${student.subCaste})`} />
                <InfoItem label="Father Name" value={student.fatherName} />
                <InfoItem label="Mother Name" value={student.motherName} />
                <InfoItem label="Phone" value={student.phone} />
                <div className="md:col-span-2">
                   <InfoItem label="Address" value={student.address} />
                </div>
             </div>
          </Card>

          <Card className="p-6">
             <h3 className="text-lg font-bold text-slate-800 mb-6 border-b pb-2 flex items-center gap-2">
                <CreditCard size={20} className="text-green-600" />
                Fee Payment History - {currentYear}
             </h3>
             {payments.length === 0 ? (
                <p className="text-slate-400 text-sm italic">No payments recorded for this session.</p>
             ) : (
                <div className="space-y-4">
                   {payments.map((p, i) => (
                     <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-slate-50 border border-slate-100">
                        <div>
                           <p className="font-bold text-slate-800">{formatCurrency(p.amount)}</p>
                           <p className="text-[10px] text-slate-400 font-mono uppercase">{p.receiptNumber} • {p.mode}</p>
                        </div>
                        <div className="text-right">
                           <p className="text-xs font-medium text-slate-600">{formatDate(p.date)}</p>
                           <button className="text-blue-600 text-[10px] font-bold hover:underline">Reprint Receipt</button>
                        </div>
                     </div>
                   ))}
                </div>
             )}
          </Card>
        </div>

        {/* Right Column - Status */}
        <div className="space-y-6">
           <Card className="p-6 bg-slate-900 text-white">
              <h3 className="font-bold text-lg mb-4 text-blue-400">Current Status</h3>
              <div className="space-y-4">
                 <StatusCard label="Academic Result" val="PENDING" icon={Award} />
                 <StatusCard label="Attendance" val="88%" icon={ClipboardList} />
                 <StatusCard label="Transport" val={admission?.transportEnabled ? 'ACTIVE' : 'NOT AVAILED'} icon={Bus} />
              </div>
           </Card>

           <Card className="p-6">
              <h3 className="font-bold text-slate-800 mb-4 tracking-tighter uppercase text-sm font-black">Quick Actions</h3>
              <div className="grid grid-cols-2 gap-3">
                 <QuickAction label="Issue TC" color="text-red-600" onClick={handleIssueTC} />
                 <QuickAction label="Promote" color="text-green-600" onClick={() => navigate('/students/promote')} />
                 <QuickAction label="Left School" color="text-orange-600" onClick={handleMarkAsLeft} />
                 <QuickAction label="View Result" color="text-blue-600" />
                 {student.status === 'TC Issued' && (
                    <div className="col-span-2">
                       <QuickAction 
                          label="Print / Download TC" 
                          color="text-purple-600 w-full" 
                          onClick={() => navigate(`/students/${id}/tc`)} 
                        />
                    </div>
                 )}
              </div>
           </Card>
        </div>
      </div>
    </div>
  );
}

const InfoItem = ({ label, value }: { label: string; value: string }) => (
  <div className="flex flex-col">
    <span className="text-xs text-slate-400 font-medium uppercase">{label}</span>
    <span className="text-slate-800 font-semibold">{value}</span>
  </div>
);

const StatusCard = ({ label, val, icon: Icon }: any) => (
  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-800 border border-slate-700">
     <div className="flex items-center gap-3">
        <Icon size={18} className="text-slate-400" />
        <span className="text-sm font-medium">{label}</span>
     </div>
     <span className="font-bold text-sm">{val}</span>
  </div>
);

const QuickAction = ({ label, color, onClick }: any) => (
  <button 
    onClick={onClick}
    className={cn("p-2.5 rounded-xl bg-white border border-slate-200 text-xs font-black uppercase tracking-tight hover:bg-slate-50 transition-all text-center", color)}
  >
    {label}
  </button>
);
