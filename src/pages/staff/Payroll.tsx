import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, where, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Card, Button, Select } from '../../components/UI';
import { DollarSign, Printer, Download, Calculator, Calendar, History, User } from 'lucide-react';

interface Staff {
  id: string;
  name: string;
  basicSalary: number;
  type: string;
  designation: string;
}

interface MonthlySummary {
  staffId: string;
  absents: number;
  deduction: number;
  netSalary: number;
  paid: boolean;
}

export default function Payroll() {
  const [staff, setStaff] = useState<Staff[]>([]);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [summaries, setSummaries] = useState<Record<string, MonthlySummary>>({});
  const [loading, setLoading] = useState(true);
  const [paidSalaries, setPaidSalaries] = useState<any[]>([]);

  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  useEffect(() => {
    calculatesummaries();
  }, [selectedMonth, selectedYear]);

  const calculatesummaries = async () => {
    setLoading(true);
    try {
      // 1. Fetch staff
      const staffSnap = await getDocs(query(collection(db, 'staff'), where('status', '==', 'Active')));
      const staffList = staffSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Staff));
      setStaff(staffList);

      // 2. Fetch all attendance for that month
      const startDate = `${selectedYear}-${(selectedMonth + 1).toString().padStart(2, '0')}-01`;
      const endDate = `${selectedYear}-${(selectedMonth + 1).toString().padStart(2, '0')}-31`;
      
      const attSnap = await getDocs(query(
        collection(db, 'staff_attendance'),
        where('date', '>=', startDate),
        where('date', '<=', endDate)
      ));

      // 3. Aggregate absents
      const absentCounts: Record<string, number> = {};
      attSnap.docs.forEach(doc => {
        const records = doc.data().records || {};
        Object.entries(records).forEach(([staffId, status]) => {
          if (!absentCounts[staffId]) absentCounts[staffId] = 0;
          if (status === 'Absent') absentCounts[staffId] += 1;
          if (status === 'Half Day') absentCounts[staffId] += 0.5;
        });
      });

      // 4. Fetch already paid salaries for this month
      const monthYearId = `${selectedYear}-${selectedMonth}`;
      const paidSnap = await getDocs(query(
        collection(db, 'staff_salaries'),
        where('monthYear', '==', monthYearId)
      ));
      const paidMap: Record<string, any> = {};
      paidSnap.docs.forEach(doc => paidMap[doc.data().staffId] = doc.data());
      setPaidSalaries(paidSnap.docs.map(doc => doc.data()));

      // 5. Build summaries
      const newSummaries: Record<string, MonthlySummary> = {};
      staffList.forEach(s => {
        const absents = absentCounts[s.id] || 0;
        const freeLeaves = 1;
        const chargeableAbsents = Math.max(0, absents - freeLeaves);
        const dailyRate = s.basicSalary / 30;
        const deduction = Math.round(chargeableAbsents * dailyRate);
        const netSalary = s.basicSalary - deduction;

        newSummaries[s.id] = {
          staffId: s.id,
          absents,
          deduction,
          netSalary,
          paid: !!paidMap[s.id]
        };
      });

      setSummaries(newSummaries);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handlePaySalary = async (staffMember: Staff, summary: MonthlySummary) => {
    if (summary.paid) return;
    
    try {
      const monthYearId = `${selectedYear}-${selectedMonth}`;
      await addDoc(collection(db, 'staff_salaries'), {
        staffId: staffMember.id,
        staffName: staffMember.name,
        monthYear: monthYearId,
        month: months[selectedMonth],
        year: selectedYear,
        basicSalary: staffMember.basicSalary,
        absents: summary.absents,
        deduction: summary.deduction,
        netSalary: summary.netSalary,
        paymentDate: new Date().toISOString(),
        createdAt: serverTimestamp()
      });
      alert(`Salary paid to ${staffMember.name}`);
      calculatesummaries();
    } catch (error) {
      alert('Error paying salary');
    }
  };

  const printSalarySlip = (staffMember: Staff, summary: MonthlySummary) => {
    console.log('Printing slip for:', staffMember.name);
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Pop-up blocked! Please allow pop-ups for this site to print salary slips.');
      return;
    }

    const html = `
      <html>
        <head>
          <title>Salary Slip - ${staffMember.name}</title>
          <style>
            body { font-family: sans-serif; padding: 40px; color: #334155; }
            .header { text-align: center; border-bottom: 2px solid #e2e8f0; padding-bottom: 20px; margin-bottom: 30px; }
            .school-name { font-size: 24px; font-weight: 900; text-transform: uppercase; margin: 0; }
            .slip-title { font-size: 14px; font-weight: bold; color: #64748b; margin-top: 5px; }
            .details { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 30px; }
            .field { display: flex; justify-content: space-between; border-bottom: 1px dotted #e2e8f0; padding: 5px 0; }
            .field-label { color: #94a3b8; font-size: 12px; font-weight: bold; text-transform: uppercase; }
            .field-value { font-weight: bold; }
            .table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            .table th { background: #f8fafc; text-align: left; padding: 12px; font-size: 12px; border-bottom: 2px solid #e2e8f0; }
            .table td { padding: 12px; border-bottom: 1px solid #f1f5f9; font-weight: bold; }
            .net-pay { background: #f1f5f9; font-size: 18px; margin-top: 30px; padding: 20px; display: flex; justify-content: space-between; border-radius: 8px; }
            .footer { margin-top: 50px; display: flex; justify-content: space-between; }
            .sig { border-top: 1px solid #334155; padding-top: 10px; width: 150px; text-align: center; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1 class="school-name">Sri Srinivasa Vidya Kshetra</h1>
            <p class="slip-title">Salary Slip for ${months[selectedMonth]} ${selectedYear}</p>
          </div>
          <div class="details">
            <div class="field"><span class="field-label">Employee Name</span><span class="field-value">${staffMember.name}</span></div>
            <div class="field"><span class="field-label">Designation</span><span class="field-value">${staffMember.designation}</span></div>
            <div class="field"><span class="field-label">Staff Category</span><span class="field-value">${staffMember.type}</span></div>
            <div class="field"><span class="field-label">Payment Date</span><span class="field-value">${new Date().toLocaleDateString()}</span></div>
          </div>
          <table class="table">
            <thead>
              <tr><th>EARNINGS</th><th>AMOUNT</th></tr>
            </thead>
            <tbody>
              <tr><td>Basic Salary</td><td>₹${(staffMember.basicSalary || 0).toLocaleString()}</td></tr>
            </tbody>
          </table>
          <table class="table" style="margin-top: 40px">
            <thead>
              <tr><th>DEDUCTIONS</th><th>UNITS</th><th>AMOUNT</th></tr>
            </thead>
            <tbody>
              <tr><td>Absents / LOP</td><td>${summary.absents || 0} Days</td><td>₹${(summary.deduction || 0).toLocaleString()}</td></tr>
              <tr><td colspan="2">Total Deductions</td><td>₹${(summary.deduction || 0).toLocaleString()}</td></tr>
            </tbody>
          </table>
          <div class="net-pay">
            <span>NET PAYABLE</span>
            <span>₹${(summary.netSalary || 0).toLocaleString()}</span>
          </div>
          <p style="font-size: 10px; font-style: italic; color: #94a3b8; margin-top: 40px;">* Includes 1 paid leave as per school policy.</p>
          <div class="footer">
            <div class="sig">Staff Signature</div>
            <div class="sig">Accountant</div>
            <div class="sig">Principal</div>
          </div>
        </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.print();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Staff Payroll</h1>
          <p className="text-slate-500 font-medium">Monthly salary processing & slips</p>
        </div>
        <div className="flex items-center gap-3 bg-white p-2 rounded-2xl border border-slate-200">
          <Calendar size={18} className="text-slate-400 ml-2" />
          <select 
            id="select-month"
            value={selectedMonth} 
            onChange={(e) => setSelectedMonth(Number(e.target.value))}
            className="border-none bg-transparent font-bold text-slate-700 outline-none"
          >
            {months.map((m, i) => <option key={m} value={i}>{m}</option>)}
          </select>
          <select 
            id="select-year"
            value={selectedYear} 
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="border-none bg-transparent font-bold text-slate-700 outline-none"
          >
            {[2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <Button id="btn-recalculate" variant="ghost" size="sm" icon={Calculator} onClick={calculatesummaries}>Recalculate</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="p-6 bg-blue-600 text-white border-none shadow-xl shadow-blue-100">
           <div className="flex justify-between items-start">
             <DollarSign size={24} className="opacity-50" />
             <span className="text-[10px] font-black uppercase tracking-widest opacity-70">Total Payroll</span>
           </div>
           <div className="mt-4">
             <h2 className="text-3xl font-black">₹{(Object.values(summaries) as MonthlySummary[]).reduce((acc, curr) => acc + (curr.netSalary || 0), 0).toLocaleString()}</h2>
             <p className="text-xs font-bold opacity-70 mt-1">Estimating for {staff.length} staff members</p>
           </div>
        </Card>
        <Card className="p-6 border-slate-100">
           <div className="flex justify-between items-start">
             <History size={24} className="text-slate-200" />
             <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Total Deductions</span>
           </div>
           <div className="mt-4">
             <h2 className="text-3xl font-black text-red-500">₹{(Object.values(summaries) as MonthlySummary[]).reduce((acc, curr) => acc + (curr.deduction || 0), 0).toLocaleString()}</h2>
             <p className="text-xs font-bold text-slate-400 mt-1">Leaves exceeding 1-day quota</p>
           </div>
        </Card>
      </div>

      <Card className="overflow-hidden border-slate-100 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Employee</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Absents (LOP)</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Basic</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Deductions</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Net Payable</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr><td colSpan={6} className="px-6 py-12 text-center text-slate-400">Loading payroll data...</td></tr>
              ) : staff.map((s) => {
                const summary = summaries[s.id] || { staffId: s.id, absents: 0, deduction: 0, netSalary: s.basicSalary, paid: false };
                return (
                  <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                         <div className="p-2 bg-slate-100 rounded-lg text-slate-500"><User size={16}/></div>
                         <div>
                            <div className="font-bold text-slate-800">{s.name}</div>
                            <div className="text-[10px] font-bold text-slate-400 uppercase">{s.designation}</div>
                         </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`font-bold ${summary.absents > 1 ? 'text-red-500' : 'text-emerald-500'}`}>
                        {summary.absents} Days
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right font-bold text-slate-700">₹{(s.basicSalary || 0).toLocaleString()}</td>
                    <td className="px-6 py-4 text-right font-bold text-red-500">₹{(summary.deduction || 0).toLocaleString()}</td>
                    <td className="px-6 py-4 text-right">
                      <div className="text-lg font-black text-slate-900 leading-none">₹{(summary.netSalary || 0).toLocaleString()}</div>
                      <div className="text-[10px] font-bold text-blue-500 mt-1 uppercase">Ready to pay</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex justify-center gap-2">
                        {summary.paid ? (
                           <div className="flex items-center gap-2">
                              <span className="px-3 py-1 bg-emerald-100 text-emerald-600 rounded-lg text-xs font-bold uppercase tracking-tight">Paid</span>
                              <Button id={`btn-print-${s.id}`} variant="ghost" size="sm" onClick={() => printSalarySlip(s, summary)} icon={Printer}>Slip</Button>
                           </div>
                        ) : (
                           <Button id={`btn-pay-${s.id}`} size="sm" onClick={() => handlePaySalary(s, summary)}>Pay Now</Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
