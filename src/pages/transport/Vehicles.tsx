import React, { useState, useEffect } from 'react';
import { collection, query, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Card, Button, Input } from '../../components/UI';
import { Bus, Plus, Save, Phone, User, MapPin } from 'lucide-react';

export default function Vehicles() {
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);

  const fetchVehicles = async () => {
    setLoading(true);
    const snap = await getDocs(collection(db, 'vehicles'));
    setVehicles(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    setLoading(false);
  };

  useEffect(() => {
    fetchVehicles();
  }, []);

  const handleAdd = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const data = Object.fromEntries(fd);
    await addDoc(collection(db, 'vehicles'), {
      ...data,
      createdAt: serverTimestamp()
    });
    setShowAdd(false);
    fetchVehicles();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Vehicle Registration</h1>
          <p className="text-slate-500">Manage school transport fleet and drivers</p>
        </div>
        <Button icon={Plus} onClick={() => setShowAdd(true)}>Register Vehicle</Button>
      </div>

      {showAdd && (
        <Card className="p-6 border-blue-200">
           <form onSubmit={handleAdd} className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input name="vehicleNumber" label="Vehicle Number" required placeholder="e.g. TS 07 EX 1234" />
              <Input name="vehicleType" label="Vehicle Type" placeholder="e.g. Bus, Van" />
              <Input name="capacity" label="Capacity" type="number" />
              <Input name="driverName" label="Driver Name" required />
              <Input name="driverPhone" label="Driver Phone" required />
              <div className="md:col-span-3 flex justify-end gap-2 pt-4">
                 <Button variant="outline" type="button" onClick={() => setShowAdd(false)}>Cancel</Button>
                 <Button type="submit" icon={Save}>Save Vehicle</Button>
              </div>
           </form>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <p>Loading fleet...</p>
        ) : vehicles.map(v => (
          <Card key={v.id} className="p-0">
             <div className="bg-slate-800 p-4 text-white flex items-center justify-between">
                <div className="flex items-center gap-3">
                   <Bus size={24} className="text-blue-400" />
                   <div>
                      <p className="font-bold">{v.vehicleNumber}</p>
                      <p className="text-[10px] text-slate-400 uppercase">{v.vehicleType}</p>
                   </div>
                </div>
                <div className="text-xs bg-slate-700 px-2 py-1 rounded">Cap: {v.capacity}</div>
             </div>
             <div className="p-4 space-y-3 font-medium">
                <div className="flex items-center gap-3 text-slate-600 text-sm">
                   <User size={16} />
                   <span>{v.driverName}</span>
                </div>
                <div className="flex items-center gap-3 text-slate-600 text-sm">
                   <Phone size={16} />
                   <span>{v.driverPhone}</span>
                </div>
                <div className="flex items-center gap-3 text-slate-600 text-sm">
                   <MapPin size={16} />
                   <span>Route: Main City - East Wing</span>
                </div>
             </div>
             <div className="p-3 bg-slate-50 border-t border-slate-100 flex justify-end">
                <Button variant="ghost" size="sm" className="text-blue-600">Edit Details</Button>
             </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
