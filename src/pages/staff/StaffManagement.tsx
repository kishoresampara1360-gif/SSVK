import React, { useState, useEffect } from 'react';
import { collection, addDoc, getDocs, query, where, serverTimestamp, updateDoc, doc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Card, Button, Input } from '../../components/UI';
import { motion, AnimatePresence } from 'motion/react';
import { UserPlus, Users, Search, DollarSign, Calendar, Mail, Phone, Briefcase, X, Edit2, FileText, Printer, Trash2 } from 'lucide-react';

interface StaffMember {
  id: string;
  name: string;
  type: 'Teaching' | 'Non-Teaching';
  designation: string;
  basicSalary: number;
  phone: string;
  email: string;
  joiningDate: string;
  status: 'Active' | 'Resigned' | 'Dismissed';
  // New academic/experience fields
  qualification?: string;
  experience?: string;
  subjects?: string;
  classes?: string;
}

export default function StaffManagement() {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingMember, setEditingMember] = useState<StaffMember | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showOrderModal, setShowOrderModal] = useState<{ member: StaffMember, type: 'Joining' | 'Relieving' | 'Dismissal' } | null>(null);

  useEffect(() => {
    fetchStaff();
  }, []);

  const fetchStaff = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'staff'));
      const snap = await getDocs(q);
      setStaff(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as StaffMember)));
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveStaff = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = Object.fromEntries(formData);

    try {
      const staffData = {
        name: data.name,
        type: data.type,
        designation: data.designation,
        basicSalary: Number(data.basicSalary),
        phone: data.phone,
        email: data.email,
        joiningDate: data.joiningDate,
        qualification: data.qualification,
        experience: data.experience,
        subjects: data.subjects,
        classes: data.classes,
        status: data.status || (editingMember ? editingMember.status : 'Active'),
        updatedAt: serverTimestamp(),
      };

      if (editingMember) {
        await updateDoc(doc(db, 'staff', editingMember.id), staffData);
      } else {
        await addDoc(collection(db, 'staff'), {
          ...staffData,
          createdAt: serverTimestamp(),
        });
      }
      setShowAddModal(false);
      setEditingMember(null);
      fetchStaff();
    } catch (error) {
      alert('Error saving staff details');
    }
  };

  const printOrder = (member: StaffMember, type: 'Joining' | 'Relieving' | 'Dismissal') => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const today = new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
    
    let content = '';
    if (type === 'Joining') {
      content = `
        <div style="text-align: center; margin-bottom: 20px;">
          <h1 style="margin: 0; color: #1e293b; font-size: 24px;">APPOINTMENT & TERMS ORDER</h1>
          <p style="margin: 5px 0; color: #64748b;">Ref: ADM/STAFF/${member.id.substring(0, 6).toUpperCase()}</p>
        </div>
        <p style="text-align: right;">Date: ${today}</p>
        <p>To,<br><b>${member.name}</b><br>${member.designation}</p>
        
        <p>Dear ${member.name},</p>
        <p>We are pleased to appoint you as <b>${member.designation}</b> with effect from <b>${new Date(member.joiningDate).toLocaleDateString()}</b>. Your appointment is subject to the following rules and regulations of the management:</p>
        
        <div style="background: #f8fafc; padding: 20px; border-radius: 8px; border: 1px solid #e2e8f0; font-size: 13px;">
          <h3 style="margin-top: 0; color: #1e293b;">RULES & REGULATIONS:</h3>
          <ol style="padding-left: 20px;">
            <li style="margin-bottom: 8px;"><b>Resignation Policy:</b> In the event of obtaining a Government Job or facing a Major Health Issue, the management will relieve the staff immediately upon verification.</li>
            <li style="margin-bottom: 8px;"><b>Notice Period:</b> For any reasons other than those mentioned above, the staff must provide a minimum of <b>2 months advance notice</b> before resigning.</li>
            <li style="margin-bottom: 8px;"><b>Replacement Clause:</b> Alternatively, the staff may find and provide a suitable replacement approved by the management to take over their duties.</li>
            <li style="margin-bottom: 8px;"><b>Financial Liability:</b> If the notice period or replacement is not provided, the staff is liable to pay <b>2 months' salary</b> to the management before being relieved.</li>
            <li style="margin-bottom: 8px;"><b>Original Certificates:</b> All original educational and professional certificates must be submitted to the school office at the time of joining.</li>
            <li style="margin-bottom: 8px;"><b>Return of Documents:</b> Submitted certificates will be returned only after the staff is properly relieved following complete clearance of all terms and dues.</li>
            <li style="margin-bottom: 8px;"><b>Right of Removal:</b> The School Management reserves the absolute right to terminate or dismiss any staff member at any time for misconduct, poor performance, or violation of school policies.</li>
          </ol>
        </div>
        
        <p style="margin-top: 20px;"><b>Salary Details:</b> ₹${(member.basicSalary || 0).toLocaleString()}/- per month.</p>
        <p><b>Academic Profile:</b> Qualified as ${member.qualification || 'N/A'} with ${member.experience || '0'} years experience. Assigned to handle ${member.subjects || 'General'} for ${member.classes || 'All'} classes.</p>
      `;
    } else if (type === 'Relieving') {
      content = `
        <div style="text-align: center; margin-bottom: 40px;">
          <h1 style="margin: 0; color: #1e293b;">RELIEVING ORDER</h1>
          <p style="margin: 5px 0; color: #64748b;">Ref: REL/STAFF/${member.id.substring(0, 6).toUpperCase()}</p>
        </div>
        <p style="text-align: right;">Date: ${today}</p>
        <p>This is to certify that <b>${member.name}</b>, who was working as <b>${member.designation}</b> has been relieved from their duties on <b>${today}</b> following their resignation.</p>
        <p>During their tenure from ${new Date(member.joiningDate).toLocaleDateString()} to ${today}, their conduct was found to be satisfactory.</p>
        <p>We wish them success in their future endeavors.</p>
      `;
    } else {
      content = `
        <div style="text-align: center; margin-bottom: 40px;">
          <h1 style="margin: 0; color: #dc2626;">DISMISSAL ORDER</h1>
          <p style="margin: 5px 0; color: #64748b;">Ref: DIS/STAFF/${member.id.substring(0, 6).toUpperCase()}</p>
        </div>
        <p style="text-align: right;">Date: ${today}</p>
        <p>To,<br><b>${member.name}</b></p>
        <p style="margin-top: 30px;">It is with regret that we inform you that your services as <b>${member.designation}</b> are terminated with immediate effect as of <b>${today}</b> due to disciplinary reasons / breach of contract.</p>
        <p>You are requested to hand over all school properties and documents in your possession to the office immediately.</p>
      `;
    }

    printWindow.document.write(`
      <html>
        <head>
          <title>${type} Order - ${member.name}</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 50px; line-height: 1.6; color: #334155; }
            .header { text-align: center; border-bottom: 2px solid #334155; padding-bottom: 20px; margin-bottom: 40px; }
            .school-name { font-size: 28px; font-weight: bold; margin: 0; color: #1e293b; }
            .school-info { font-size: 14px; margin: 5px 0; }
            .footer { margin-top: 100px; display: flex; justify-content: justify-between; }
            .sign-box { text-align: center; width: 200px; border-top: 1px solid #1e293b; padding-top: 10px; }
            @media print { .no-print { display: none; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h1 class="school-name">EXCELLENCE INTERNATIONAL SCHOOL</h1>
            <p class="school-info">123 Education Lane, Knowledge City | Phone: +91 98765 43210</p>
          </div>
          ${content}
          <div class="footer">
            <div class="sign-box">Authorized Signatory</div>
            <div style="flex: 1"></div>
            <div class="sign-box">Principal's Signature</div>
          </div>
          <div class="no-print" style="margin-top: 50px; text-align: center;">
            <button onclick="window.print()" style="padding: 10px 20px; cursor: pointer; background: #2563eb; color: white; border: none; rounded: 5px;">Print Order Letter</button>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const filteredStaff = staff.filter(s => 
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    s.designation.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Staff Management</h1>
          <p className="text-slate-500 text-sm">Manage teaching and non-teaching staff details</p>
        </div>
        <Button id="btn-add-staff-main" icon={UserPlus} onClick={() => setShowAddModal(true)}>Add New Staff</Button>
      </div>

      <div className="flex gap-4 items-center bg-white p-4 rounded-xl shadow-sm border border-slate-200">
        <Search className="text-slate-400" size={20} />
        <input 
          type="text" 
          placeholder="Search by name or designation..." 
          className="flex-1 border-none focus:ring-0 text-slate-600"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map(i => <div key={i} className="h-48 bg-slate-100 animate-pulse rounded-2xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredStaff.map((member, index) => (
            <motion.div
              layout
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              key={member.id}
            >
              <Card className="p-6 h-full transition-all hover:shadow-md border-slate-100 flex flex-col">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${member.type === 'Teaching' ? 'bg-blue-100 text-blue-600' : 'bg-emerald-100 text-emerald-600'}`}>
                      <Users size={20} />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800">{member.name || 'Staff Member'}</h3>
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest">{member.type}</p>
                        {member.status !== 'Active' && (
                          <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold uppercase ${member.status === 'Dismissed' ? 'bg-red-100 text-red-600' : 'bg-slate-100 text-slate-600'}`}>{member.status}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <div className="bg-slate-50 px-2 py-1 rounded text-xs font-medium text-slate-500">
                      {member.designation}
                    </div>
                    <div className="flex gap-1">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="h-8 w-8 p-0" 
                        onClick={() => { setEditingMember(member); setShowAddModal(true); }}
                      >
                        <Edit2 size={14} className="text-blue-500" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="h-8 w-8 p-0"
                        onClick={() => setShowOrderModal({ member, type: 'Joining' })}
                      >
                        <FileText size={14} className="text-slate-500" />
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="space-y-3 pt-4 border-t border-slate-50 flex-grow">
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <DollarSign size={16} className="text-slate-400" />
                    <span className="font-medium text-slate-900">₹{(member.basicSalary || 0).toLocaleString()}</span>
                    <span className="text-xs text-slate-400 ml-auto">Basic Salary</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <Phone size={16} className="text-slate-400" />
                    <span>{member.phone}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <Mail size={16} className="text-slate-400" />
                    <span className="truncate">{member.email || 'N/A'}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <Calendar size={16} className="text-slate-400" />
                    <span>Joined: {member.joiningDate ? new Date(member.joiningDate).toLocaleDateString() : 'N/A'}</span>
                  </div>
                  {member.qualification && (
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <Briefcase size={16} className="text-slate-400" />
                      <span className="truncate">{member.qualification} {member.experience ? `(${member.experience} yrs exp)` : ''}</span>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-4 border-t border-slate-50 flex gap-2">
                   <Button variant="outline" size="sm" className="flex-1 text-[10px]" onClick={() => printOrder(member, 'Joining')}>Joining</Button>
                   <Button variant="outline" size="sm" className={`flex-1 text-[10px] ${member.status === 'Resigned' ? 'border-amber-500 text-amber-600 bg-amber-50' : ''}`} onClick={() => printOrder(member, 'Relieving')}>Relieving</Button>
                   <Button variant="outline" size="sm" className={`flex-1 text-[10px] ${member.status === 'Dismissed' ? 'border-red-500 text-red-600 bg-red-50' : ''}`} onClick={() => printOrder(member, 'Dismissal')}>Dismissal</Button>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="bg-white rounded-2xl w-full max-w-lg shadow-xl overflow-hidden"
            >
              <div className="p-6 border-b border-slate-100 flex justify-between items-center">
                <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                  {editingMember ? <Edit2 className="text-blue-600" /> : <UserPlus className="text-blue-600" />}
                  {editingMember ? 'Edit Staff Member' : 'Add New Staff Member'}
                </h2>
                <button onClick={() => { setShowAddModal(false); setEditingMember(null); }} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-50 rounded-full transition-colors">
                  <X size={20}/>
                </button>
              </div>
            <form onSubmit={handleSaveStaff} className="p-6 space-y-4">
              <Input name="name" label="Full Name*" defaultValue={editingMember?.name} required />
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col">
                  <label className="text-sm font-bold text-slate-500 mb-1">Staff Type*</label>
                  <select name="type" defaultValue={editingMember?.type} required className="rounded-lg border-slate-200 focus:ring-blue-500 h-10">
                    <option value="Teaching">Teaching</option>
                    <option value="Non-Teaching">Non-Teaching</option>
                  </select>
                </div>
                <Input name="designation" label="Designation*" defaultValue={editingMember?.designation} required placeholder="e.g. Maths Teacher" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Input name="basicSalary" label="Monthly Basic Salary (₹)*" type="number" defaultValue={editingMember?.basicSalary} required />
                <Input name="joiningDate" label="Joining Date*" type="date" defaultValue={editingMember?.joiningDate} required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Input name="phone" label="Phone Number*" defaultValue={editingMember?.phone} required />
                <Input name="email" label="Email Address" type="email" defaultValue={editingMember?.email} />
              </div>

              <div className="pt-2 border-t border-slate-100 mt-2">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-3">Academic & professional Details</p>
                <div className="grid grid-cols-2 gap-4">
                  <Input name="qualification" label="Qualification" defaultValue={editingMember?.qualification} placeholder="e.g. M.Sc, B.Ed" />
                  <Input name="experience" label="Total Experience (Years)" defaultValue={editingMember?.experience} placeholder="e.g. 5" />
                </div>
                <div className="grid grid-cols-2 gap-4 mt-4">
                  <Input name="subjects" label="Subjects Handled" defaultValue={editingMember?.subjects} placeholder="e.g. Maths, Science" />
                  <Input name="classes" label="Classes Handled" defaultValue={editingMember?.classes} placeholder="e.g. 6th to 10th" />
                </div>
              </div>
              
              {editingMember && (
                <div className="flex flex-col">
                  <label className="text-sm font-bold text-slate-500 mb-1">Status</label>
                  <select name="status" defaultValue={editingMember.status} className="rounded-lg border-slate-200 focus:ring-blue-500 h-10">
                    <option value="Active">Active</option>
                    <option value="Resigned">Resigned</option>
                    <option value="Dismissed">Dismissed</option>
                  </select>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4">
                <Button id="btn-cancel-staff" type="button" variant="ghost" onClick={() => { setShowAddModal(false); setEditingMember(null); }}>Cancel</Button>
                <Button id="btn-save-staff" type="submit">{editingMember ? 'Update Details' : 'Save Staff Details'}</Button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
    </div>
  );
}
