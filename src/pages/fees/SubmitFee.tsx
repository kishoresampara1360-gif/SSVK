import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, addDoc, serverTimestamp, doc, getDoc, limit, updateDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAcademicYear } from '../../context/AcademicYearContext';
import { Button, Card, Input } from '../../components/UI';
import { Search, CreditCard, Printer, CheckCircle, AlertCircle, Receipt, User, Bus, Tag, Settings } from 'lucide-react';
import { formatCurrency, formatDate } from '../../lib/utils';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

export default function SubmitFee() {
  const { currentYear } = useAcademicYear();
  const [searchTerm, setSearchTerm] = useState('');
  const [students, setStudents] = useState<any[]>([]);
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feeDetails, setFeeDetails] = useState<any>(null);
  const [amount, setAmount] = useState<number>(0);
  const [mode, setMode] = useState('Cash');
  const [transportType, setTransportType] = useState<'None' | 'Local' | 'NonLocal'>('None');
  const [concession, setConcession] = useState<number>(0);

  // Search students for fee submission
  useEffect(() => {
    if (searchTerm.length < 3) return;
    const delayDebounce = setTimeout(async () => {
       setLoading(true);
       const qS = query(collection(db, 'students'), where('status', '==', 'Active'), limit(10));
       const sSnap = await getDocs(qS);
       const results = sSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as any))
         .filter(s => s.name?.toLowerCase().includes(searchTerm.toLowerCase()) || s.admissionNumber?.includes(searchTerm));
       setStudents(results);
       setLoading(false);
    }, 500);
    return () => clearTimeout(delayDebounce);
  }, [searchTerm]);

  const selectStudent = async (student: any) => {
    setSelectedStudent(student);
    setStudents([]);
    setSearchTerm('');
    
    // Get admission details for current year
    const qA = query(collection(db, 'admissions'), 
      where('studentId', '==', student.id), 
      where('academicYear', '==', currentYear)
    );
    const aSnap = await getDocs(qA);
    const admissionData = aSnap.docs[0]?.data();

    if (admissionData) {
       setTransportType(admissionData.transportType || 'None');
       setConcession(admissionData.concession || 0);

       const qF = query(collection(db, 'feeSetup'), 
         where('className', '==', admissionData.class),
         where('academicYear', '==', currentYear)
       );
       const fSnap = await getDocs(qF);
       const setup = fSnap.docs[0]?.data();
       
       const qP = query(collection(db, 'payments'), 
         where('studentId', '==', student.id),
         where('academicYear', '==', currentYear)
       );
       const pSnap = await getDocs(qP);
       let paid = 0;
       pSnap.forEach(d => paid += d.data().amount);

       calculateTotals(admissionData, setup, paid, admissionData.transportType || 'None', admissionData.concession || 0);
    }
  };

  const calculateTotals = (admission: any, setup: any, paid: number, tType: string, conc: number) => {
    if (!setup) return;
    
    const { transportFeeLocal, transportFeeNonLocal, ...baseHeads } = setup.heads;
    
    let baseTotal = Object.values(baseHeads).reduce((a: any, b: any) => a + (Number(b) || 0), 0) as number;
    let tFee = 0;
    if (tType === 'Local') tFee = Number(transportFeeLocal) || 0;
    if (tType === 'NonLocal') tFee = Number(transportFeeNonLocal) || 0;

    const total = baseTotal + tFee - Number(conc);
    
    setFeeDetails({ 
      ...admission, 
      setup, 
      total, 
      paid, 
      due: Math.max(0, total - paid)
    });
    setAmount(Math.max(0, total - paid));
  };

  const updateStudentFeeSettings = async (tType: string, conc: number) => {
    setTransportType(tType as any);
    setConcession(conc);
    if (selectedStudent && feeDetails) {
      calculateTotals(feeDetails, feeDetails.setup, feeDetails.paid, tType, conc);
      
      const qA = query(collection(db, 'admissions'), 
        where('studentId', '==', selectedStudent.id), 
        where('academicYear', '==', currentYear)
      );
      const aSnap = await getDocs(qA);
      if (!aSnap.empty) {
        await updateDoc(doc(db, 'admissions', aSnap.docs[0].id), {
          transportType: tType,
          concession: Number(conc)
        });
      }
    }
  };

  const handlePayment = async () => {
    if (!selectedStudent || amount <= 0) return;
    setSubmitting(true);
    try {
      const receiptNo = `REC-${Date.now()}`;
      await addDoc(collection(db, 'payments'), {
        studentId: selectedStudent.id,
        academicYear: currentYear,
        amount,
        mode,
        date: new Date().toISOString(),
        receiptNumber: receiptNo,
        concession,
        transportType,
        createdAt: serverTimestamp(),
      });

      alert(`Payment Successful! Receipt: ${receiptNo}`);
      generatePDF(receiptNo);
      setSelectedStudent(null);
      setFeeDetails(null);
    } catch (error) {
      console.error(error);
      alert('Error recording payment');
    } finally {
      setSubmitting(false);
    }
  };

  const generatePDF = (receiptNo: string) => {
    const doc = new jsPDF();
    doc.setFontSize(20);
    doc.text('VIDYALEDGER SCHOOL ERP', 105, 20, { align: 'center' });
    doc.setFontSize(10);
    doc.text('Official Fee Receipt', 105, 28, { align: 'center' });
    
    doc.line(20, 35, 190, 35);
    
    doc.text(`Receipt No: ${receiptNo}`, 20, 45);
    doc.text(`Date: ${formatDate(new Date().toISOString())}`, 150, 45);
    
    doc.text(`Student Name: ${selectedStudent.name}`, 20, 55);
    doc.text(`Admn No: ${selectedStudent.admissionNumber}`, 150, 55);
    doc.text(`Class: ${feeDetails.class}`, 20, 65);
    doc.text(`Year: ${currentYear}`, 150, 65);
    
    (doc as any).autoTable({
      startY: 75,
      head: [['Description', 'Amount']],
      body: [
        ['Academic Fee (Base)', formatCurrency(feeDetails.total + concession - (transportType === 'Local' ? feeDetails.setup.heads.transportFeeLocal : transportType === 'NonLocal' ? feeDetails.setup.heads.transportFeeNonLocal : 0))],
        ['Transport Fee', transportType === 'None' ? 'N/A' : formatCurrency(transportType === 'Local' ? feeDetails.setup.heads.transportFeeLocal : feeDetails.setup.heads.transportFeeNonLocal)],
        ['Fee Concession', `-${formatCurrency(concession)}`],
        ['Total Payable', formatCurrency(feeDetails.total)],
        ['Previously Paid', formatCurrency(feeDetails.paid)],
        ['Current Payment', formatCurrency(amount)],
        ['Balance Remaining', formatCurrency(feeDetails.due - amount)],
      ],
    });
    
    doc.text('This is a computer generated receipt.', 105, 170, { align: 'center' });
    doc.save(`Receipt_${receiptNo}.pdf`);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-slate-900">Submit Fee Payment</h1>

      <Card className="p-1">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
          <input 
            type="text" 
            placeholder="Search by student name or admission number to start..." 
            className="w-full pl-12 pr-4 py-4 border-none text-lg focus:ring-0"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        {students.length > 0 && (
          <div className="border-t border-slate-100 bg-slate-50 p-2 space-y-1">
            {students.map(s => (
              <button 
                key={s.id} 
                onClick={() => selectStudent(s)}
                className="w-full text-left p-3 hover:bg-white rounded-lg transition-colors flex justify-between items-center"
              >
                <div>
                  <span className="font-bold text-slate-800">{s.name}</span>
                  <span className="ml-2 text-xs text-slate-400 font-mono">({s.admissionNumber})</span>
                </div>
                <User size={16} className="text-slate-400" />
              </button>
            ))}
          </div>
        )}
      </Card>

      {selectedStudent && feeDetails && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
           <div className="space-y-6">
             <Card className="p-6">
                <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                  <Settings size={18} className="text-blue-600" />
                  Fee Personalization
                </h3>
                <div className="space-y-4">
                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1">
                      <Bus size={12} /> Transport Facility
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {['None', 'Local', 'NonLocal'].map(t => (
                        <button
                          key={t}
                          onClick={() => updateStudentFeeSettings(t, concession)}
                          className={`py-2 px-1 rounded-lg text-[10px] font-bold border transition-all ${
                            transportType === t 
                            ? 'bg-blue-600 border-blue-600 text-white shadow-md' 
                            : 'bg-white border-slate-200 text-slate-600 hover:border-blue-400'
                          }`}
                        >
                          {t === 'NonLocal' ? 'NON-LOCAL' : t.toUpperCase()}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1">
                      <Tag size={12} /> Fee Concession (Discount)
                    </label>
                    <div className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">₹</span>
                      <input 
                        type="number"
                        value={concession}
                        onChange={(e) => updateStudentFeeSettings(transportType, Number(e.target.value) || 0)}
                        className="w-full pl-8 pr-4 py-2 bg-slate-50 border-slate-200 rounded-lg text-sm font-bold text-blue-600 focus:bg-white transition-all"
                        placeholder="Enter discount amount..."
                      />
                    </div>
                  </div>
                </div>
             </Card>

             <Card className="p-6">
               <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                 <Receipt size={18} className="text-blue-600" />
                 Summary for Class {feeDetails.class}
               </h3>
               <div className="space-y-3">
                 <div className="flex justify-between text-sm">
                   <span className="text-slate-500">Base Fees</span>
                   <span className="font-bold">{formatCurrency(feeDetails.total + concession - (transportType === 'Local' ? feeDetails.setup.heads.transportFeeLocal : transportType === 'NonLocal' ? feeDetails.setup.heads.transportFeeNonLocal : 0))}</span>
                 </div>
                 {transportType !== 'None' && (
                   <div className="flex justify-between text-sm">
                     <span className="text-slate-500">Transport Fee ({transportType})</span>
                     <span className="font-bold">{formatCurrency(transportType === 'Local' ? feeDetails.setup.heads.transportFeeLocal : feeDetails.setup.heads.transportFeeNonLocal)}</span>
                   </div>
                 )}
                 {concession > 0 && (
                   <div className="flex justify-between text-sm">
                     <span className="text-slate-500">Fee Concession</span>
                     <span className="font-bold text-red-600">-{formatCurrency(concession)}</span>
                   </div>
                 )}
                 <div className="pt-2 border-t flex justify-between text-blue-600">
                    <span className="font-bold">Net Annual Fee</span>
                    <span className="font-black">{formatCurrency(feeDetails.total)}</span>
                 </div>
                 <div className="flex justify-between text-sm">
                   <span className="text-slate-500">Amount Paid So Far</span>
                   <span className="font-bold text-green-600">{formatCurrency(feeDetails.paid)}</span>
                 </div>
                 <div className="border-t pt-3 flex justify-between">
                   <span className="font-bold text-slate-800">Total Pending Dues</span>
                   <span className="font-bold text-red-600 text-lg">{formatCurrency(feeDetails.due)}</span>
                 </div>
               </div>
             </Card>
           </div>

           <div className="space-y-6">
             <Card className="p-6 border-blue-200 border-2">
               <h3 className="font-bold text-slate-800 mb-4">Confirm Payment</h3>
               <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Payment Amount (INR)</label>
                    <input 
                      type="number" 
                      value={amount}
                      onChange={(e) => setAmount(Number(e.target.value))}
                      className="w-full text-2xl font-bold rounded-lg border-slate-200 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Payment Mode</label>
                    <select 
                      value={mode}
                      onChange={(e) => setMode(e.target.value)}
                      className="w-full rounded-lg border-slate-200"
                    >
                      <option>Cash</option>
                      <option>UPI</option>
                      <option>Bank Transfer</option>
                      <option>Card</option>
                    </select>
                  </div>
                  <Button 
                    className="w-full py-4 text-lg" 
                    icon={CreditCard} 
                    loading={submitting}
                    onClick={handlePayment}
                  >
                    Confirm & Generate Receipt
                  </Button>
               </div>
             </Card>

             <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 italic text-xs text-blue-600 flex gap-2">
               <AlertCircle size={14} className="shrink-0" />
               Note: Concessions and transport changes are automatically saved to student profile.
             </div>
           </div>
        </div>
      )}
    </div>
  );
}
