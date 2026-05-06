import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Button, Input } from '../components/UI';
import { School, Save, MapPin, Phone, Mail, Globe, Hash, Award, Calendar, Loader2 } from 'lucide-react';
import { SchoolProfile } from '../types';

export default function SchoolSettings() {
  const [profile, setProfile] = useState<SchoolProfile>({
    id: 'default',
    name: 'Sri Srinivasa Vidya Kshetra',
    tagline: 'Nurturing Excellence, Inspiring Futures',
    logoUrl: '',
    udiseCode: '',
    recognizedBy: 'Govt. of A.P.',
    address: '',
    phone: '',
    email: '',
    establishedYear: ''
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  useEffect(() => {
    async function fetchProfile() {
      try {
        const docRef = doc(db, 'settings', 'school_profile');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setProfile(docSnap.data() as SchoolProfile);
        }
      } catch (err) {
        console.error('Error fetching school profile:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchProfile();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      await setDoc(doc(db, 'settings', 'school_profile'), profile);
      setMessage({ type: 'success', text: 'School profile updated successfully!' });
    } catch (err) {
      console.error('Error saving school profile:', err);
      setMessage({ type: 'error', text: 'Failed to update school profile.' });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-blue-600" size={32} />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">School Profile</h1>
          <p className="text-slate-500 font-medium text-sm">Configure school details for forms, reports, and headers.</p>
        </div>
      </div>

      {message && (
        <div className={`p-4 rounded-xl border font-bold ${
          message.type === 'success' ? 'bg-green-50 text-green-700 border-green-100' : 'bg-red-50 text-red-700 border-red-100'
        }`}>
          {message.text}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-100 bg-slate-50">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-blue-100">
                <School size={20} />
              </div>
              <h2 className="text-lg font-black text-slate-900 uppercase tracking-tight">Basic Information</h2>
            </div>
          </div>
          
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <Input
              label="School Name"
              placeholder="e.g. Sri Srinivasa Vidya Kshetra"
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
              required
              className="md:col-span-2"
            />
            <Input
              label="Logo URL"
              placeholder="Paste image URL here"
              value={profile.logoUrl || ''}
              onChange={(e) => setProfile({ ...profile, logoUrl: e.target.value })}
              className="md:col-span-2"
            />
            {profile.logoUrl && (
              <div className="md:col-span-2 flex flex-col items-center gap-2 p-4 bg-slate-50 rounded-xl border border-dashed border-slate-300">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Logo Preview</span>
                <img src={profile.logoUrl} alt="Logo Preview" className="h-20 object-contain" />
              </div>
            )}
            <Input
              label="Tagline / Motto"
              placeholder="e.g. Nurturing Excellence, Inspiring Futures"
              value={profile.tagline}
              onChange={(e) => setProfile({ ...profile, tagline: e.target.value })}
              className="md:col-span-2"
            />
            <Input
              label="UDISE Code"
              icon={Hash}
              placeholder="Enter UDISE Code"
              value={profile.udiseCode}
              onChange={(e) => setProfile({ ...profile, udiseCode: e.target.value })}
            />
            <Input
              label="Recognized By"
              icon={Award}
              placeholder="e.g. Govt. of A.P."
              value={profile.recognizedBy}
              onChange={(e) => setProfile({ ...profile, recognizedBy: e.target.value })}
            />
            <Input
              label="Established Year"
              icon={Calendar}
              placeholder="e.g. 1995"
              value={profile.establishedYear}
              onChange={(e) => setProfile({ ...profile, establishedYear: e.target.value })}
            />
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-6 border-b border-slate-100 bg-slate-50">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-blue-100">
                <MapPin size={20} />
              </div>
              <h2 className="text-lg font-black text-slate-900 uppercase tracking-tight">Contact & Address</h2>
            </div>
          </div>
          
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="md:col-span-2">
              <label className="block text-xs font-black text-slate-500 uppercase tracking-widest mb-2">School Address</label>
              <textarea
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-medium focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all outline-none min-h-[100px]"
                placeholder="Enter complete address"
                value={profile.address}
                onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                required
              />
            </div>
            <Input
              label="Phone Number"
              icon={Phone}
              placeholder="Primary contact number"
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              required
            />
            <Input
              label="Email Address"
              type="email"
              icon={Mail}
              placeholder="school@example.com"
              value={profile.email}
              onChange={(e) => setProfile({ ...profile, email: e.target.value })}
              className="md:col-span-2"
            />
          </div>
        </div>

        <div className="flex justify-end pt-4 pb-12">
          <Button
            id="btn-save-school"
            type="submit"
            variant="primary"
            icon={saving ? undefined : Save}
            className="w-full md:w-auto min-w-[200px] h-12 font-black shadow-lg shadow-blue-100"
            disabled={saving}
          >
            {saving ? <Loader2 className="animate-spin mr-2" /> : 'Save Changes'}
          </Button>
        </div>
      </form>
    </div>
  );
}
