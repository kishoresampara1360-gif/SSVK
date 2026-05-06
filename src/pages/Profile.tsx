import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Card, Button, Input } from '../components/UI';
import { User, Mail, Phone, Shield, Calendar, MapPin, Briefcase, Edit2, Save, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';

export default function Profile() {
  const { staff, resetPassword } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [securityLoading, setSecurityLoading] = useState(false);
  const [securityMessage, setSecurityMessage] = useState('');

  if (!staff) return <div className="p-8 text-center">Loading profile...</div>;

  const handlePasswordReset = async () => {
    if (!staff.email) return;
    setSecurityLoading(true);
    setSecurityMessage('');
    try {
      await resetPassword(staff.email);
      setSecurityMessage('Password reset link sent to your email!');
    } catch (error: any) {
      setSecurityMessage(error.message || 'Failed to send reset link');
    } finally {
      setSecurityLoading(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData);

    try {
      await updateDoc(doc(db, 'staff', staff.id), {
        phone: data.phone,
        email: data.email,
        qualification: data.qualification,
        experience: data.experience,
        subjects: data.subjects,
        classes: data.classes,
        updatedAt: serverTimestamp(),
      });
      setIsEditing(false);
      // Auth context should naturally pick up changes on next fetch/refresh if using listeners
      // For this demo, a simple refresh or letting the user know is fine
      window.location.reload(); 
    } catch (error) {
      alert('Error updating profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">My Profile</h1>
          <p className="text-slate-500 font-medium text-sm">View and manage your account details</p>
        </div>
        {!isEditing && (
          <Button icon={Edit2} onClick={() => setIsEditing(true)}>Edit Profile</Button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <Card className="md:col-span-1 p-8 flex flex-col items-center text-center">
          <div className="w-32 h-32 rounded-full bg-blue-600 flex items-center justify-center text-white text-4xl font-black border-4 border-white shadow-xl mb-6">
            {staff.name[0]}
          </div>
          <h2 className="text-xl font-bold text-slate-800">{staff.name}</h2>
          <p className="text-xs font-black text-blue-600 uppercase tracking-widest mt-1 bg-blue-50 px-3 py-1 rounded-full">{staff.role || staff.type}</p>
          
          <div className="w-full mt-8 pt-8 border-t border-slate-50 space-y-4">
             <div className="flex items-center gap-3 text-sm text-slate-600">
                <Mail size={16} className="text-slate-400 shrink-0" />
                <span className="truncate">{staff.email || 'No email provided'}</span>
             </div>
             <div className="flex items-center gap-3 text-sm text-slate-600">
                <Phone size={16} className="text-slate-400 shrink-0" />
                <span>{staff.phone}</span>
             </div>
          </div>
        </Card>

        <div className="md:col-span-2 space-y-6">
          <AnimatePresence mode="wait">
            {!isEditing ? (
              <motion.div 
                key="view"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <Card className="p-8">
                  <h3 className="text-sm font-black uppercase tracking-widest text-slate-400 mb-6 flex items-center gap-2">
                    <Shield size={16} /> Professional Details
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="space-y-1">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Designation</p>
                        <p className="font-bold text-slate-800">{staff.designation}</p>
                    </div>
                    <div className="space-y-1">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Staff Type</p>
                        <p className="font-bold text-slate-800">{staff.type}</p>
                    </div>
                    <div className="space-y-1">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Joining Date</p>
                        <p className="font-bold text-slate-800">{new Date(staff.joiningDate).toLocaleDateString()}</p>
                    </div>
                    <div className="space-y-1">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Basic Salary</p>
                        <p className="font-bold text-slate-800">₹{(staff.basicSalary || 0).toLocaleString()}</p>
                    </div>
                  </div>
                  
                  <div className="mt-8 pt-6 border-t border-slate-50 grid grid-cols-1 sm:grid-cols-2 gap-6">
                    <div className="space-y-1">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Qualification</p>
                        <p className="font-bold text-slate-800">{staff.qualification || 'Not provided'}</p>
                    </div>
                    <div className="space-y-1">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Experience</p>
                        <p className="font-bold text-slate-800">{staff.experience ? `${staff.experience} Years` : 'Not provided'}</p>
                    </div>
                    <div className="space-y-1">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Main Subjects</p>
                        <p className="font-bold text-slate-800">{staff.subjects || 'Not assigned'}</p>
                    </div>
                    <div className="space-y-1">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Assigned Classes</p>
                        <p className="font-bold text-slate-800">{staff.classes || 'Not assigned'}</p>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ) : (
              <motion.div
                key="edit"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
              >
                <Card className="p-8">
                  <form onSubmit={handleUpdate} className="space-y-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-sm font-black uppercase tracking-widest text-blue-600 flex items-center gap-2">
                        <Edit2 size={16} /> Edit My Information
                      </h3>
                      <button 
                        type="button" 
                        onClick={() => setIsEditing(false)}
                        className="text-slate-400 hover:text-slate-600"
                      >
                        <X size={20} />
                      </button>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <Input name="phone" label="Phone Number" defaultValue={staff.phone} required />
                      <Input name="email" label="Email Address" defaultValue={staff.email} type="email" />
                    </div>

                    <div className="pt-4 border-t border-slate-50">
                      <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-4">Academic Details</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <Input name="qualification" label="Qualification" defaultValue={staff.qualification} />
                        <Input name="experience" label="Experience (Years)" defaultValue={staff.experience} type="number" />
                        <Input name="subjects" label="Main Subjects" defaultValue={staff.subjects} placeholder="e.g. Maths, Science" />
                        <Input name="classes" label="Assigned Classes" defaultValue={staff.classes} placeholder="e.g. 6th to 10th" />
                      </div>
                    </div>

                    <div className="flex gap-3 pt-6">
                      <Button type="submit" loading={loading} icon={Save} className="flex-1">Save Profile Updates</Button>
                      <Button type="button" variant="ghost" onClick={() => setIsEditing(false)}>Cancel</Button>
                    </div>
                  </form>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          <Card className="p-8">
            <h3 className="text-sm font-black uppercase tracking-widest text-slate-400 mb-6 font-bold">Account Security</h3>
            <div className="space-y-4">
              <Button 
                variant="outline" 
                className="w-full justify-start text-blue-600 hover:bg-blue-50 hover:text-blue-700"
                onClick={handlePasswordReset}
                loading={securityLoading}
              >
                Change Password
              </Button>
              {securityMessage && (
                <p className={`text-xs font-bold ${securityMessage.includes('sent') ? 'text-green-600' : 'text-red-600'}`}>
                  {securityMessage}
                </p>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
