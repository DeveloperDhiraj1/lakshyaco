import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { AnimatePresence, motion } from 'framer-motion';
import { setSidebarOpen } from '../store/slices/uiSlice';
import { logout } from '../store/slices/authSlice';
import {
  LogOut, Menu, X, Search, Bell, Sparkles, ChevronRight, Bot, GraduationCap
} from 'lucide-react';
import AnimatedBackground from '../components/ui/AnimatedBackground';
import Seo from '../components/Seo';
import { cn } from '../lib/utils';
import logo from '../assets/logo.png';
import NotificationBell from '../components/NotificationBell';

const DEFAULT_AVATAR = 'https://res.cloudinary.com/mock-cloud/image/upload/v1/default-avatar.png';

export default function DashboardLayout({ children, sidebarTitle = 'Dashboard', sidebarLinks = [], calmBackground = false }) {
  const { user } = useSelector((state) => state.auth);
  const { sidebarOpen } = useSelector((state) => state.ui);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const [aiOpen, setAiOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const handleLogout = () => {
    dispatch(logout());
    navigate('/');
  };

  const NavLink = ({ link }) => {
    const isActive = location.pathname === link.path
      || (link.path !== '/dashboard' && link.path !== '/admin' && link.path !== '/teacher' && location.pathname.startsWith(link.path));
    const Icon = link.icon;
    return (
      <Link
        to={link.path}
        onClick={() => dispatch(setSidebarOpen(false))}
        className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all ${
          isActive
            ? 'bg-accent text-accent-foreground shadow-[inset_0_0_0_1px_hsl(var(--primary)/0.28)] dark:bg-primary/10 dark:text-primary'
            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
        }`}
      >
        {isActive && (
          <motion.span
            layoutId="active-nav-pill"
            className="absolute inset-y-2 left-0 w-1 rounded-r-full bg-gradient-primary"
          />
        )}
        <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-primary' : ''}`} />
        <span>{link.name}</span>
        {isActive && <ChevronRight className="ml-auto h-3.5 w-3.5 text-primary" />}
      </Link>
    );
  };

  const SidebarContent = () => (
    <>
      <Link to="/" className="mb-6 flex items-center gap-3">
        <div className="relative">
          <div className="absolute inset-0 rounded-xl bg-gradient-blue-purple blur-md opacity-60" />
          <div className="relative rounded-xl bg-card p-1 ring-1 ring-primary/25 shadow-sm dark:ring-white/10">
            <img src={logo} alt="LakshyaCo" className="h-9 w-9 rounded-full object-cover" />
          </div>
        </div>
        <div>
          <p className="text-[9px] uppercase tracking-[0.35em] text-muted-foreground">LakshyaCo</p>
          <p className="font-display text-sm font-bold text-foreground">
            {sidebarTitle}
          </p>
        </div>
      </Link>

      <div className="mb-6 rounded-xl border border-border bg-muted/50 p-3">
        <div className="flex items-center gap-3">
          <div className="relative">
            <img
              src={user?.profileImage || DEFAULT_AVATAR}
              alt={user?.name}
              onError={(e) => { e.target.src = DEFAULT_AVATAR; }}
              className="h-10 w-10 rounded-lg object-cover ring-1 ring-border"
            />
            <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-emerald-400 ring-2 ring-card" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground">{user?.name || 'Guest'}</p>
            <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              {user?.subscriptionPlan?.planType === 'premium' ? 'Premium' : user?.role || 'student'}
            </p>
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto">
        <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[0.25em] text-muted-foreground">
          Menu
        </p>
        {sidebarLinks.map((link) => <NavLink key={link.name} link={link} />)}

        {user?.role === 'student' && user?.teacherApplication?.status === 'pending' && (
          <div className="mx-3 my-2 rounded-lg border border-primary/20 bg-accent px-3 py-2">
            <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.15em] text-secondary dark:text-primary">
              <GraduationCap className="h-3 w-3" /> Teacher application
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">Pending admin review.</p>
          </div>
        )}
      </nav>

      <div className="mt-4 space-y-2 border-t border-border pt-4">
        <button
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-rose-500/10 px-3 py-2.5 text-sm font-semibold text-rose-600 dark:text-rose-300 ring-1 ring-rose-500/20 transition hover:bg-rose-500/20"
        >
          <LogOut className="h-4 w-4" />
          Log out
        </button>
      </div>
    </>
  );

  return (
    <div className="relative h-screen overflow-hidden bg-background text-foreground">
      <Seo title="Dashboard" noindex />
      {!calmBackground && <AnimatedBackground />}

      <div className="relative z-10 flex h-screen overflow-hidden">
        <aside className="hidden w-72 shrink-0 flex-col overflow-y-auto border-r border-border bg-card/80 p-5 backdrop-blur-xl lg:flex">
          <SidebarContent />
        </aside>

        {/* Mobile drawer */}
        <AnimatePresence>
          {sidebarOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
                onClick={() => dispatch(setSidebarOpen(false))}
              />
              <motion.aside
                initial={{ x: '-100%' }}
                animate={{ x: 0 }}
                exit={{ x: '-100%' }}
                transition={{ type: 'spring', stiffness: 280, damping: 30 }}
                className="fixed inset-y-0 left-0 z-50 flex w-[min(18rem,calc(100vw-1rem))] flex-col overflow-y-auto border-r border-border bg-card p-5 backdrop-blur-xl lg:hidden"
              >
                <button
                  onClick={() => dispatch(setSidebarOpen(false))}
                  className="absolute right-3 top-3 rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
                <SidebarContent />
              </motion.aside>
            </>
          )}
        </AnimatePresence>

        {/* Main content */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          {/* Topbar */}
          <header className="sticky top-0 z-30 flex shrink-0 items-center gap-3 border-b border-border bg-card/95 px-4 py-3 shadow-sm backdrop-blur-xl md:px-6">
            <button
              onClick={() => dispatch(setSidebarOpen(true))}
              className="rounded-lg border border-border bg-muted/50 p-2 text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <div className="hidden flex-1 sm:block">
              <div className="group relative max-w-md">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground transition-colors group-focus-within:text-primary" />
                <input
                  type="text"
                  placeholder="Search exams, topics, questions..."
                  className="th-input pl-9 pr-4"
                />
              </div>
            </div>

            <div className="ml-auto flex items-center gap-2">
              {user?.subscriptionPlan?.planType === 'premium' && (
                <span className="hidden rounded-full bg-primary px-3 py-1 text-[10px] font-bold uppercase tracking-[0.15em] text-primary-foreground shadow-sm sm:inline-flex">
                  Premium
                </span>
              )}

              <button
                onClick={() => setAiOpen(true)}
                className="group relative rounded-xl border border-border bg-muted/50 p-2 text-muted-foreground transition hover:bg-muted hover:text-foreground"
                title="AI Assistant"
              >
                <Bot className="h-4 w-4" />
                <span className="absolute -right-1 -top-1 flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
                </span>
              </button>

              <NotificationBell />

              <Link
                to="/profile"
                className="ml-1 hidden items-center gap-2 rounded-xl border border-border bg-muted/50 px-3 py-1.5 text-sm text-foreground hover:bg-muted md:flex"
              >
                <img
                  src={user?.profileImage || DEFAULT_AVATAR}
                  onError={(e) => { e.target.src = DEFAULT_AVATAR; }}
                  className="h-6 w-6 rounded-md object-cover"
                  alt=""
                />
                <span className="font-medium">{(user?.name || 'Guest').split(' ')[0]}</span>
              </Link>
            </div>
          </header>

          {notifOpen && (
            <div className="absolute left-1/2 top-16 z-50 w-[calc(100vw-2rem)] max-w-sm -translate-x-1/2 rounded-xl border border-border bg-card p-4 shadow-2xl backdrop-blur-xl sm:left-auto sm:right-4 sm:w-80 sm:max-w-none sm:translate-x-0">
              <div className="mb-3 flex items-center justify-between">
                <h4 className="text-sm font-semibold text-foreground">Notifications</h4>
                <button onClick={() => setNotifOpen(false)} className="text-muted-foreground hover:text-foreground">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-2 text-xs">
                <div className="rounded-lg border border-border bg-muted/50 p-3">
                  <p className="font-medium text-foreground">Daily AI Mock ready</p>
                  <p className="mt-0.5 text-muted-foreground">Your personalized 30-min mock is waiting.</p>
                </div>
                <div className="rounded-lg border border-border bg-muted/50 p-3">
                  <p className="font-medium text-foreground">Weak topic detected</p>
                  <p className="mt-0.5 text-muted-foreground">Thermodynamics needs review — 3 errors last session.</p>
                </div>
              </div>
            </div>
          )}

          <main className="flex-1 overflow-y-auto p-4 md:p-8">
            {/*
              Page transition uses opacity only — animating transform here creates
              a containing block, breaking `position: fixed` inside descendant pages
              (modals would render off-screen).
            */}
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
            >
              {children}
            </motion.div>
          </main>
        </div>
      </div>

      {/* AI Assistant slide-in panel */}
      <AnimatePresence>
        {aiOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setAiOpen(false)}
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 280, damping: 30 }}
              className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-border bg-card p-6 backdrop-blur-xl"
            >
              <div className="mb-6 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <div className="absolute inset-0 rounded-xl bg-gradient-blue-purple blur-md opacity-60" />
                    <div className="relative rounded-xl bg-card p-2 ring-1 ring-border">
                      <Sparkles className="h-5 w-5 text-primary" />
                    </div>
                  </div>
                  <div>
                    <p className="font-display text-lg font-bold text-foreground">AI Assistant</p>
                    <p className="text-xs text-muted-foreground">Ask me anything about your prep</p>
                  </div>
                </div>
                <button onClick={() => setAiOpen(false)} className="rounded-lg p-2 text-muted-foreground hover:bg-muted hover:text-foreground">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mb-4 flex-1 space-y-3 overflow-y-auto">
                <div className="rounded-xl border border-border bg-muted/50 p-4">
                  <p className="text-sm text-foreground">
                    Hi {user?.name?.split(' ')[0] || 'there'}! I can help you with:
                  </p>
                  <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
                    <li className="flex items-center gap-2">
                      <span className="h-1 w-1 rounded-full bg-primary" />
                      Explain any question or concept
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="h-1 w-1 rounded-full bg-secondary" />
                      Generate practice questions on any topic
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="h-1 w-1 rounded-full bg-neon-pink" />
                      Build a personalized study plan
                    </li>
                  </ul>
                </div>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/notes"
                    onClick={() => setAiOpen(false)}
                    className="rounded-xl border border-border bg-muted/50 p-3 text-left text-xs font-medium text-foreground hover:bg-muted transition"
                  >
                    Generate notes →
                  </Link>
                  <Link
                    to="/mock-tests"
                    onClick={() => setAiOpen(false)}
                    className="rounded-xl border border-border bg-muted/50 p-3 text-left text-xs font-medium text-foreground hover:bg-muted transition"
                  >
                    Start mock test →
                  </Link>
                </div>
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Ask the AI tutor anything..."
                    className="th-input pr-12 py-3 pl-4"
                  />
                  <button className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg bg-gradient-blue-purple p-2 text-white shadow-neon-blue">
                    <Sparkles className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
