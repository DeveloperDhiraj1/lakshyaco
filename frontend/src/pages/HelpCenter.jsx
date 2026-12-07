import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, UserCircle, CreditCard, GraduationCap, Trophy, MonitorPlay, HelpCircle, LifeBuoy } from 'lucide-react';
import Seo from '../components/Seo';
import SiteHeader from '../components/SiteHeader';
import LakshyaCoFooter from '../components/LakshyaCoFooter';
import GlassCard from '../components/ui/GlassCard';
import { Accordion } from '../components/ui/accordion';

const categories = [
  { id: 'account', label: 'Account', icon: UserCircle },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'courses', label: 'Courses', icon: GraduationCap },
  { id: 'scholarship', label: 'Scholarship', icon: Trophy },
  { id: 'live', label: 'Live Classes', icon: MonitorPlay },
  { id: 'tech', label: 'Technical Issues', icon: HelpCircle }
];

const allFaqs = [
  { category: 'account', question: 'How do I reset my password?', answer: 'Go to the login page and click "Forgot Password". Enter your registered email to receive a reset link.' },
  { category: 'account', question: 'Can I change my registered email?', answer: 'Currently, email changes are not supported directly from the dashboard for security reasons. Please contact support.' },
  { category: 'payments', question: 'What payment methods are accepted?', answer: 'We accept UPI, Credit/Debit cards, and Net Banking via Razorpay.' },
  { category: 'payments', question: 'Why did my payment fail but money was deducted?', answer: 'In case of a failed transaction where money was deducted, it is automatically refunded by your bank within 5-7 business days.' },
  { category: 'courses', question: 'Do I get lifetime access to courses?', answer: 'Access duration depends on the specific course or subscription plan you purchased. Please check the course details page.' },
  { category: 'scholarship', question: 'How is the scholarship test conducted?', answer: 'The test is conducted online in a proctored environment on the scheduled exam date. You will receive a unique link via email.' },
  { category: 'live', question: 'What if I miss a live class?', answer: 'Recordings of all live classes are uploaded to your dashboard within 24 hours of the session ending.' },
  { category: 'tech', question: 'The mock test is not loading. What should I do?', answer: 'Please clear your browser cache, ensure you have a stable internet connection, and try using Google Chrome.' },
];

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: (i = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.5, delay: i * 0.05, ease: [0.22, 1, 0.36, 1] } })
};

export default function HelpCenter() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');

  const filteredFaqs = allFaqs.filter(faq => {
    const matchesSearch = faq.question.toLowerCase().includes(searchQuery.toLowerCase()) || faq.answer.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = activeCategory === 'all' || faq.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <Seo title="Help Center - LakshyaCo" description="Find answers to common questions about LakshyaCo accounts, payments, and courses." />
      <SiteHeader />
      
      <main className="relative z-10 mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
        <motion.div initial="hidden" animate="show" variants={fadeUp} className="mb-12 text-center">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.25em] text-orange-700 dark:text-orange-400">Support centre</p>
          <h1 className="font-heading text-4xl font-bold md:text-5xl">How can we <span className="text-orange-600 dark:text-orange-400">help?</span></h1>
          <div className="mx-auto mt-8 relative max-w-2xl">
            <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
            <input 
              type="text" 
              placeholder="Search for articles, questions, or topics..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-2xl border border-slate-200 bg-white py-4 pl-12 pr-4 text-slate-900 shadow-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 dark:border-white/10 dark:bg-slate-900 dark:text-white"
            />
          </div>
        </motion.div>

        <div className="grid gap-8 md:grid-cols-[250px_1fr]">
          <motion.aside initial="hidden" animate="show" variants={fadeUp} custom={1} className="space-y-2">
            <button 
              onClick={() => setActiveCategory('all')}
              className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${activeCategory === 'all' ? 'bg-gradient-primary text-slate-950 shadow-sm' : 'text-muted-foreground hover:bg-orange-50 hover:text-orange-700 dark:hover:bg-orange-400/10 dark:hover:text-orange-300'}`}
            >
              <LifeBuoy className="h-5 w-5" /> All Topics
            </button>
            {categories.map(cat => (
              <button 
                key={cat.id}
                onClick={() => setActiveCategory(cat.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium transition ${activeCategory === cat.id ? 'bg-gradient-primary text-slate-950 shadow-sm' : 'text-muted-foreground hover:bg-orange-50 hover:text-orange-700 dark:hover:bg-orange-400/10 dark:hover:text-orange-300'}`}
              >
                <cat.icon className="h-5 w-5" /> {cat.label}
              </button>
            ))}
          </motion.aside>

          <motion.div initial="hidden" animate="show" variants={fadeUp} custom={2}>
            <GlassCard className="!p-6 md:!p-8">
              <h2 className="mb-6 font-heading text-2xl font-bold">Frequently Asked Questions</h2>
              {filteredFaqs.length > 0 ? (
                <Accordion items={filteredFaqs} />
              ) : (
                <div className="py-12 text-center text-muted-foreground">
                  No results found for "{searchQuery}". Try a different term or contact support.
                </div>
              )}
            </GlassCard>

            <div className="mt-8 rounded-2xl border border-border bg-muted/30 p-6 text-center">
              <h3 className="font-heading text-lg font-bold">Still need help?</h3>
              <p className="mt-2 text-sm text-muted-foreground">Our support team is available Monday to Saturday, 9 AM - 6 PM.</p>
              <a href="/contact" className="mt-4 inline-block font-semibold text-primary hover:underline">Contact Support →</a>
            </div>
          </motion.div>
        </div>
      </main>

      <LakshyaCoFooter />
    </div>
  );
}
