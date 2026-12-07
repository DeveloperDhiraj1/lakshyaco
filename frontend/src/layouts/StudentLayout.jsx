import React from 'react';
import DashboardLayout from './DashboardLayout';
import { LayoutDashboard, BookOpen, GraduationCap, Video, Radio, Library as LibraryIcon, FileText, Trophy, Newspaper, CreditCard, User, CalendarDays, Code2 } from 'lucide-react';

const STUDENT_LINKS = [
  { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
  { name: 'Mock Tests', path: '/mock-tests', icon: BookOpen },
  { name: 'CodeLab', path: '/code-lab', icon: Code2 },
  { name: 'Exam Calendar', path: '/exam-calendar', icon: CalendarDays },
  { name: 'Courses', path: '/courses', icon: GraduationCap },
  { name: 'My Courses', path: '/my-courses', icon: Video },
  { name: 'Live Classes', path: '/live-classes', icon: Radio },
  { name: 'Library', path: '/library', icon: LibraryIcon },
  { name: 'Revision Notes', path: '/notes', icon: FileText },
  { name: 'Leaderboard', path: '/leaderboard', icon: Trophy },
  { name: 'Blogs', path: '/blogs', icon: Newspaper },
  { name: 'Pricing Plans', path: '/subscription', icon: CreditCard },
  { name: 'My Profile', path: '/profile', icon: User },
];

export default function StudentLayout({ children }) {
  return (
    <DashboardLayout sidebarTitle="Student Hub" sidebarLinks={STUDENT_LINKS} calmBackground>
      {children}
    </DashboardLayout>
  );
}
