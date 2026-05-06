import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { SchoolProfile } from '../types';
import { 
  LayoutDashboard, 
  UserPlus, 
  Users, 
  UserCog, 
  Settings, 
  CreditCard, 
  FileText, 
  Bus, 
  CalendarCheck, 
  ClipboardList, 
  LogOut, 
  Menu, 
  X, 
  ChevronDown,
  GraduationCap,
  School,
  Ticket,
  CheckSquare
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useAcademicYear } from '../context/AcademicYearContext';
import { cn } from '../lib/utils';

const menuGroups = [
  {
    title: 'Admission',
    icon: UserPlus,
    items: [
      { name: 'New Admission', path: '/admission/new', icon: UserPlus },
      { name: 'Admission Report', path: '/admission/report', icon: FileText },
      { name: 'A & W Register', path: '/students/register', icon: GraduationCap },
      { name: 'Admission Fee', path: '/admission/fee', icon: CreditCard },
    ]
  },
  {
    title: 'Students',
    icon: Users,
    items: [
      { name: 'Student Details', path: '/students', icon: Users },
      { name: 'Promote Students', path: '/students/promote', icon: UserPlus },
      { name: 'Update Students', path: '/students/update', icon: UserCog },
      { name: 'Attendance', path: '/attendance/students', icon: CalendarCheck },
      { name: 'Dues List', path: '/dues', icon: ClipboardList },
    ]
  },
  {
    title: 'Fees & Finance',
    icon: CreditCard,
    items: [
      { name: 'Fee Setup', path: '/fee/setup', icon: Settings },
      { name: 'Submit Fee', path: '/fee/submit', icon: CreditCard },
      { name: 'Fee Reports', path: '/fee/reports', icon: FileText },
      { name: 'Due Dues Report', path: '/finance/due-report', icon: ClipboardList },
    ]
  },
  {
    title: 'Transport',
    icon: Bus,
    items: [
      { name: 'Vehicle Reg', path: '/transport/vehicles', icon: Bus },
      { name: 'Student Transport', path: '/transport/assignment', icon: Users },
    ]
  },
  {
    title: 'Academics',
    icon: GraduationCap,
    items: [
      { name: 'Exam Setup', path: '/exams/setup', icon: Settings },
      { name: 'Marksheet Mgmt', path: '/exams/marks', icon: ClipboardList },
      { name: 'Report Cards', path: '/exams/report-cards', icon: FileText },
    ]
  },
  {
    title: 'Admit Cards',
    icon: Ticket,
    items: [
      { name: 'Setup', path: '/admit-cards/setup', icon: Settings },
      { name: 'Approve', path: '/admit-cards/approve', icon: CheckSquare },
      { name: 'Download', path: '/admit-cards/download', icon: Ticket },
    ]
  },
  {
    title: 'Staff',
    icon: UserCog,
    items: [
      { name: 'Staff Details', path: '/staff/manage', icon: Users },
      { name: 'Attendance', path: '/attendance/staff', icon: CalendarCheck },
      { name: 'Payroll', path: '/staff/payroll', icon: CreditCard },
    ]
  },
  {
    title: 'Settings',
    icon: Settings,
    items: [
      { name: 'School Profile', path: '/settings/school', icon: School },
    ]
  }
];

export default function Layout({ children }: { children: React.ReactNode }) {
  const { staff, logout, signIn } = useAuth();
  const { currentYear, setYear, availableYears } = useAcademicYear();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [expandedGroups, setExpandedGroups] = useState<string[]>(['Admission', 'Students', 'Fees & Finance']);
  const [schoolProfile, setSchoolProfile] = useState<SchoolProfile | null>(null);
  const location = useLocation();
  const navigate = useNavigate();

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

  const toggleGroup = (title: string) => {
    setExpandedGroups(prev => 
      prev.includes(title) ? prev.filter(t => t !== title) : [...prev, title]
    );
  };

  if (!staff && !location.pathname.includes('login')) {
     // For demo purposes, we will show layout but maybe limited
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside className={cn(
        "bg-slate-900 text-white w-64 fixed h-screen transition-all duration-300 z-50 overflow-y-auto",
        !sidebarOpen && "-translate-x-full lg:translate-x-0 lg:w-20"
      )}>
        <div className="p-4 flex items-center justify-between border-b border-slate-800">
          <div className={cn("flex items-center gap-2 font-bold text-xl truncate", !sidebarOpen && "lg:hidden")}>
             {schoolProfile?.logoUrl ? (
               <img src={schoolProfile.logoUrl} alt="Logo" className="w-8 h-8 object-contain" />
             ) : (
               <GraduationCap className="text-blue-400" />
             )}
             <span className="text-sm font-black tracking-tight">{schoolProfile?.name ? schoolProfile.name.split(' ')[0] + ' ' + (schoolProfile.name.split(' ')[1] || '') : 'Sri Srinivasa'}</span>
          </div>
          <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-1 hover:bg-slate-800 rounded">
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        <nav className="p-2 space-y-1">
          <Link to="/" className={cn(
            "flex items-center gap-3 p-3 rounded-lg hover:bg-slate-800 transition-colors",
            location.pathname === '/' && "bg-blue-600 text-white"
          )}>
            <LayoutDashboard size={20} />
            <span className={cn(!sidebarOpen && "lg:hidden")}>Dashboard</span>
          </Link>

          {menuGroups.map((group) => (
            <div key={group.title} className="space-y-1">
              <button 
                onClick={() => toggleGroup(group.title)}
                className={cn(
                  "w-full flex items-center justify-between p-3 rounded-lg hover:bg-slate-800 transition-colors text-slate-400 text-sm font-semibold uppercase tracking-wider",
                  !sidebarOpen && "lg:justify-center lg:p-4"
                )}
              >
                <div className="flex items-center gap-3">
                  <group.icon size={18} />
                  <span className={cn(!sidebarOpen && "lg:hidden")}>{group.title}</span>
                </div>
                {sidebarOpen && (
                  <ChevronDown size={14} className={cn("transition-transform", expandedGroups.includes(group.title) && "rotate-180")} />
                )}
              </button>

              {expandedGroups.includes(group.title) && sidebarOpen && (
                <div className="pl-6 space-y-1">
                  {group.items.map((item) => (
                    <Link
                      key={item.path}
                      to={item.path}
                      className={cn(
                        "flex items-center gap-3 p-2 text-sm rounded-lg hover:bg-slate-800 transition-colors",
                        location.pathname === item.path ? "text-blue-400 font-medium" : "text-slate-300"
                      )}
                    >
                      <item.icon size={16} />
                      <span>{item.name}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>

        <div className="absolute bottom-0 w-full p-4 border-t border-slate-800 bg-slate-900">
           <button onClick={logout} className="flex items-center gap-3 w-full p-2 text-slate-400 hover:text-white transition-colors">
             <LogOut size={20} />
             <span className={cn(!sidebarOpen && "lg:hidden")}>Logout</span>
           </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className={cn(
        "flex-1 transition-all duration-300",
        sidebarOpen ? "lg:ml-64" : "lg:ml-20"
      )}>
        {/* Header */}
        <header className="bg-white border-b border-slate-200 h-16 flex items-center justify-between px-6 sticky top-0 z-40">
          <div className="flex items-center gap-4">
             <h2 className="text-lg font-semibold text-slate-800">
               {location.pathname === '/' ? 'Dashboard' : 
                menuGroups.flatMap(g => g.items).find(i => i.path === location.pathname)?.name || schoolProfile?.name || 'Sri Srinivasa'}
             </h2>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-500 uppercase">Year:</span>
              <select 
                value={currentYear}
                onChange={(e) => setYear(e.target.value)}
                className="bg-slate-100 border-none rounded px-3 py-1.5 text-sm font-medium focus:ring-2 focus:ring-blue-500"
              >
                {availableYears.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>

            <Link 
              to="/profile"
              className="flex items-center gap-3 hover:bg-slate-50 p-1 rounded-lg transition-colors cursor-pointer"
            >
              <div className="text-right hidden sm:block">
                <p className="text-sm font-bold text-slate-800 leading-tight">{staff?.name || 'Guest User'}</p>
                <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest">{staff?.role || 'Visitor'}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold border-2 border-white shadow-md">
                {(staff?.name || 'G')[0]}
              </div>
            </Link>
          </div>
        </header>

        <div className="p-6">
          {children}
        </div>
      </main>
    </div>
  );
}
