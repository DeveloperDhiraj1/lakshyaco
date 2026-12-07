import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { BookOpen, Video, GraduationCap, ArrowRight, Server, Database, Code2, LayoutTemplate, Linkedin, ArrowUpRight } from 'lucide-react';
import Seo from '../components/Seo';
import SiteHeader from '../components/SiteHeader';
import LakshyaCoFooter from '../components/LakshyaCoFooter';
import GlassCard from '../components/ui/GlassCard';
import { Button } from '../components/ui/button';

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: (i = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.6, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] } })
};

export default function About() {
  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <Seo title="About LakshyaCo" description="Learn about LakshyaCo, our mission, vision, and the technology driving modern education." />
      <SiteHeader />
      
      <main className="relative z-10 mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <motion.div initial="hidden" animate="show" variants={fadeUp} className="mb-16 text-center">
          <h1 className="font-heading text-4xl font-bold tracking-tight md:text-6xl">About <span className="text-orange-600 dark:text-orange-400">LakshyaCo</span></h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-muted-foreground">
            Revolutionizing competitive exam preparation with AI-driven insights, premium content, and a seamless learning experience.
          </p>
        </motion.div>

        <div className="mb-20 grid gap-8 md:grid-cols-2">
          <motion.div initial="hidden" whileInView="show" viewport={{ once: true }} variants={fadeUp} custom={1}>
            <GlassCard className="h-full !p-8">
              <h2 className="mb-4 font-heading text-2xl font-bold">Our Mission</h2>
              <p className="text-muted-foreground leading-relaxed">
                To make high-quality education affordable, accessible, and highly effective for every student preparing for competitive exams like placements, PSU recruitment, GATE, and competitive exams. We believe technology should eliminate barriers, not create them.
              </p>
            </GlassCard>
          </motion.div>
          <motion.div initial="hidden" whileInView="show" viewport={{ once: true }} variants={fadeUp} custom={2}>
            <GlassCard className="h-full !p-8">
              <h2 className="mb-4 font-heading text-2xl font-bold">Our Vision</h2>
              <p className="text-muted-foreground leading-relaxed">
                To become India's most trusted digital learning ecosystem where every aspirant receives personalized mentorship, adaptive mock tests, and a clearly defined roadmap to success.
              </p>
            </GlassCard>
          </motion.div>
        </div>

        <motion.section initial="hidden" whileInView="show" viewport={{ once: true }} variants={fadeUp} className="mb-20">
          <h2 className="mb-10 text-center font-heading text-3xl font-bold">Platform Features</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { title: 'AI Mock Tests', desc: 'Adaptive difficulty matching real exam patterns.', icon: BookOpen },
              { title: 'AI Notes Generator', desc: 'Instant flashcards and topic summaries.', icon: LayoutTemplate },
              { title: 'Live Classes', desc: 'Daily interactive sessions with expert mentors.', icon: Video },
              { title: 'Recorded Classes', desc: 'Unlimited access to extensive video libraries.', icon: Video },
              { title: 'Scholarship Tests', desc: 'Rewarding talent with premium course access.', icon: GraduationCap },
              { title: 'Digital Library', desc: 'Curated e-books and practice papers.', icon: BookOpen }
            ].map((f, i) => (
              <GlassCard key={i} className="!p-6 flex flex-col items-center text-center">
                <div className="mb-4 rounded-full bg-orange-50 p-4 text-orange-700 dark:bg-orange-400/10 dark:text-orange-300">
                  <f.icon className="h-6 w-6" />
                </div>
                <h3 className="mb-2 font-heading text-lg font-semibold">{f.title}</h3>
                <p className="text-sm text-muted-foreground">{f.desc}</p>
              </GlassCard>
            ))}
          </div>
        </motion.section>

        <motion.section initial="hidden" whileInView="show" viewport={{ once: true }} variants={fadeUp} className="hidden">
          <GlassCard className="overflow-hidden !p-0">
            <div className="grid md:grid-cols-2">
              <div className="p-8 md:p-12 flex flex-col justify-center">
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-border bg-muted/50 px-3 py-1">
                  <span role="img" aria-label="wave">👋</span> <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Meet the Founder</span>
                </div>
                <h2 className="mb-2 font-heading text-3xl font-bold">LakshyaCo Team</h2>
                <p className="mb-6 font-medium text-orange-700 dark:text-orange-400">Founder & Full Stack Developer</p>
                <p className="mb-6 text-muted-foreground leading-relaxed">
                  As a Full Stack MERN Developer, I designed LakshyaCo to bridge the gap between premium education and affordability. My goal is to build tools that actively guide students toward their dream careers.
                </p>
                <div className="flex gap-4">
                  <Button asChild variant="outline">
                    <a href="https://www.linkedin.com/in/lakshyaco/" target="_blank" rel="noreferrer">LinkedIn</a>
                  </Button>
                  <Button asChild variant="outline">
                    <a href="https://github.com/lakshyaco" target="_blank" rel="noreferrer">GitHub</a>
                  </Button>
                </div>
              </div>
              <div className="bg-muted/30 p-8 flex items-center justify-center">
                <img src="/images/founder.jpg" alt="LakshyaCo founder" className="h-64 w-64 rounded-full border-4 border-border object-cover shadow-2xl" />
              </div>
            </div>
          </GlassCard>
        </motion.section>

        <motion.section initial="hidden" whileInView="show" viewport={{ once: true }} variants={fadeUp} className="mb-20" aria-labelledby="founding-team-title">
          <div className="mb-10 text-center">
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-400">LakshyaCo EduTech</span>
            <h2 id="founding-team-title" className="mt-3 font-heading text-3xl font-bold sm:text-4xl">Our Founding Team</h2>
            <p className="mx-auto mt-3 max-w-2xl text-muted-foreground">A leadership team focused on building an accessible, innovative, and career-oriented educational ecosystem.</p>
          </div>
          <div className="space-y-6">
            <GlassCard className="overflow-hidden !p-0 transition-shadow duration-300 hover:shadow-xl">
              <div className="grid items-center md:grid-cols-[220px_1fr]">
                <div className="flex h-full min-h-[250px] items-center justify-center bg-gradient-to-br from-emerald-500 to-teal-700 p-8"><img src="/images/founder.jpg" alt="LakshyaCo founder" className="h-40 w-40 rounded-full border-4 border-white/70 object-cover shadow-2xl" /></div>
                <div className="p-8 md:p-10">
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-400">Founder &amp; CEO</p>
                  <h3 className="mt-2 font-heading text-3xl font-bold">LakshyaCo Team</h3>
                  <div className="mt-5 space-y-4 leading-relaxed text-muted-foreground">
                    <p>LakshyaCo Team is the Founder and CEO of LakshyaCo EduTech, driven by a vision to transform education through technology, innovation, and practical learning.</p>
                    <p>He initiated and independently developed LakshyaCo from scratch, turning an idea into an educational technology platform designed to make learning more accessible, interactive, and career-oriented.</p>
                    <p>He leads product development, business strategy, marketing roadmap, course planning, sales strategy, and long-term growth initiatives.</p>
                    <p>His mission is to bridge the gap between academic education and industry requirements by empowering students with practical skills, technical knowledge, and meaningful career opportunities.</p>
                  </div>
                  <div className="mt-6 flex flex-wrap gap-4">
                    <a href="https://www.linkedin.com/in/lakshyaco/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 transition-colors hover:text-emerald-900 dark:text-emerald-400 dark:hover:text-emerald-300" aria-label="LakshyaCo Team LinkedIn"><Linkedin className="h-4 w-4" /> LinkedIn <ArrowUpRight className="h-3.5 w-3.5" /></a>
                    <a href="https://github.com/lakshyaco" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 transition-colors hover:text-emerald-900 dark:text-emerald-400 dark:hover:text-emerald-300" aria-label="LakshyaCo Team GitHub">GitHub <ArrowUpRight className="h-3.5 w-3.5" /></a>
                  </div>
                </div>
              </div>
            </GlassCard>
            <GlassCard className="overflow-hidden !p-0 transition-shadow duration-300 hover:shadow-xl">
              <div className="grid items-center md:grid-cols-[220px_1fr]">
                <div className="flex h-full min-h-[250px] items-center justify-center bg-gradient-to-br from-teal-500 to-cyan-700 p-8"><img src="/logo.png" alt="LakshyaCo Academic Team" className="h-40 w-40 rounded-full border-4 border-white/70 object-cover shadow-2xl" /></div>
                <div className="p-8 md:p-10">
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700 dark:text-emerald-400">Co-Founder</p>
                  <h3 className="mt-2 font-heading text-3xl font-bold">LakshyaCo Academic Team</h3>
                  <div className="mt-5 space-y-4 leading-relaxed text-muted-foreground">
                    <p>LakshyaCo Academic Team is the Co-Founder of LakshyaCo EduTech, contributing to the organization&apos;s vision of building an accessible, innovative, and career-focused educational ecosystem.</p>
                    <p>He contributes to organizational development, strategic initiatives, leadership, operations, and the expansion of the LakshyaCo EduTech ecosystem.</p>
                    <p>His commitment is to create an environment where students can learn beyond textbooks, develop practical abilities, and work towards achieving their career aspirations.</p>
                  </div>
                  <a href="https://www.linkedin.com/in/lakshyaco/" target="_blank" rel="noreferrer" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 transition-colors hover:text-emerald-900 dark:text-emerald-400 dark:hover:text-emerald-300" aria-label="LakshyaCo Academic Team LinkedIn"><Linkedin className="h-4 w-4" /> LinkedIn <ArrowUpRight className="h-3.5 w-3.5" /></a>
                </div>
              </div>
            </GlassCard>
          </div>
        </motion.section>

        <motion.section initial="hidden" whileInView="show" viewport={{ once: true }} variants={fadeUp} className="mb-20 text-center">
          <h2 className="mb-10 font-heading text-3xl font-bold">Technology Stack</h2>
          <div className="flex flex-wrap justify-center gap-4">
            {[
              { name: 'React', icon: LayoutTemplate },
              { name: 'Node.js', icon: Server },
              { name: 'Express', icon: Server },
              { name: 'MongoDB', icon: Database },
              { name: 'Tailwind CSS', icon: Code2 },
              { name: 'Framer Motion', icon: LayoutTemplate }
            ].map((tech, i) => (
              <div key={i} className="flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2 font-semibold">
                <tech.icon className="h-4 w-4 text-orange-600" /> {tech.name}
              </div>
            ))}
          </div>
        </motion.section>

        <div className="text-center">
          <Button asChild size="lg" className="rounded-full px-8">
            <Link to="/courses">Explore Courses <ArrowRight className="ml-2 h-4 w-4" /></Link>
          </Button>
        </div>
      </main>

      <LakshyaCoFooter />
    </div>
  );
}
