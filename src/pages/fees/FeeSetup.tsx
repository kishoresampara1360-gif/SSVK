import React, { useState, useEffect } from 'react';
import { collection, query, where, getDocs, setDoc, doc, updateDoc, addDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAcademicYear } from '../../context/AcademicYearContext';
import { Button, Card, Input } from '../../components/UI';
import { Save, Plus, Trash2, Settings } from 'lucide-react';
import { formatCurrency } from '../../lib/utils';

export default function FeeSetupPage() {
  const { currentYear } = useAcademicYear();
  const [setups, setSetups] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const classes = ['Nursery', 'LKG', 'UKG', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'];

  const fetchSetups = async () => {
    setLoading(true);
    const q = query(collection(db, 'feeSetup'), where('academicYear', '==', currentYear));
    const snap = await getDocs(q);
    const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    setSetups(data);
    setLoading(false);
  };

  useEffect(() => {
    fetchSetups();
  }, [currentYear]);

  const handleSave = async (className: string, heads: any) => {
    const existing = setups.find(s => s.className === className);
    if (existing) {
      await updateDoc(doc(db, 'feeSetup', existing.id), { heads });
    } else {
      await addDoc(collection(db, 'feeSetup'), {
        className,
        academicYear: currentYear,
        heads
      });
    }
    fetchSetups();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Fee Configuration</h1>
          <p className="text-slate-500">Define fee structures for Class and Academic Year {currentYear}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {classes.map(className => {
          const setup = setups.find(s => s.className === className) || {
            heads: { 
              tuitionFee: 0, 
              admissionFee: 0, 
              examFee: 0, 
              annualFee: 0, 
              computerFee: 0, 
              transportFeeLocal: 0,
              transportFeeNonLocal: 0
            }
          };

          return (
            <Card key={className} className="p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-slate-800">Class {className}</h3>
                <Settings size={18} className="text-slate-400" />
              </div>
              
              <div className="space-y-4">
                {Object.keys(setup.heads).map(head => (
                  <div key={head} className="flex items-center justify-between gap-4">
                    <label className="text-sm text-slate-600 capitalize">{head.replace(/([A-Z])/g, ' $1').replace('Non Local', '(Non-Local)').replace('Local', '(Local)')}</label>
                    <input 
                      type="number" 
                      defaultValue={setup.heads[head]}
                      onBlur={(e) => {
                        const val = parseInt(e.target.value) || 0;
                        setup.heads[head] = val;
                      }}
                      className="w-24 text-right rounded-lg border-slate-200 text-sm py-1"
                    />
                  </div>
                ))}
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex justify-between items-center">
                 <div className="text-xs text-slate-400 font-medium uppercase">Total Annual Fee</div>
                 <div className="text-lg font-bold text-blue-600">
                    {formatCurrency(Object.values(setup.heads).reduce((a: any, b: any) => a + b, 0) as number)}
                 </div>
              </div>

              <Button 
                className="w-full mt-4" 
                size="sm" 
                variant="outline"
                onClick={() => handleSave(className, setup.heads)}
              >
                Update Structure
              </Button>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
