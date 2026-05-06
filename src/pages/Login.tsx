import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Navigate } from 'react-router-dom';
import { GraduationCap, Mail, Lock, User, ArrowRight, Loader2 } from 'lucide-react';
import { Button, Input } from '../components/UI';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { SchoolProfile } from '../types';

export default function LoginPage() {
  const { signIn, signInEmail, signUpEmail, resetPassword, user, loading } = useAuth();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [schoolProfile, setSchoolProfile] = useState<SchoolProfile | null>(null);

  useEffect(() => {
    async function fetchSchool() {
      try {
        const snap = await getDoc(doc(db, 'settings', 'school_profile'));
        if (snap.exists()) setSchoolProfile(snap.data() as SchoolProfile);
      } catch (err) {
        console.error('Error fetching school:', err);
      }
    }
    fetchSchool();
  }, []);

  if (loading) return null;
  if (user) return <Navigate to="/" />;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (isSignUp) {
        if (!name) throw new Error('Name is required');
        await signUpEmail(email, password, name);
      } else {
        await signInEmail(email, password);
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl overflow-hidden">
        <div className="p-8 text-center bg-blue-600 text-white">
          <div className="flex justify-center mb-4">
            <div className="w-16 h-16 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center text-white border border-white/30 shadow-lg overflow-hidden">
              {schoolProfile?.logoUrl ? (
                <img src={schoolProfile.logoUrl} alt="Logo" className="w-full h-full object-contain p-2" />
              ) : (
                <GraduationCap size={40} />
              )}
            </div>
          </div>
          <h1 className="text-2xl font-black tracking-tight">{schoolProfile?.name || 'Sri Srinivasa'}</h1>
          <p className="text-blue-100 font-medium">{schoolProfile?.tagline || 'School Management System'}</p>
        </div>

        <div className="p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignUp && (
              <Input
                label="Full Name"
                icon={User}
                placeholder="Enter your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            )}
            <Input
              label="Email Address"
              type="email"
              icon={Mail}
              placeholder="name@school.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Input
              label="Password"
              type="password"
              icon={Lock}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required={!isSignUp}
            />

            {!isSignUp && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={async () => {
                    if (!email) {
                      setError('Please enter your email to reset password');
                      return;
                    }
                    try {
                      await resetPassword(email);
                      setError('Password reset link sent to your email!');
                    } catch (err: any) {
                      setError(err.message || 'Failed to send reset link');
                    }
                  }}
                  className="text-xs font-bold text-blue-600 hover:underline"
                >
                  Forgot Password?
                </button>
              </div>
            )}

            {error && (
              <div className="p-3 bg-red-50 border border-red-100 text-red-600 text-sm rounded-lg font-medium">
                {error}
              </div>
            )}

            <Button
              id="auth-submit"
              type="submit"
              variant="primary"
              className="w-full h-12 text-base font-bold shadow-lg shadow-blue-200"
              disabled={submitting}
            >
              {submitting ? (
                <Loader2 className="animate-spin mr-2" />
              ) : isSignUp ? (
                'Create Account'
              ) : (
                'Sign In'
              )}
            </Button>
          </form>

          <div className="relative my-8">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-slate-100"></div>
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-white px-4 text-slate-400 font-bold tracking-widest">Or continue with</span>
            </div>
          </div>

          <button
            onClick={signIn}
            className="w-full flex items-center justify-center gap-3 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold py-3 px-4 rounded-xl transition-all active:scale-95 shadow-sm"
          >
            <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5" />
            Sign in with Google
          </button>

          <div className="mt-8 text-center text-sm font-medium">
            <span className="text-slate-500">
              {isSignUp ? 'Already have an account?' : "Don't have an account?"}
            </span>
            <button
              onClick={() => setIsSignUp(!isSignUp)}
              className="ml-2 text-blue-600 font-bold hover:underline"
            >
              {isSignUp ? 'Login instead' : 'Create one now'}
            </button>
          </div>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-100 text-center italic text-[10px] text-slate-400 font-bold uppercase tracking-widest">
          Powered by Sri Srinivasa ERP
        </div>
      </div>
    </div>
  );
}
