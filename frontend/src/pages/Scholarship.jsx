import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight, BadgeIndianRupee, CalendarDays, CheckCircle2, Clock3,
  HelpCircle, ShieldCheck, Sparkles, Target, Users2, ChevronRight, Loader2, CalendarOff
} from 'lucide-react';
import api from '../services/api';
import Seo from '../components/Seo';
import GlassCard from '../components/ui/GlassCard';
import GradientButton from '../components/ui/GradientButton';
import LakshyaCoFooter from '../components/LakshyaCoFooter';

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: (i = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.65, delay: i * 0.08, ease: [0.22, 1, 0.36, 1] } })
};

const countdown = (target) => {
  const diff = Math.max(0, new Date(target).getTime() - Date.now());
  const totalMinutes = Math.floor(diff / 60000);
  return {
    days: Math.floor(totalMinutes / 1440),
    hours: Math.floor((totalMinutes % 1440) / 60),
    minutes: totalMinutes % 60
  };
};

export default function Scholarship() {
  const { slug } = useParams();
  const [scholarship, setScholarship] = useState(null);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get(slug ? `/scholarships/${slug}` : '/scholarships/active');
        if (res.data.success && res.data.data) {
          setScholarship(res.data.data);
        } else {
          setScholarship(null);
        }
      } catch (err) {
        console.error('Failed to load active scholarship', err);
        setScholarship(null);
      } finally {
        setLoading(false);
      }
    })();
  }, [slug]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60000);
    return () => window.clearInterval(timer);
  }, []);

  const timeLeft = useMemo(
    () => scholarship ? countdown(scholarship.registrationEndsAt) : { days: 0, hours: 0, minutes: 0 },
    [scholarship?.registrationEndsAt, now]
  );

  const registrationClosed = useMemo(() => {
    if (!scholarship || scholarship.isActive === false || scholarship.deleted === true || scholarship.registrationClosed || scholarship.seatsRemaining === 0) return true;
    const deadline = scholarship.registrationEndsAt ? new Date(scholarship.registrationEndsAt).getTime() : null;
    if (!deadline || Number.isNaN(deadline)) return true;
    return now > deadline;
  }, [scholarship, now]);

  const canonical = typeof window !== 'undefined' ? `${window.location.origin}/scholarship` : '/scholarship';

  /* ── Loading state ─────────────────────────────────────────────────── */
  if (loading) {
    return (
      <div className="relative min-h-screen">
        <div className="relative z-10 flex min-h-screen items-center justify-center">
          <Loader2 className="h-10 w-10 animate-spin text-orange-500" />
        </div>
      </div>
    );
  }

  /* ── No active scholarship published ───────────────────────────────── */
  if (!scholarship) {
    return (
      <div className="relative min-h-screen">
        <Seo title="Scholarship" description="Check back soon for upcoming scholarship opportunities." canonical={canonical} />
        <main className="relative z-10 flex min-h-screen flex-col items-center justify-center px-4 text-center">
          <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-border bg-muted/50">
            <CalendarOff className="h-9 w-9 text-muted-foreground" />
          </div>
          <h1 className="font-display text-3xl font-bold text-foreground sm:text-4xl">
            No Active Scholarship
          </h1>
          <p className="mt-3 max-w-md text-muted-foreground">
            There is no active scholarship at the moment. Please check back soon or contact us for updates.
          </p>
          <Link
            to="/"
            className="mt-8 inline-flex items-center gap-2 rounded-xl border border-border bg-muted/50 px-5 py-2.5 text-sm font-semibold text-foreground hover:bg-muted transition"
          >
            Back to Home
          </Link>
        </main>
        <LakshyaCoFooter />
      </div>
    );
  }

  /* ── Active scholarship from admin ─────────────────────────────────── */
  const highlights = Array.isArray(scholarship.highlights) ? scholarship.highlights : [];
  const benefits   = Array.isArray(scholarship.benefits)   ? scholarship.benefits   : [];
  const eligibility = Array.isArray(scholarship.eligibility) ? scholarship.eligibility : [];
  const importantDates = Array.isArray(scholarship.importantDates) ? scholarship.importantDates : [];
  const faqs = Array.isArray(scholarship.faqs) ? scholarship.faqs : [];

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <Seo
        title={scholarship.seoTitle || scholarship.title}
        description={scholarship.seoDescription || scholarship.subtitle}
        canonical={canonical}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'EducationalEvent',
          name: scholarship.title,
          startDate: scholarship.examDate,
          endDate: scholarship.registrationEndsAt,
          eventAttendanceMode: 'https://schema.org/OnlineEventAttendanceMode'
        }}
      />

      <main className="relative z-10 mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">

        {/* Hero */}
        <section className="grid gap-6 lg:grid-cols-[1.08fr_0.92fr] lg:items-center">
          <div className="space-y-6">
            <motion.div initial="hidden" animate="show" variants={fadeUp}
              className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/60 px-4 py-2 backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-orange-600" />
              <span className="text-[10px] font-semibold uppercase tracking-[0.25em] text-muted-foreground">
                Scholarship {new Date(scholarship.examDate).getFullYear()}
              </span>
            </motion.div>

            <motion.h1 initial="hidden" animate="show" custom={1} variants={fadeUp}
              className="font-display text-4xl font-bold leading-[1.05] sm:text-5xl lg:text-7xl">
              {scholarship.title}
            </motion.h1>

            {scholarship.subtitle && (
              <motion.p initial="hidden" animate="show" custom={2} variants={fadeUp}
                className="max-w-2xl text-base leading-8 text-muted-foreground sm:text-lg">
                {scholarship.subtitle}
              </motion.p>
            )}

            {highlights.length > 0 && (
              <motion.div initial="hidden" animate="show" custom={3} variants={fadeUp}
                className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {highlights.slice(0, 4).map((item) => (
                  <div key={item} className="rounded-2xl border border-border bg-card/80 p-4 backdrop-blur-xl">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-700 dark:text-orange-400">Highlight</p>
                    <p className="mt-2 text-sm text-foreground">{item}</p>
                  </div>
                ))}
              </motion.div>
            )}

            <motion.div initial="hidden" animate="show" custom={4} variants={fadeUp} className="flex flex-wrap gap-3">
              {registrationClosed ? (
                <div className="inline-flex items-center rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm font-semibold text-rose-700 dark:text-rose-200">
                  Registration Closed
                </div>
              ) : (
                <GradientButton as={Link} to="/scholarship/register">
                  Register Now <ArrowRight className="h-4 w-4" />
                </GradientButton>
              )}
              <GradientButton as={Link} to="#faq" variant="ghost">
                Learn More
              </GradientButton>
            </motion.div>
          </div>

          {/* Info card */}
          <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7 }} className="relative">
            <div className="absolute -inset-3 rounded-[2rem] bg-orange-400/15 blur-2xl" />
            <GlassCard className="relative overflow-hidden !p-0" hover={false}>
              <div className="border-b border-border bg-muted/30 p-5 sm:p-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/60 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-neon-cyan">
                  <ShieldCheck className="h-3 w-3 text-orange-600" /> Secure Registration
                </div>
                <h2 className="mt-3 font-display text-2xl font-bold text-foreground">{scholarship.title}</h2>
                {scholarship.subtitle && (
                  <p className="mt-1 text-sm text-muted-foreground">{scholarship.subtitle}</p>
                )}
              </div>

              <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
                {scholarship.examDate && (
                  <InfoTile icon={CalendarDays} label="Exam Date"
                    value={new Date(scholarship.examDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })} />
                )}
                {scholarship.registrationEndsAt && (
                  <InfoTile icon={Clock3} label="Registration Ends"
                    value={new Date(scholarship.registrationEndsAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })} />
                )}
                {scholarship.fee !== undefined && (
                  <InfoTile icon={BadgeIndianRupee} label="Fee" value={`₹${scholarship.fee}`} />
                )}
                {scholarship.maximumParticipants && (
                  <InfoTile
                    icon={Users2}
                    label="Seats Filled"
                    value={`${scholarship.seatsFilled || 0} / ${scholarship.maximumParticipants}`}
                  />
                )}
                {scholarship.examEnabled && scholarship.examSettings?.duration && (
                  <InfoTile icon={Clock3} label="Exam Duration" value={`${scholarship.examSettings.duration} minutes`} />
                )}
                <InfoTile icon={Users2} label="Mode" value="Online" />
              </div>

              <div className="border-t border-border bg-card/80 p-5 sm:p-6">
                <p className="th-label">Countdown to Registration Close</p>
                <div className="mt-3 grid grid-cols-3 gap-3 text-center">
                  {[
                    { label: 'Days',  value: timeLeft.days },
                    { label: 'Hours', value: timeLeft.hours },
                    { label: 'Mins',  value: timeLeft.minutes }
                  ].map((item) => (
                    <div key={item.label} className="rounded-2xl border border-border bg-muted/50 p-4">
                      <p className="font-display text-3xl font-bold text-foreground">{item.value}</p>
                      <p className="mt-1 th-label">{item.label}</p>
                    </div>
                  ))}
                </div>
              </div>
            </GlassCard>
          </motion.div>
        </section>

        {/* Benefits */}
        {benefits.length > 0 && (
          <section className="mt-12 grid gap-4 md:grid-cols-3">
            {benefits.map((item, idx) => (
              <motion.div key={item} initial="hidden" animate="show" custom={idx} variants={fadeUp}>
                <GlassCard className="!p-5" hover={false}>
                  <div className="flex items-start gap-3">
                    <div className="rounded-xl bg-orange-50 p-2 text-orange-700 dark:bg-orange-400/10 dark:text-orange-300">
                      <CheckCircle2 className="h-4 w-4" />
                    </div>
                    <p className="text-sm leading-6 text-muted-foreground">{item}</p>
                  </div>
                </GlassCard>
              </motion.div>
            ))}
          </section>
        )}

        {/* Eligibility & Important Dates */}
        {(eligibility.length > 0 || importantDates.length > 0) && (
          <section className="mt-12 grid gap-6 lg:grid-cols-2">
            {eligibility.length > 0 && (
              <GlassCard className="!p-6" hover={false}>
                <h3 className="font-display text-xl font-bold text-foreground">Eligibility</h3>
                <div className="mt-4 space-y-3">
                  {eligibility.map((item) => (
                    <div key={item} className="flex items-start gap-3 rounded-xl border border-border bg-muted/30 p-3">
                      <Target className="mt-0.5 h-4 w-4 text-orange-600" />
                      <span className="text-sm text-muted-foreground">{item}</span>
                    </div>
                  ))}
                </div>
              </GlassCard>
            )}

            {importantDates.length > 0 && (
              <GlassCard className="!p-6" hover={false}>
                <h3 className="font-display text-xl font-bold text-foreground">Important Dates</h3>
                <div className="mt-4 space-y-3">
                  {importantDates.map((item) => (
                    <div key={item.label} className="rounded-xl border border-border bg-muted/30 p-3">
                      <div className="flex items-center justify-between gap-4">
                        <p className="font-semibold text-foreground">{item.label}</p>
                        <p className="text-xs font-bold uppercase tracking-[0.15em] text-orange-700 dark:text-orange-400">{item.date}</p>
                      </div>
                      {item.description && (
                        <p className="mt-1 text-sm text-muted-foreground">{item.description}</p>
                      )}
                    </div>
                  ))}
                </div>
              </GlassCard>
            )}
          </section>
        )}

        {/* FAQ */}
        {faqs.length > 0 && (
          <section id="faq" className="mt-12">
            <div className="mb-5 flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-orange-600" />
              <h3 className="font-display text-xl font-bold text-foreground">FAQ</h3>
            </div>
            <div className="grid gap-4 lg:grid-cols-2">
              {faqs.map((item) => (
                <GlassCard key={item.question} className="!p-5" hover={false}>
                  <p className="font-semibold text-foreground">{item.question}</p>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.answer}</p>
                </GlassCard>
              ))}
            </div>
          </section>
        )}

        {/* CTA banner */}
        <section className="mt-12 rounded-[2rem] border border-orange-200 bg-orange-50/70 p-6 sm:p-8 dark:border-orange-400/20 dark:bg-orange-400/10">
          <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <p className="th-label">Scholarship Benefits</p>
              <h3 className="mt-2 font-display text-2xl font-bold text-foreground">Ready to register?</h3>
              <p className="mt-2 max-w-2xl text-sm leading-7 text-muted-foreground">
                Create your scholarship profile, pay ₹{scholarship.fee} securely, and receive your Scholarship ID plus confirmation email instantly.
              </p>
            </div>
            {registrationClosed ? (
              <div className="inline-flex items-center rounded-xl border border-rose-500/20 bg-rose-500/10 px-4 py-3 text-sm font-semibold text-rose-700 dark:text-rose-200">
                Registration Closed
              </div>
            ) : (
              <GradientButton as={Link} to="/scholarship/register">
                Register Now <ChevronRight className="h-4 w-4" />
              </GradientButton>
            )}
          </div>
        </section>

      </main>
      <LakshyaCoFooter />
    </div>
  );
}

function InfoTile({ icon: Icon, label, value }) {
  return (
    <div className="rounded-2xl border border-border bg-muted/50 p-4">
      <div className="flex items-center gap-2 text-orange-600">
        <Icon className="h-4 w-4" />
        <p className="th-label">{label}</p>
      </div>
      <p className="mt-2 font-display text-xl font-bold text-foreground">{value}</p>
    </div>
  );
}
