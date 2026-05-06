import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { doc, getDoc, collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { Button } from '../../components/UI';
import { Printer, Download, ArrowLeft, Loader2 } from 'lucide-react';
import { Student, Admission, SchoolProfile } from '../../types';
import html2pdf from 'html2pdf.js';

export default function TransferCertificate() {
  const { studentId } = useParams();
  const navigate = useNavigate();
  const [student, setStudent] = useState<Student | null>(null);
  const [admission, setAdmission] = useState<Admission | null>(null);
  const [school, setSchool] = useState<SchoolProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);

  useEffect(() => {
    async function fetchData() {
      if (!studentId) return;
      try {
        const studentSnap = await getDoc(doc(db, 'students', studentId));
        if (studentSnap.exists()) {
          setStudent(studentSnap.data() as Student);
        }

        const adQuery = query(
          collection(db, 'admissions'),
          where('studentId', '==', studentId),
          orderBy('academicYear', 'desc'),
          limit(1)
        );
        const adSnap = await getDocs(adQuery);
        if (!adSnap.empty) {
          setAdmission(adSnap.docs[0].data() as Admission);
        }

        const schoolSnap = await getDoc(doc(db, 'settings', 'school_profile'));
        if (schoolSnap.exists()) {
          setSchool(schoolSnap.data() as SchoolProfile);
        }
      } catch (err) {
        console.error('Error fetching TC data:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [studentId]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    const element = document.getElementById('tc-page');
    if (!element) return;

    setIsGenerating(true);
    document.body.classList.add('pdf-generating');

    const opt = {
      margin: 10,
      filename: `TC_${student?.admissionNumber || 'Student'}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    setTimeout(() => {
      html2pdf().set(opt).from(element).save().then(() => {
        document.body.classList.remove('pdf-generating');
        setIsGenerating(false);
      }).catch((err: any) => {
        console.error('PDF Error:', err);
        document.body.classList.remove('pdf-generating');
        setIsGenerating(false);
      });
    }, 500);
  };

  if (loading) return <div className="flex items-center justify-center h-64"><Loader2 className="animate-spin text-blue-600" /></div>;
  if (!student) return <div className="p-8 text-center text-red-600 font-bold">Student not found.</div>;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between no-print">
        <Button variant="ghost" icon={ArrowLeft} onClick={() => navigate(-1)}>Back</Button>
        <div className="flex gap-2">
          <Button variant="secondary" icon={Printer} onClick={handlePrint}>Print TC</Button>
          <Button variant="primary" icon={Download} onClick={handleDownload} loading={isGenerating}>Download PDF</Button>
        </div>
      </div>

      <div id="tc-page" className="bg-white p-12 border-[12px] border-double border-slate-900 shadow-xl relative min-h-[1050px]">
        {/* Certificate Header */}
        <div className="text-center mb-10 border-b-2 border-slate-900 pb-8">
          <div className="flex items-center justify-center gap-6 mb-4">
             {school?.logoUrl && <img src={school.logoUrl} alt="Logo" className="h-24 w-24 object-contain" />}
             <div>
                <h1 className="text-4xl font-black text-slate-900 uppercase tracking-tighter mb-1">{school?.name || 'Sri Srinivasa Vidya Kshetra'}</h1>
                <p className="text-sm font-bold text-slate-600 uppercase tracking-[0.3em] mb-2">{school?.tagline || 'Nurturing Excellence, Inspiring Futures'}</p>
                <div className="flex justify-center gap-6 text-[11px] font-black text-slate-800 border-t border-slate-100 pt-2">
                  <span>UDISE: {school?.udiseCode || 'XXXXXXXXXXX'}</span>
                  <span>{school?.recognizedBy || 'RECOGNIZED BY GOVT. OF A.P.'}</span>
                </div>
                <p className="text-[10px] font-medium text-slate-500 mt-1 italic uppercase">{school?.address}</p>
             </div>
          </div>
          <div className="inline-block border-2 border-slate-900 px-8 py-2 mt-4 bg-slate-900 text-white font-black text-xl tracking-widest uppercase">
            Transfer Certificate
          </div>
        </div>

        {/* Certificate Body */}
        <div className="space-y-6 text-slate-800 leading-relaxed font-serif">
          <div className="flex justify-between font-black text-lg border-b border-slate-200 pb-2 mb-8">
            <span>Admission No: <span className="font-mono">{student.admissionNumber}</span></span>
            <span>TC No: <span className="font-mono">TC/{new Date().getFullYear()}/{student.admissionNumber}</span></span>
          </div>

          <div className="grid grid-cols-1 gap-y-6 text-lg">
            <p className="border-b border-dotted border-slate-400 pb-1">
              1. Name of the Student: <strong className="uppercase ml-4">{student.name}</strong>
            </p>
            <p className="border-b border-dotted border-slate-400 pb-1">
              2. Father's Name: <strong className="uppercase ml-4">{student.fatherName}</strong>
            </p>
            <p className="border-b border-dotted border-slate-400 pb-1">
              3. Mother's Name: <strong className="uppercase ml-4">{student.motherName}</strong>
            </p>
            <p className="border-b border-dotted border-slate-400 pb-1">
              4. Date of Birth: <strong className="ml-4">{new Date(student.dob).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' })}</strong>
            </p>
            <p className="border-b border-dotted border-slate-400 pb-1">
              5. Nationality & Religion: <strong className="ml-4">Indian / {student.religion}</strong>
            </p>
            <p className="border-b border-dotted border-slate-400 pb-1">
              6. Caste / Category: <strong className="ml-4">{student.caste} ({student.subCaste})</strong>
            </p>
            <p className="border-b border-dotted border-slate-400 pb-1">
              7. Aadhaar Number: <strong className="font-mono ml-4">{student.aadhaar}</strong>
            </p>
            <p className="border-b border-dotted border-slate-400 pb-1">
              8. Date of Admission into School: <strong className="ml-4">{admission ? new Date(admission.dateOfAdmission).toLocaleDateString('en-IN', { day: '2-digit', month: 'long', year: 'numeric' }) : 'N/A'}</strong>
            </p>
            <p className="border-b border-dotted border-slate-400 pb-1">
               9. Class in which of the student was studying at the time of leaving: <strong className="uppercase ml-4">{admission?.class || 'N/A'}</strong>
            </p>
            <div className="grid grid-cols-2 gap-8">
              <p className="border-b border-dotted border-slate-400 pb-1">
                10. Whether Qualified for Promotion: <strong className="ml-4">Yes / No</strong>
              </p>
              <p className="border-b border-dotted border-slate-400 pb-1">
                11. Dues Cleared: <strong className="ml-4">Yes</strong>
              </p>
            </div>
            <p className="border-b border-dotted border-slate-400 pb-1">
              12. Character & Conduct: <strong className="ml-4 italic font-bold">GOOD</strong>
            </p>
            <p className="border-b border-dotted border-slate-400 pb-1">
              13. Any other remarks: <strong className="ml-4 font-normal text-slate-400">....................................................................................</strong>
            </p>
          </div>
        </div>

        {/* Certificate Signatures */}
        <div className="mt-24 flex justify-between items-end">
          <div className="text-center">
            <div className="w-48 border-t border-slate-900 pt-2 font-black text-sm uppercase tracking-widest">Prepared By</div>
          </div>
          <div className="text-center">
            <div className="w-48 border-t border-slate-900 pt-2 font-black text-sm uppercase tracking-widest">Office Clerk</div>
          </div>
          <div className="text-center">
             <div className="mb-4">
                <img src={school?.logoUrl} alt="Seal" className="h-20 w-20 mx-auto opacity-10 grayscale brightness-0 select-none pointer-events-none" />
             </div>
            <div className="w-48 border-t border-slate-900 pt-2 font-black text-sm uppercase tracking-widest">Principal</div>
            <div className="text-[10px] text-slate-400 font-bold mt-1">(With Official Seal)</div>
          </div>
        </div>

        {/* Footer */}
        <div className="absolute bottom-8 left-0 right-0 text-center font-black text-[9px] text-slate-300 uppercase tracking-[0.4em]">
          Official Transfer Certificate - {school?.name || 'School ERP'}
        </div>
      </div>
    </div>
  );
}
