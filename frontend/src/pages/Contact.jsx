import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, MapPin, Clock, Send, Loader2, Linkedin, Github, Phone } from 'lucide-react';
import Seo from '../components/Seo';
import SiteHeader from '../components/SiteHeader';
import LakshyaCoFooter from '../components/LakshyaCoFooter';
import GlassCard from '../components/ui/GlassCard';
import { Button } from '../components/ui/button';
import { useDispatch } from 'react-redux';
import { addToast } from '../store/slices/uiSlice';

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: (i = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.5, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] } })
};

export default function Contact() {
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setLoading(true);
    const formData = new FormData(e.currentTarget);
    const firstName = String(formData.get('firstName') || '').trim();
    const lastName = String(formData.get('lastName') || '').trim();
    const email = String(formData.get('email') || '').trim();
    const subject = String(formData.get('subject') || '').trim();
    const message = String(formData.get('message') || '').trim();
    const body = `Name: ${firstName} ${lastName}\nEmail: ${email}\n\n${message}`;

    window.location.href = `mailto:lakshyaco198@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setLoading(false);
    dispatch(addToast({ message: 'Your email app has been opened. Please send the prepared message to contact us.', type: 'info' }));
  };

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <Seo title="Contact Us - LakshyaCo" description="Get in touch with the LakshyaCo team for support, business inquiries, and feedback." />
      <SiteHeader />
      
      <main className="relative z-10 mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-16 lg:px-8">
        <motion.div initial="hidden" animate="show" variants={fadeUp} className="mb-16 text-center">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.25em] text-orange-700 dark:text-orange-400">LakshyaCo support</p>
          <h1 className="font-heading text-4xl font-bold md:text-5xl">Get in <span className="text-orange-600 dark:text-orange-400">touch</span></h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
            Have a question about our platform or need technical support? We're here to help.
          </p>
        </motion.div>

        <div className="grid gap-8 lg:grid-cols-2">
          <motion.div initial="hidden" animate="show" variants={fadeUp} custom={1}>
            <GlassCard className="h-full !p-8 md:!p-10">
              <h2 className="mb-6 font-heading text-2xl font-bold">Send us a message</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">First Name</label>
                    <input required name="firstName" type="text" className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 dark:border-white/10 dark:bg-slate-900" placeholder="John" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Last Name</label>
                    <input required name="lastName" type="text" className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 dark:border-white/10 dark:bg-slate-900" placeholder="Doe" />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Email Address</label>
                  <input required name="email" type="email" className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 dark:border-white/10 dark:bg-slate-900" placeholder="john@example.com" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Subject</label>
                  <input required name="subject" type="text" className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 dark:border-white/10 dark:bg-slate-900" placeholder="How can we help?" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Message</label>
                  <textarea required name="message" rows="4" className="w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-orange-400 focus:ring-2 focus:ring-orange-100 dark:border-white/10 dark:bg-slate-900" placeholder="Write your message here..." />
                </div>
                <Button type="submit" disabled={loading} className="w-full gap-2">
                  {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <><Send className="h-4 w-4" /> Send Message</>}
                </Button>
              </form>
            </GlassCard>
          </motion.div>

          <motion.div initial="hidden" animate="show" variants={fadeUp} custom={2} className="space-y-6">
            <GlassCard className="!p-8">
              <h3 className="mb-6 font-heading text-xl font-bold">Contact Information</h3>
              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <div className="rounded-full bg-orange-50 p-3 text-orange-700 dark:bg-orange-400/10 dark:text-orange-300"><Mail className="h-5 w-5" /></div>
                  <div>
                    <p className="font-medium">Email Support</p>
                    <a href="mailto:lakshyaco198@gmail.com" className="text-sm text-muted-foreground hover:underline">lakshyaco198@gmail.com</a>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="rounded-full bg-orange-50 p-3 text-orange-700 dark:bg-orange-400/10 dark:text-orange-300"><Phone className="h-5 w-5" /></div>
                  <div>
                    <p className="font-medium">Phone Support</p>
                    <a href="tel:+919685957292" className="text-sm text-muted-foreground hover:underline">96859 57292</a>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="rounded-full bg-orange-50 p-3 text-orange-700 dark:bg-orange-400/10 dark:text-orange-300"><Clock className="h-5 w-5" /></div>
                  <div>
                    <p className="font-medium">Working Hours</p>
                    <p className="text-sm text-muted-foreground">Monday - Saturday</p>
                    <p className="text-sm text-muted-foreground">9:00 AM - 6:00 PM IST</p>
                  </div>
                </div>
                <div className="flex items-start gap-4">
                  <div className="rounded-full bg-orange-50 p-3 text-orange-700 dark:bg-orange-400/10 dark:text-orange-300"><MapPin className="h-5 w-5" /></div>
                  <div>
                    <p className="font-medium">Office Location</p>
                    <p className="text-sm text-muted-foreground">LakshyaCo EduTech</p>
                    <p className="text-sm text-muted-foreground">Neelbad, Bhopal, Madhya Pradesh 462044</p>
                  </div>
                </div>
              </div>
            </GlassCard>

            <GlassCard className="overflow-hidden !p-0">
              <iframe
                title="LakshyaCo EduTech office location in Neelbad, Bhopal"
                src="https://www.google.com/maps?q=LakshyaCo%20EduTech%2C%20Neelbad%2C%20Bhopal%2C%20Madhya%20Pradesh%20462044&output=embed"
                className="h-48 w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
            </GlassCard>

            <div className="flex gap-4">
               <a href="https://www.linkedin.com/in/lakshyaco/" target="_blank" rel="noreferrer" className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-card font-medium transition hover:bg-muted">
                 <Linkedin className="h-5 w-5 text-[#0A66C2] dark:text-white" /> LinkedIn
               </a>
               <a href="https://github.com/lakshyaco" target="_blank" rel="noreferrer" className="flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-border bg-card font-medium transition hover:bg-muted">
                 <Github className="h-5 w-5" /> GitHub
               </a>
            </div>
          </motion.div>
        </div>
      </main>

      <LakshyaCoFooter />
    </div>
  );
}
