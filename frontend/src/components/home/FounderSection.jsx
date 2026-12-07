import React from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Linkedin, Github, ArrowRight } from 'lucide-react';
import { Button } from '../ui/button';

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.6, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] }
  })
};

const highlights = [
  { icon: '🚀', text: 'Smart Digital Learning' },
  { icon: '📚', text: 'Mock Tests' },
  { icon: '🎓', text: 'Scholarship Programs' },
  { icon: '🤖', text: 'AI Notes Generator' },
  { icon: '💻', text: 'MERN Stack' },
  { icon: '📖', text: 'Blogs & Library' }
];

export default function FounderSection() {
  return (
    <section className="mb-20" id="founder">
      <div className="mx-auto max-w-7xl">
        <motion.div
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: '-80px' }}
          className="relative overflow-hidden rounded-[2.5rem] border border-border bg-card p-8 shadow-[0_8px_40px_-12px_rgba(0,0,0,0.1)] md:p-12 lg:p-16 dark:shadow-none"
        >
          {/* Gradient Background elements */}
          <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-primary/10 blur-3xl" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-20 -left-20 h-64 w-64 rounded-full bg-secondary/10 blur-3xl" aria-hidden="true" />
          
          <div className="grid gap-12 lg:grid-cols-[auto_1fr] lg:items-center">
            
            {/* Left Side: Founder Image */}
            <motion.div variants={fadeUp} custom={0} className="relative mx-auto lg:mx-0">
              <motion.div
                animate={{ y: [-8, 8, -8] }}
                transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
                className="relative h-64 w-64 overflow-hidden rounded-full border-4 border-white bg-muted shadow-2xl dark:border-slate-800 md:h-80 md:w-80"
                style={{
                  background: 'linear-gradient(135deg, rgba(124, 58, 237, 0.2), rgba(219, 39, 119, 0.2))',
                }}
              >
                <img
                  src="/images/founder.jpg"
                  alt="LakshyaCo founder"
                  className="h-full w-full object-cover"
                  loading="lazy"
                />
              </motion.div>
              
              {/* Decorative gradient border ring */}
              <div className="absolute -inset-4 z-[-1] rounded-full bg-gradient-to-tr from-primary/30 to-secondary/30 opacity-60 blur-md" />
            </motion.div>
            
            {/* Right Side: Content */}
            <div className="relative z-10 text-center lg:text-left">
              <motion.div variants={fadeUp} custom={1} className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-muted/50 px-4 py-1.5 backdrop-blur-md">
                <span role="img" aria-label="Waving hand">👋</span>
                <span className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  Meet the Founder
                </span>
              </motion.div>
              
              <motion.h2 variants={fadeUp} custom={2} className="mb-3 font-heading text-4xl font-bold tracking-tight text-foreground md:text-5xl lg:text-6xl">
                LakshyaCo Team
              </motion.h2>
              
              <motion.p variants={fadeUp} custom={3} className="mb-6 text-lg font-medium text-primary">
                Founder & Full Stack Developer
              </motion.p>
              
              <motion.div variants={fadeUp} custom={4} className="mx-auto mb-8 max-w-2xl space-y-4 text-base leading-relaxed text-muted-foreground lg:mx-0">
                <p>
                  LakshyaCo was created with one mission—to make quality education affordable, accessible, and technology-driven for every student.
                </p>
                <p>
                  As a Full Stack MERN Developer, I designed LakshyaCo to help students prepare for competitive exams through digital study tools, mock tests, scholarship programs, blogs, a digital library, live classes, and premium learning experiences.
                </p>
              </motion.div>
              
              {/* Feature Highlights Grid */}
              <motion.div variants={fadeUp} custom={5} className="mx-auto mb-10 grid max-w-2xl grid-cols-2 gap-3 sm:grid-cols-3 lg:mx-0">
                {highlights.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-2 rounded-xl border border-border bg-background/50 px-3 py-2 text-sm font-medium text-foreground transition hover:scale-105 hover:bg-muted">
                    <span className="text-base" aria-hidden="true">{item.icon}</span>
                    <span className="truncate">{item.text}</span>
                  </div>
                ))}
              </motion.div>
              
              {/* Buttons */}
              <motion.div variants={fadeUp} custom={6} className="flex flex-col items-center justify-center gap-4 sm:flex-row lg:justify-start">
                <Button asChild size="lg" className="w-full gap-2 sm:w-auto">
                  <Link to="/about">
                    View My Journey <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                
                <div className="flex w-full gap-4 sm:w-auto">
                  <Button asChild size="lg" variant="outline" className="flex-1 gap-2 bg-background/50 hover:bg-muted sm:flex-auto">
                    <a href="https://www.linkedin.com/in/lakshyaco/" target="_blank" rel="noopener noreferrer" aria-label="Connect on LinkedIn">
                      <Linkedin className="h-4 w-4 text-[#0A66C2] dark:text-white" /> <span className="hidden sm:inline">LinkedIn</span>
                    </a>
                  </Button>
                  <Button asChild size="lg" variant="outline" className="flex-1 gap-2 bg-background/50 hover:bg-muted sm:flex-auto">
                    <a href="https://github.com/lakshyaco" target="_blank" rel="noopener noreferrer" aria-label="GitHub Profile">
                      <Github className="h-4 w-4" /> <span className="hidden sm:inline">GitHub</span>
                    </a>
                  </Button>
                </div>
              </motion.div>
              
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
