import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  onAuthStateChanged, 
  User, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../lib/firebase';
import { Staff, Role } from '../types';

interface AuthContextType {
  user: User | null;
  staff: Staff | null;
  loading: boolean;
  signIn: () => Promise<void>;
  signInEmail: (email: string, pass: string) => Promise<void>;
  signUpEmail: (email: string, pass: string, name: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  role: Role | null;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [staff, setStaff] = useState<Staff | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    return onAuthStateChanged(auth, async (user) => {
      setUser(user);
      if (user) {
        const staffRef = doc(db, 'staff', user.uid);
        const staffDoc = await getDoc(staffRef);
        if (staffDoc.exists()) {
          setStaff(staffDoc.data() as Staff);
        } else {
          // If staff doesn't exist, bootstrap the user
          const isBootstrapAdmin = user.email === 'kishoresampara1360@gmail.com';
          const newStaff: Staff = {
            id: user.uid,
            name: user.displayName || 'New User',
            email: user.email || '',
            role: isBootstrapAdmin ? 'Admin' : 'Clerk', // Bootstrap original user as Admin
            status: isBootstrapAdmin ? 'Active' : 'Pending'
          };
          try {
            await setDoc(staffRef, newStaff);
            setStaff(newStaff);
          } catch (e) {
            console.error("Error creating staff profile:", e);
            setStaff(newStaff); // Set local state anyway so they can see the app
          }
        }
      } else {
        setStaff(null);
      }
      setLoading(false);
    });
  }, []);

  const signIn = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  };

  const signInEmail = async (email: string, pass: string) => {
    await signInWithEmailAndPassword(auth, email, pass);
  };

  const signUpEmail = async (email: string, pass: string, name: string) => {
    const { user } = await createUserWithEmailAndPassword(auth, email, pass);
    await updateProfile(user, { displayName: name });
  };

  const resetPassword = async (email: string) => {
    await sendPasswordResetEmail(auth, email);
  };

  const logout = async () => {
    await signOut(auth);
  };

  return (
    <AuthContext.Provider value={{ user, staff, loading, signIn, signInEmail, signUpEmail, resetPassword, logout, role: staff?.role || null }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
