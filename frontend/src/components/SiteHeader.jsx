import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen, ChevronDown, GraduationCap, LayoutDashboard, Menu, Newspaper, Radio, X, CalendarDays, Award, Code2, Images
} from 'lucide-react';

import logo from '../assets/logo.png';
import { EXAM_CATEGORIES } from '../constants/categories';
import { useScrollHeader } from '../hooks/useScrollHeader';
import { Button } from './ui/button';
import { cn } from '../lib/utils';

const NAV_LINKS = [
  { to: '/mock-tests', label: 'Mock Tests', icon: BookOpen },
  { to: '/code-lab', label: 'CodeLab', icon: Code2 },
  { to: '/courses', label: 'Courses', icon: GraduationCap },
  { to: '/live-classes', label: 'Live', icon: Radio },
  { to: '/library', label: 'Library', icon: BookOpen },
  { to: '/exam-calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/blogs', label: 'Blogs', icon: Newspaper },
  { to: '/gallery', label: 'Gallery', icon: Images },
  { to: '/scholarships', label: 'Scholarships', icon: Award },
];

const PRIMARY_NAV_LINKS = NAV_LINKS.filter(({ to }) =>
  ['/mock-tests', '/courses', '/live-classes'].includes(to)
);
const MORE_NAV_LINKS = NAV_LINKS.filter(({ to }) =>
  !['/mock-tests', '/courses', '/live-classes'].includes(to)
);

export default function SiteHeader({ rightSlot, className, enableScrollHide = true, variant = 'default' }) {
  const { token, user } = useSelector((s) => s.auth);
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [examsOpen, setExamsOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [mobileExamsOpen, setMobileExamsOpen] = useState(false);
  const { visible, scrolled, scrollProgress } = useScrollHeader();
  const isLanding = variant === 'landing';

  const dashboardPath = user?.role === 'admin' ? '/admin' : '/dashboard';
  const headerVisible = enableScrollHide ? visible : true;

  const NavLink = ({ to, label, className = '' }) => {
    const active = location.pathname === to || location.pathname.startsWith(`${to}/`);
    return (
      <Link
        to={to}
        className={cn(
          'rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors',
          className,
          active
            ? 'bg-accent text-accent-foreground shadow-sm ring-1 ring-primary/25 dark:bg-primary/10 dark:text-primary dark:ring-primary/20'
            : 'text-slate-600 hover:bg-accent hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/[0.05] dark:hover:text-primary'
        )}
        aria-current={active ? 'page' : undefined}
      >
        {label}
      </Link>
    );
  };

  return (
    <>
      <motion.header
        initial={false}
        animate={{ y: headerVisible ? 0 : '-100%' }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className={cn(
          'fixed inset-x-0 top-0 z-50 border-b backdrop-blur-2xl transition-[box-shadow,background-color,border-color,transform] duration-300',
          isLanding
            ? 'border-primary/15 bg-white/95 shadow-[0_10px_32px_-24px_rgba(22,39,68,0.34)] dark:border-white/10 dark:bg-slate-950/95'
            : scrolled
              ? 'border-border bg-white/95 shadow-[0_8px_28px_-20px_rgba(22,39,68,0.32)] dark:border-white/10 dark:bg-slate-950/95 dark:shadow-lg'
              : 'border-border/70 bg-white/95 dark:border-white/10 dark:bg-slate-950/90',
          className
        )}
      >
        <div className={cn(
          'mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 sm:gap-6 sm:px-6 lg:px-8',
          isLanding ? 'h-[4.75rem]' : 'h-16'
        )}>
          <Link to="/" className="flex shrink-0 items-center gap-3">
            <img
              src={logo}
              alt="LakshyaCo logo"
              className={cn('rounded-full object-cover ring-1 ring-primary/25 shadow-sm', isLanding ? 'h-11 w-11' : 'h-10 w-10')}
            />
            <div className="hidden leading-tight sm:block">
              <p className="text-[10px] font-semibold uppercase tracking-[0.3em] text-slate-500 dark:text-slate-400">LakshyaCo</p>
              <p className="font-heading text-sm font-bold text-slate-800 dark:text-white">Placement & PSU Prep</p>
            </div>
          </Link>

          <nav aria-label="Main navigation" className="hidden min-w-0 flex-1 items-center justify-center gap-1 lg:flex xl:gap-1.5">
            <div
              className="relative"
              onMouseEnter={() => setExamsOpen(true)}
              onMouseLeave={() => setExamsOpen(false)}
            >
              <button
                type="button"
                className={cn(
                  'flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors',
                  examsOpen ? 'bg-accent text-accent-foreground dark:bg-primary/10 dark:text-primary' : 'text-slate-600 hover:bg-accent hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/[0.05] dark:hover:text-primary'
                )}
                onClick={() => setExamsOpen((value) => !value)}
                aria-expanded={examsOpen}
                aria-haspopup="true"
              >
                Exams
                <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', examsOpen && 'rotate-180')} />
              </button>
              <AnimatePresence>
                {examsOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    transition={{ duration: 0.18 }}
                    className={cn(
                      'absolute left-1/2 top-full z-50 mt-2 w-[34rem] -translate-x-1/2 rounded-2xl border p-3 shadow-lg',
                      'border-slate-200 bg-white shadow-[0_16px_48px_-12px_rgba(245,158,11,0.16)] dark:border-white/10 dark:bg-slate-950/95'
                    )}
                  >
                    <div className="grid grid-cols-2 gap-1">
                      {EXAM_CATEGORIES.map((cat) => (
                        <Link
                          key={cat.slug}
                          to={`/mock-tests?category=${cat.slug}`}
                          className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-xs font-medium text-slate-600 transition hover:bg-accent hover:text-slate-950 dark:text-slate-300 dark:hover:bg-primary/10 dark:hover:text-primary"
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                          {cat.label}
                        </Link>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            {PRIMARY_NAV_LINKS.map((l) => (
              <NavLink
                key={l.to}
                to={l.to}
                label={l.label}
              />
            ))}
            <div className="relative" onMouseEnter={() => setMoreOpen(true)} onMouseLeave={() => setMoreOpen(false)}>
              <button
                type="button"
                onClick={() => setMoreOpen((value) => !value)}
                className={cn(
                  'flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors',
                  moreOpen ? 'bg-accent text-accent-foreground dark:bg-primary/10 dark:text-primary' : 'text-slate-600 hover:bg-accent hover:text-slate-950 dark:text-slate-300 dark:hover:bg-white/[0.05] dark:hover:text-primary'
                )}
                aria-expanded={moreOpen}
                aria-haspopup="true"
              >
                More
                <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', moreOpen && 'rotate-180')} />
              </button>
              <AnimatePresence>
                {moreOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 8 }}
                    transition={{ duration: 0.18 }}
                    className="absolute right-0 top-full z-50 mt-2 w-56 rounded-2xl border border-primary/20 bg-white p-2 shadow-[0_20px_48px_-24px_rgba(22,39,68,0.36)] dark:border-white/10 dark:bg-slate-950/95"
                  >
                    {MORE_NAV_LINKS.map(({ to, label, icon: Icon }) => (
                      <Link
                        key={to}
                        to={to}
                        onClick={() => setMoreOpen(false)}
                        className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-accent hover:text-slate-950 dark:text-slate-300 dark:hover:bg-primary/10 dark:hover:text-primary"
                      >
                        <Icon className="h-4 w-4 text-primary dark:text-primary" />
                        {label}
                      </Link>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </nav>

        <div className="flex shrink-0 items-center gap-2">
          {rightSlot}
            {token ? (
              <Button asChild size="sm" className="hidden md:inline-flex">
                <Link to={dashboardPath}>
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </Link>
              </Button>
            ) : (
              <div className="hidden items-center gap-2 md:flex">
                <Button asChild variant="ghost" size="sm" className="text-slate-600 hover:text-secondary">
                  <Link to="/login">Login</Link>
                </Button>
                <Button asChild size="sm">
                  <Link to="/register">Get Started</Link>
                </Button>
              </div>
            )}

            <Button
              variant="outline"
              size="icon"
              className={cn('border border-primary/25 text-secondary hover:bg-accent lg:hidden dark:border-white/10 dark:text-primary dark:hover:bg-white/[0.05]')}
              onClick={() => setOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </Button>
          </div>
        </div>
        {/* Scroll Progress Bar */}
        <div className="absolute bottom-0 left-0 h-[2px] w-full bg-transparent">
          <div 
            className="h-full bg-gradient-primary transition-[width] duration-75"
            style={{ width: `${scrollProgress}%` }}
          />
        </div>
      </motion.header>

      {/* Spacer so content is not hidden under fixed header */}
      <div className={isLanding ? 'h-20 shrink-0' : 'h-16 shrink-0'} aria-hidden="true" />

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-sm lg:hidden"
              onClick={() => setOpen(false)}
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 280, damping: 30 }}
              className={cn(
                'fixed inset-y-0 right-0 z-50 flex w-[min(22rem,calc(100vw-1rem))] flex-col border-l p-5 shadow-2xl lg:hidden',
                'border-primary/20 bg-white/95 backdrop-blur-2xl dark:border-white/10 dark:bg-slate-950/95'
              )}
            >
              <div className="mb-5 flex items-center justify-between border-b border-border/80 pb-4 dark:border-white/10">
                <Link to="/" onClick={() => setOpen(false)} className="flex items-center gap-3">
                  <img src={logo} alt="" className="h-10 w-10 rounded-full object-cover ring-1 ring-primary/25" />
                  <span>
                    <span className="block text-[10px] font-semibold uppercase tracking-[0.24em] text-muted-foreground">LakshyaCo</span>
                    <span className="block font-heading text-sm font-bold text-foreground">Explore learning</span>
                  </span>
                </Link>
                <Button variant="ghost" size="icon" onClick={() => setOpen(false)} aria-label="Close menu">
                  <X className="h-5 w-5" />
                </Button>
              </div>

              <div className="flex-1 space-y-1 overflow-y-auto">
                <button
                  type="button"
                  onClick={() => setMobileExamsOpen((v) => !v)}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-3 text-sm font-medium text-slate-700 transition hover:bg-accent hover:text-slate-950 dark:text-slate-200 dark:hover:bg-primary/10 dark:hover:text-primary"
                >
                  <span className="flex items-center gap-3">
                    <BookOpen className="h-4 w-4 text-primary dark:text-primary" />
                    Exams
                  </span>
                  <ChevronDown className={cn('h-4 w-4 transition-transform', mobileExamsOpen && 'rotate-180')} />
                </button>
                {mobileExamsOpen && (
                  <div className="ml-3 space-y-0.5 border-l border-primary/25 pl-3 dark:border-primary/30">
                    {EXAM_CATEGORIES.map((cat) => (
                      <Link
                        key={cat.slug}
                        to={`/mock-tests?category=${cat.slug}`}
                        onClick={() => setOpen(false)}
                        className="block rounded-lg px-3 py-2 text-xs text-slate-600 hover:bg-accent hover:text-slate-950 dark:text-slate-400 dark:hover:bg-primary/10 dark:hover:text-primary"
                      >
                        {cat.label}
                      </Link>
                    ))}
                  </div>
                )}

                {NAV_LINKS.map((item) => {
                  const active = location.pathname === item.to || location.pathname.startsWith(`${item.to}/`);
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setOpen(false)}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition',
                        active
                          ? 'bg-accent text-accent-foreground ring-1 ring-primary/20'
                          : 'text-slate-700 hover:bg-accent hover:text-slate-950 dark:text-slate-200 dark:hover:bg-primary/10 dark:hover:text-primary'
                      )}
                    >
                      <item.icon className={cn('h-4 w-4', active ? 'text-primary' : 'text-muted-foreground')} />
                      {item.label}
                    </Link>
                  );
                })}
              </div>

              <div className="mt-4 space-y-2 border-t border-primary/20 pt-4 dark:border-white/10">
                {rightSlot && (
                  <div className="rounded-xl border border-primary/20 bg-accent/70 p-3 dark:border-white/10 dark:bg-white/[0.04]">{rightSlot}</div>
                )}
                {token ? (
                  <Button asChild className="w-full" onClick={() => setOpen(false)}>
                    <Link to={dashboardPath}>
                      <LayoutDashboard className="h-4 w-4" />
                      Dashboard
                    </Link>
                  </Button>
                ) : (
                  <>
                    <Button asChild variant="outline" className="w-full" onClick={() => setOpen(false)}>
                      <Link to="/login">Login</Link>
                    </Button>
                    <Button asChild className="w-full" onClick={() => setOpen(false)}>
                      <Link to="/register">Get Started</Link>
                    </Button>
                  </>
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
