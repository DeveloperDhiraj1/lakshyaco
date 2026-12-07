import React from 'react';
import DashboardLayout from './DashboardLayout';
import { LayoutDashboard, Image, Images, BarChart3, ShieldAlert, Newspaper, GraduationCap, Radio, Library as LibraryIcon, Wallet, Receipt, ClipboardList, CreditCard, MessageSquare, BellRing, Send } from 'lucide-react';

const ADMIN_LINKS = [
  { name: 'Admin Dashboard', path: '/admin', icon: LayoutDashboard },
  { name: 'Site Content', path: '/admin/site-content', icon: Image },
  { name: 'Gallery Management', path: '/admin/gallery', icon: Images },
  { name: 'Exam Notifications', path: '/admin/exam-notifications', icon: BellRing },
  { name: 'Announcements', path: '/admin/announcements', icon: Send },
  { name: 'Analytics', path: '/admin/analytics', icon: BarChart3 },
  { name: 'Questions', path: '/admin/questions', icon: ShieldAlert },
  { name: 'Blogs', path: '/admin/blogs', icon: Newspaper },
  { name: 'Courses', path: '/admin/courses', icon: GraduationCap },
  { name: 'Live Classes', path: '/admin/live-classes', icon: Radio },
  { name: 'Library', path: '/admin/library', icon: LibraryIcon },
  { name: 'Payments', path: '/admin/payments', icon: Wallet },
  { name: 'Teacher Payouts', path: '/admin/teacher-payouts', icon: Wallet },
  { name: 'Purchases', path: '/admin/purchases', icon: Receipt },
  { name: 'Scholarships', path: '/admin/scholarships', icon: GraduationCap },
  { name: 'Submissions', path: '/admin/results', icon: ClipboardList },
  { name: 'Subscriptions', path: '/admin/subscriptions', icon: CreditCard },
  { name: 'Reviews', path: '/admin/reviews', icon: MessageSquare },
];

export default function AdminLayout({ children }) {
  return (
    <DashboardLayout sidebarTitle="Admin Console" sidebarLinks={ADMIN_LINKS}>
      {children}
    </DashboardLayout>
  );
}
