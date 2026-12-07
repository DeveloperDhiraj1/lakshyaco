import React from 'react';
import DashboardLayout from './DashboardLayout';
import { LayoutDashboard, GraduationCap, Newspaper, UploadCloud, Send, ClipboardList } from 'lucide-react';

const TEACHER_LINKS = [
  { name: 'Dashboard', path: '/teacher', icon: LayoutDashboard },
  { name: 'My Courses', path: '/teacher/courses', icon: GraduationCap },
  { name: 'Mock Tests', path: '/teacher/mock-tests', icon: ClipboardList },
  { name: 'Announcements', path: '/teacher/announcements', icon: Send },
  { name: 'My Blogs', path: '/teacher/blogs', icon: Newspaper },
  { name: 'My Uploads', path: '/teacher/library', icon: UploadCloud },
];

export default function TeacherLayout({ children }) {
  return (
    <DashboardLayout sidebarTitle="Teacher Dashboard" sidebarLinks={TEACHER_LINKS}>
      {children}
    </DashboardLayout>
  );
}
