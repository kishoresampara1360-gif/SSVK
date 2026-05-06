import React, { useState, useEffect } from 'react';
import { collection, addDoc, serverTimestamp, query, where, getDocs, orderBy, limit, doc, getDoc } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { useAcademicYear } from '../../context/AcademicYearContext';
import { Button, Input, Checkbox } from '../../components/UI';
import { SchoolProfile } from '../../types';
import { 
  Save, 
  UserPlus, 
  Users, 
  Settings, 
  CreditCard, 
  School, 
  BookOpen, 
  ShieldCheck,
  Printer,
  FileText
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import html2pdf from 'html2pdf.js';

export default function NewAdmission() {
  const { currentYear } = useAcademicYear();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [schoolProfile, setSchoolProfile] = useState<SchoolProfile | null>(null);

  useEffect(() => {
    async function fetchSchool() {
      try {
        const snap = await getDoc(doc(db, 'settings', 'school_profile'));
        if (snap.exists()) setSchoolProfile(snap.data() as SchoolProfile);
      } catch (err) {
        console.error('Error fetching school profile:', err);
      }
    }
    fetchSchool();
  }, []);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const onSubmit = async (data: any) => {
    setIsSubmitting(true);
    try {
      // Filter out File objects from data before saving to Firestore
      const cleanData: any = {};
      Object.keys(data).forEach(key => {
        if (!(data[key] instanceof File)) {
          cleanData[key] = data[key];
        }
      });

      // 1. Get next admission number if not provided
      let admNo = cleanData.admissionNumber;
      if (!admNo) {
        const q = query(
          collection(db, 'admissions'), 
          where('academicYear', '==', currentYear),
          orderBy('admissionNumber', 'desc'),
          limit(1)
        );
        const snap = await getDocs(q);
        const lastNo = snap.empty ? 1000 : parseInt(snap.docs[0].data().admissionNumber);
        admNo = (lastNo + 1).toString();
      }

      // 2. Create Student Master Record
      const studentRef = await addDoc(collection(db, 'students'), {
        name: cleanData.studentName,
        gender: cleanData.gender,
        dob: cleanData.dob,
        fatherName: cleanData.fatherName,
        motherName: cleanData.motherName,
        phone: cleanData.fatherPhone,
        address: cleanData.residenceAddress,
        admissionNumber: admNo,
        status: 'Active',
        createdAt: serverTimestamp(),
        // Extended fields for A&W Register
        studentPhoto: photoPreview,
        motherTongue: cleanData.motherTongue,
        aadhaar: cleanData.studentAadhaar,
        nationality: cleanData.nationality,
        state: cleanData.state || 'Andhra Pradesh',
        religion: cleanData.religion,
        caste: cleanData.caste,
        subCaste: cleanData.subCaste,
        identificationMarks: cleanData.idMarks,
        fatherAadhaar: cleanData.fatherAadhaar,
        motherAadhaar: cleanData.motherAadhaar,
        guardianName: cleanData.guardianName,
        guardianOccupation: cleanData.guardianOccupation,
        guardianAadhaar: cleanData.guardianAadhaar,
        occupation: cleanData.fatherOccupation || cleanData.motherOccupation,
        previousSchool: cleanData.prevSchool,
        previousClass: cleanData.studiedClass,
        tcAttached: !!cleanData.tcNo,
        tcNumberDate: cleanData.tcNo ? `${cleanData.tcNo} / ${cleanData.tcDate || ''}` : '',
        remarks: cleanData.remarks,
        // Other info
        childInfoNumber: cleanData.childInfoNumber,
        family: {
          fatherOccupation: cleanData.fatherOccupation,
          motherOccupation: cleanData.motherOccupation,
          motherPhone: cleanData.motherPhone,
          residingWith: cleanData.residingWith ? 'Parents' : 'Guardian'
        },
        bank: {
          name: cleanData.bankName,
          branch: cleanData.bankBranch,
          accountNo: cleanData.bankAccount,
          ifsc: cleanData.ifscCode
        },
        rationCard: cleanData.rationCard
      });

      // 3. Create Admission Record for current year
      await addDoc(collection(db, 'admissions'), {
        studentId: studentRef.id,
        academicYear: currentYear,
        admissionNumber: admNo,
        class: data.classJoining,
        medium: data.mediumOpted,
        firstLanguage: data.firstLang,
        secondLanguage: data.secondLang,
        transportEnabled: !!data.transportEnabled,
        transportType: data.transportType || 'None',
        concession: Number(data.concession) || 0,
        admissionDate: data.dateOfAdmission || new Date().toISOString(),
        previousSchool: {
          name: data.prevSchool,
          code: data.prevSchoolCode,
          studiedClass: data.studiedClass,
          medium: data.prevMedium,
          promoted: data.promoted,
          tcNo: data.tcNo,
          tcDate: data.tcDate
        },
        officeUse: {
          permittedClass: data.permittedClass,
          permittedMedium: data.permittedMedium,
          remarks: data.remarks
        },
        status: 'Active',
        createdAt: serverTimestamp()
      });

      alert('Admission successful! Admission Number: ' + admNo);
      navigate('/students');
    } catch (error) {
      console.error(error);
      alert('Error creating admission. Please check console.');
    } finally {
      setIsSubmitting(false);
    }
  };

    const handlePrint = () => {
      // Temporarily remove 'required' to allow printing partially filled forms
      const elements = document.querySelectorAll('[required]');
      const requiredStates = Array.from(elements).map(el => (el as any).required);
      
      elements.forEach(el => (el as any).removeAttribute('required'));
      
      window.focus();
      window.print();
      
      // Restore 'required'
      elements.forEach((el, i) => {
        if (requiredStates[i]) (el as any).setAttribute('required', '');
      });
    };

    const handleSaveAsPDF = () => {
      const element = document.getElementById('printable-area');
      if (!element) {
        alert('Could not find the form area to download.');
        return;
      }

      const opt = {
        margin: 10,
        filename: `Admission_Form_${new Date().getTime()}.pdf`,
        image: { type: 'jpeg' as const, quality: 0.98 },
        html2canvas: { 
          scale: 2, 
          useCORS: true, 
          letterRendering: true,
          backgroundColor: '#ffffff'
        },
        jsPDF: { unit: 'mm' as const, format: 'a4' as const, orientation: 'portrait' as const }
      };

      setIsSubmitting(true);
      document.body.classList.add('pdf-generating');

      // Remove required attributes temporarily for PDF generation
      const elements = document.querySelectorAll('[required]');
      elements.forEach(el => (el as any).removeAttribute('required'));

      // Small delay to let the 'pdf-generating' class take effect and colors to switch
      setTimeout(() => {
        try {
          html2pdf().set(opt).from(element).save().then(() => {
            document.body.classList.remove('pdf-generating');
            setIsSubmitting(false);
            // Restore
            elements.forEach(el => (el as any).setAttribute('required', ''));
          }).catch((err: any) => {
            console.error('PDF Error:', err);
            alert('Error generating PDF. Please use the Print option and choose "Save as PDF".');
            document.body.classList.remove('pdf-generating');
            setIsSubmitting(false);
          });
        } catch (error) {
          console.error('PDF generation failed:', error);
          setIsSubmitting(false);
          document.body.classList.remove('pdf-generating');
        }
      }, 500);
    };
  
    return (
      <div id="printable-area" className="max-w-5xl mx-auto space-y-8 pb-32">
        {/* Header for Print/PDF */}
        <div className="print:block pdf-visible hidden text-center mb-10 border-b-4 border-double border-slate-900 pb-6">
          <div className="flex flex-col items-center">
            {schoolProfile?.logoUrl && (
              <img src={schoolProfile.logoUrl} alt="Logo" className="h-16 object-contain mb-4" />
            )}
            <h1 className="text-4xl font-black text-slate-900 uppercase tracking-tighter mb-1">
              {schoolProfile?.name || 'Sri Srinivasa Vidya Kshetra'}
            </h1>
            <p className="text-sm font-bold text-slate-600 uppercase tracking-[0.3em] mb-4">
              {schoolProfile?.tagline || 'Nurturing Excellence, Inspiring Futures'}
            </p>
            <div className="flex justify-center gap-12 text-[10px] font-black text-slate-800 border-t border-slate-200 pt-4 w-full max-w-2xl">
              <span>ADMISSION FORM : {currentYear}</span>
              <span>{schoolProfile?.recognizedBy || 'RECOGNIZED BY GOVT. OF A.P.'}</span>
              <span>UDISE: {schoolProfile?.udiseCode || 'XXXXXXXXXXX'}</span>
            </div>
            {schoolProfile?.address && (
              <p className="text-[10px] font-medium text-slate-500 mt-2 italic uppercase">
                {schoolProfile.address}
              </p>
            )}
          </div>
        </div>
  
        <div className="flex items-center justify-between sticky top-16 bg-slate-50/80 backdrop-blur-md z-20 py-4 -mx-4 px-4 border-b border-slate-200 no-print">
          <div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight">New Admission</h1>
            <p className="text-slate-500 font-medium">Session {currentYear}</p>
          </div>
          <div className="flex gap-2">
             <Button 
               variant="outline" 
               icon={Printer} 
               onClick={handlePrint}
             >
               Print
             </Button>
             <Button 
               variant="primary" 
               id="btn-download-pdf"
               icon={FileText} 
               onClick={handleSaveAsPDF}
             >
               Download PDF
             </Button>
          </div>
        </div>

      <form 
        id="admission-form"
        onSubmit={(e) => { 
          e.preventDefault(); 
          console.log('Form submission started');
          const formData = new FormData(e.currentTarget); 
          onSubmit(Object.fromEntries(formData)); 
        }} 
        className="space-y-8"
      >
        {/* Section 1: Student Identity */}
        <section className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden transition-all hover:shadow-2xl hover:shadow-slate-200/60">
          <div className="bg-blue-600 px-8 py-5 flex items-center gap-3 text-white">
            <UserPlus size={24} className="opacity-90" />
            <h3 className="text-lg font-bold uppercase tracking-wider">01. Student Profile</h3>
          </div>
          <div className="p-8 grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="md:col-span-1 flex flex-col items-center">
              <div className="w-32 h-40 bg-slate-100 rounded-xl border-2 border-dashed border-slate-300 flex flex-center cursor-pointer hover:bg-slate-200 transition-all overflow-hidden relative group">
                {photoPreview ? (
                  <img src={photoPreview} alt="Student" className="w-full h-full object-cover" />
                ) : (
                  <div className="flex flex-col items-center justify-center text-center p-4">
                    <UserPlus size={24} className="text-slate-400 mb-2" />
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Student Photo</span>
                  </div>
                )}
                <input 
                  type="file" 
                  accept="image/*" 
                  onChange={handlePhotoChange}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-all">
                  <span className="text-white text-[10px] font-bold">CHANGE PHOTO</span>
                </div>
              </div>
              <p className="text-[10px] text-slate-400 mt-2 font-bold uppercase">Click to upload photo</p>
            </div>
            
            <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-2 gap-6">
              <Input name="studentName" label="Student Name (as per records)*" required className="md:col-span-2" />
              <div className="flex flex-col">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Gender*</label>
                <select name="gender" required className="w-full h-11 rounded-xl border-slate-200 focus:ring-2 focus:ring-blue-500 transition-all font-medium">
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <Input name="dob" label="Date of Birth*" type="date" required />
            </div>

            <div className="md:col-span-4 grid grid-cols-1 md:grid-cols-3 gap-6">
              <Input name="motherTongue" label="Mother Tongue" />
              <Input name="studentAadhaar" label="Student Aadhaar Number" placeholder="12-digit number" />
              <Input name="nationality" label="Nationality" defaultValue="Indian" />
              <Input name="religion" label="Religion" />
              <Input name="caste" label="Caste" />
              <Input name="subCaste" label="Sub-Caste" />
              <div className="md:col-span-2">
                <Input name="idMarks" label="Personal Identification Marks" placeholder="Physical marks as per documents" />
              </div>
              <Input name="childInfoNumber" label="Child Info Number" />
            </div>
          </div>
        </section>

        {/* Section 2: Family Structure */}
        <section className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden transition-all hover:shadow-2xl hover:shadow-slate-200/60">
          <div className="bg-emerald-600 px-8 py-5 flex items-center gap-3 text-white">
            <Users size={24} className="opacity-90" />
            <h3 className="text-lg font-bold uppercase tracking-wider">02. Family & Guardian</h3>
          </div>
          <div className="p-8 space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-6 rounded-2xl bg-emerald-50/50 border border-emerald-100">
              <Input name="fatherName" label="Father Name*" required />
              <Input name="fatherOccupation" label="Occupation" />
              <Input name="fatherAadhaar" label="Aadhaar" />
              <Input name="fatherPhone" label="Phone*" required />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-6 rounded-2xl bg-pink-50/30 border border-pink-100">
              <Input name="motherName" label="Mother Name" />
              <Input name="motherOccupation" label="Occupation" />
              <Input name="motherAadhaar" label="Aadhaar" />
              <Input name="motherPhone" label="Phone" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 p-6 rounded-2xl border border-slate-100">
              <Input name="guardianName" label="Guardian Name" />
              <Input name="guardianOccupation" label="Occupation" />
              <Input name="guardianAadhaar" label="Guardian Aadhaar" />
              <Input name="guardianPhone" label="Phone" />
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <div className="md:col-span-2">
                 <Input name="residenceAddress" label="Residence Address*" required />
              </div>
              <Input name="state" label="State" defaultValue="Andhra Pradesh" />
              <div className="flex flex-col justify-center pt-5">
                 <Checkbox name="residingWith" label="Residing with parents/guardian?" defaultChecked />
              </div>
            </div>
            <Input name="rationCard" label="Ration Card Number" />
          </div>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Section 3: Bank Details */}
            <section className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden">
                <div className="bg-amber-500 px-8 py-5 flex items-center gap-3 text-white">
                    <CreditCard size={24} className="opacity-90" />
                    <h3 className="text-lg font-bold uppercase tracking-wider">03. Bank Info</h3>
                </div>
                <div className="p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
                    <Input name="bankName" label="Bank Name" />
                    <Input name="bankBranch" label="Branch" />
                    <Input name="bankAccount" label="Account Number" />
                    <Input name="ifscCode" label="IFSC Code" />
                </div>
            </section>

            {/* Section 4: Previous School */}
            <section className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden">
                <div className="bg-purple-600 px-8 py-5 flex items-center gap-3 text-white">
                    <School size={24} className="opacity-90" />
                    <h3 className="text-lg font-bold uppercase tracking-wider">04. Academic History</h3>
                </div>
                <div className="p-8 grid grid-cols-1 gap-6">
                    <Input name="prevSchool" label="Previous School Name" />
                    <div className="grid grid-cols-2 gap-4">
                        <Input name="prevSchoolCode" label="School Code" />
                        <Input name="studiedClass" label="Last Class" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <Input name="prevMedium" label="Medium" />
                        <div className="flex flex-col">
                            <label className="block text-xs font-bold text-slate-400 uppercase mb-2">Promoted?</label>
                            <select name="promoted" className="h-11 rounded-xl border-slate-200 font-medium">
                                <option value="Yes">Yes</option>
                                <option value="No">No</option>
                            </select>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <Input name="tcNo" label="T.C. Number" />
                        <Input name="tcDate" label="T.C. Date" type="date" />
                    </div>
                </div>
            </section>
        </div>

        {/* Section 5: Current Enrollment */}
        <section className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden transition-all hover:shadow-2xl">
          <div className="bg-indigo-600 px-8 py-5 flex items-center gap-3 text-white">
            <BookOpen size={24} className="opacity-90" />
            <h3 className="text-lg font-bold uppercase tracking-wider">05. Current Enrollment</h3>
          </div>
          <div className="p-8 grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="flex flex-col">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Class Joining*</label>
              <select name="classJoining" required className="h-11 rounded-xl border-slate-200 font-medium">
                {['Nursery', 'LKG', 'UKG', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'].map(c => (
                  <option key={c} value={c}>Class {c}</option>
                ))}
              </select>
            </div>
            <div className="flex flex-col">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Medium Opted</label>
              <select name="mediumOpted" className="h-11 rounded-xl border-slate-200 font-medium">
                  <option value="English">English</option>
                  <option value="Telugu">Telugu</option>
                  <option value="Hindi">Hindi</option>
              </select>
            </div>
            <Input name="firstLang" label="First Language" defaultValue="Telugu" />
            <Input name="secondLang" label="Second Language" defaultValue="Hindi" />
            <div className="flex flex-col">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Transport Type</label>
              <select name="transportType" className="h-11 rounded-xl border-slate-200 font-medium">
                  <option value="None">None</option>
                  <option value="Local">Local</option>
                  <option value="NonLocal">Non-Local</option>
              </select>
            </div>
            <Input name="concession" label="Fee Concession (₹)" type="number" defaultValue="0" />
            <Input name="remarks" label="General Remarks" className="md:col-span-2" />
            <div className="flex items-center gap-2 mt-6">
               <Checkbox name="transportEnabled" label="School Transport?" />
            </div>
          </div>
        </section>

        {/* Section 6: Document Uploads */}
        <section className="bg-white rounded-3xl shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden">
          <div className="bg-slate-700 px-8 py-5 flex items-center gap-3 text-white">
            <FileText size={24} className="opacity-90" />
            <h3 className="text-lg font-bold uppercase tracking-wider">06. Document Verification</h3>
          </div>
          <div className="p-8 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-4">
              <p className="text-xs font-black text-slate-900 border-b border-slate-100 pb-2 uppercase tracking-widest">Student Documents</p>
              <div className="space-y-2">
                <label className="block text-[10px] font-bold text-slate-500 uppercase">Student Aadhaar Card</label>
                <input name="doc_student_aadhaar" type="file" className="block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer" />
              </div>
              <div className="space-y-2">
                <label className="block text-[10px] font-bold text-slate-500 uppercase">Birth Certificate</label>
                <input name="doc_student_dob" type="file" className="block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer" />
              </div>
              <div className="space-y-2">
                <label className="block text-[10px] font-bold text-slate-500 uppercase">Original T.C.</label>
                <input name="doc_student_tc" type="file" className="block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer" />
              </div>
            </div>
            <div className="space-y-4">
              <p className="text-xs font-black text-slate-900 border-b border-slate-100 pb-2 uppercase tracking-widest">Father's Documents</p>
              <div className="space-y-2">
                <label className="block text-[10px] font-bold text-slate-500 uppercase">Father Identification</label>
                <input name="doc_father_id" type="file" className="block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer" />
              </div>
              <div className="space-y-2">
                <label className="block text-[10px] font-bold text-slate-500 uppercase">Father Passport Photo</label>
                <input name="doc_father_photo" type="file" className="block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer" />
              </div>
            </div>
            <div className="space-y-4">
              <p className="text-xs font-black text-slate-900 border-b border-slate-100 pb-2 uppercase tracking-widest">Mother's Documents</p>
              <div className="space-y-2">
                <label className="block text-[10px] font-bold text-slate-500 uppercase">Mother Identification</label>
                <input name="doc_mother_id" type="file" className="block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer" />
              </div>
              <div className="space-y-2">
                <label className="block text-[10px] font-bold text-slate-500 uppercase">Mother Passport Photo</label>
                <input name="doc_mother_photo" type="file" className="block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer" />
              </div>
            </div>
          </div>
        </section>

        {/* Section 7: Office Use & Verification */}
        <section className="bg-slate-900 rounded-3xl p-8 text-white border-4 border-dashed border-slate-700">
           <div className="flex items-center gap-3 mb-8">
              <ShieldCheck size={28} className="text-blue-400" />
              <h3 className="text-xl font-black uppercase tracking-widest text-slate-400">Office Use Only</h3>
           </div>
           <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
              <Input name="permittedClass" label="Permitted Class" className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-600" />
              <Input name="permittedMedium" label="Permitted Medium" className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-600" />
              <Input name="admissionNumber" label="Admission Number" placeholder="Auto-generate" className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-600" />
              <Input name="dateOfAdmission" label="Admission Date" type="date" defaultValue={new Date().toISOString().split('T')[0]} className="bg-slate-800 border-slate-700 text-white placeholder:text-slate-600" />
           </div>

           <div className="bg-slate-800/50 p-6 rounded-2xl mb-8 border border-slate-700">
              <p className="text-xs text-slate-400 leading-relaxed">
                <span className="font-bold text-slate-300">DECLARATION:</span> I hereby declare that the information provided above is true and correct to the best of my knowledge and belief. I agree to abide by the rules and regulations of the school as amended from time to time. I understand that the admission is provisional and subject to verification of original documents.
              </p>
           </div>

           <div className="grid grid-cols-1 md:grid-cols-3 gap-12 pt-12 border-t border-slate-800">
              <div className="text-center group">
                 <div className="h-0.5 bg-slate-700 mb-2 transition-all group-hover:bg-blue-500"></div>
                 <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 group-hover:text-blue-400">Clerk Signature</p>
              </div>
              <div className="text-center group">
                 <div className="h-0.5 bg-slate-700 mb-2 transition-all group-hover:bg-blue-500"></div>
                 <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 group-hover:text-blue-400">Headmaster Signature</p>
              </div>
              <div className="text-center group">
                 <div className="h-0.5 bg-slate-700 mb-2 transition-all group-hover:bg-blue-500"></div>
                 <p className="text-[10px] font-black uppercase tracking-widest text-slate-500 group-hover:text-blue-400">Parent/Guardian Signature</p>
              </div>
           </div>
        </section>

        <div className="fixed bottom-0 left-0 right-0 p-6 bg-white/80 backdrop-blur-xl border-t border-slate-200 flex justify-end gap-3 z-30 lg:left-64 no-print shadow-2xl">
           <Button id="btn-discard" type="button" variant="ghost" onClick={() => navigate(-1)} size="lg">Discard Draft</Button>
           <Button id="btn-submit-admission" type="submit" loading={isSubmitting} icon={Save} size="lg" className="px-8 bg-blue-600 hover:bg-blue-700 transition-all font-bold">Submit Admission</Button>
        </div>
      </form>

      {/* Footnote for Print */}
      <div className="print:block hidden text-[9px] text-slate-400 italic text-center mt-8">
        Form generated by Sri Srinivasa School ERP. Copyright © 2026.
      </div>
    </div>
  );
}
