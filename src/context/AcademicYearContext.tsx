import React, { createContext, useContext, useState, useEffect } from 'react';

interface AcademicYearContextType {
  currentYear: string;
  setYear: (year: string) => void;
  availableYears: string[];
}

const AcademicYearContext = createContext<AcademicYearContextType | undefined>(undefined);

export function AcademicYearProvider({ children }: { children: React.ReactNode }) {
  const [currentYear, setCurrentYear] = useState('2024-25');
  const availableYears = [
    '2023-24', '2024-25', '2025-26', '2026-27', '2027-28', 
    '2028-29', '2029-30', '2030-31', '2031-32', '2032-33', '2033-34', '2034-35'
  ];

  useEffect(() => {
    const saved = localStorage.getItem('vidyalayer_academic_year');
    if (saved) setCurrentYear(saved);
  }, []);

  const setYear = (year: string) => {
    setCurrentYear(year);
    localStorage.setItem('vidyalayer_academic_year', year);
  };

  return (
    <AcademicYearContext.Provider value={{ currentYear, setYear, availableYears }}>
      {children}
    </AcademicYearContext.Provider>
  );
}

export const useAcademicYear = () => {
  const context = useContext(AcademicYearContext);
  if (context === undefined) {
    throw new Error('useAcademicYear must be used within an AcademicYearProvider');
  }
  return context;
};
