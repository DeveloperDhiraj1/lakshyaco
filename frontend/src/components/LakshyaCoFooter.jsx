import React from "react";

import { Link } from "react-router-dom";

import { motion } from "framer-motion";

import {

  Instagram,

  Linkedin,

  X,

  Youtube,

} from "lucide-react";



import logo from "../assets/logo.png";



const footerColumns = {

  platform: [
    { label: "Courses", to: "/courses" },
    { label: "Live Classes", to: "/live-classes" },
    { label: "Library", to: "/library" },
    { label: "Exam Notifications", to: "/exam-notifications" },
    { label: "Exam Calendar", to: "/exam-calendar" }

  ],

  company: [

    { label: "About", to: "/about" },
    { label: "Contact", to: "/contact" },
    { label: "Blog", to: "/blogs" },
    { label: "Events & Moments", to: "/gallery" }

  ],

  legal: [

    { label: "Privacy Policy", to: "/privacy-policy" },

    { label: "Terms & Conditions", to: "/terms-and-conditions" },

    { label: "Refund Policy", to: "/refund-policy" },

    { label: "Help Center", to: "/help-center" }

  ]

};



function SocialIconLink({ href, label, children }) {

  return (

    <a

      href={href}

      target="_blank"

      rel="noreferrer"

      aria-label={label}

      className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground shadow-sm transition hover:-translate-y-0.5 hover:border-primary/50 hover:bg-accent hover:text-secondary dark:border-white/10 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-primary/30 dark:hover:bg-primary/10 dark:hover:text-primary"

    >

      {children}

    </a>

  );

}



export default function LakshyaCoFooter() {
  return (
    <motion.footer

      initial={{ opacity: 0, y: 8 }}

      whileInView={{ opacity: 1, y: 0 }}

      viewport={{ once: true }}

      transition={{ duration: 0.35, ease: "easeOut" }}

      className="w-full border-t border-slate-200 bg-white text-slate-900 dark:border-white/10 dark:bg-slate-950 dark:text-white"

    >

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">

        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">

          <div className="space-y-4">

            <Link to="/" className="flex items-center gap-3">

              <img

                src={logo}

                alt="LakshyaCo"

                className="h-10 w-10 rounded-full object-cover ring-1 ring-primary/25 shadow-sm dark:ring-white/10"

              />

              <div className="leading-tight">

                <p className="text-[10px] font-semibold uppercase tracking-[0.35em] text-muted-foreground">

                  LakshyaCo

                </p>

                <p className="font-heading text-base font-bold">EdTech, premium</p>

              </div>

            </Link>



            <p className="max-w-sm text-sm leading-6 text-muted-foreground">

              Mock tests, courses, live classes, and curated learning for

              Placement drives, PSU recruitment, GATE, and competitive exams.

            </p>

          </div>



          <div className="space-y-3">

            <h3 className="font-heading text-sm font-semibold tracking-tight">Platform</h3>

            <ul className="space-y-2 text-sm text-muted-foreground">

              {footerColumns.platform.map((item) => (

                <li key={item.to}>

                  <Link

                    to={item.to}

                    className="inline-flex items-center gap-2 rounded-lg transition hover:text-secondary hover:underline dark:hover:text-primary"

                  >

                    {item.label}

                  </Link>

                </li>

              ))}

            </ul>

          </div>



          <div className="space-y-3">

            <h3 className="font-heading text-sm font-semibold tracking-tight">Company</h3>

            <ul className="space-y-2 text-sm text-muted-foreground">

              {footerColumns.company.map((item) => (

                <li key={item.to}>

                  <Link

                    to={item.to}

                    className="inline-flex items-center gap-2 rounded-lg transition hover:text-secondary hover:underline dark:hover:text-primary"

                  >

                    {item.label}

                  </Link>

                </li>

              ))}

            </ul>

          </div>



          <div className="space-y-3">

            <h3 className="font-heading text-sm font-semibold tracking-tight">Legal & Support</h3>

            <ul className="space-y-2 text-sm text-muted-foreground">

              {footerColumns.legal.map((item) => (

                <li key={item.to}>

                  <Link

                    to={item.to}

                    className="inline-flex items-center gap-2 rounded-lg transition hover:text-secondary hover:underline dark:hover:text-primary"

                  >

                    {item.label}

                  </Link>

                </li>

              ))}

            </ul>

          </div>

        </div>



        <div className="mt-12 border-t border-border pt-6">

          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">

            <p className="text-sm text-muted-foreground">

              © {new Date().getFullYear()} LakshyaCo. All rights reserved.

            </p>



            <div className="flex flex-wrap items-center gap-3">

              <SocialIconLink href="https://www.linkedin.com/" label="LinkedIn">

                <Linkedin className="h-5 w-5" />

              </SocialIconLink>

              <SocialIconLink href="https://www.youtube.com/" label="YouTube">

                <Youtube className="h-5 w-5" />

              </SocialIconLink>

              <SocialIconLink href="https://www.instagram.com/" label="Instagram">

                <Instagram className="h-5 w-5" />

              </SocialIconLink>

              <SocialIconLink href="https://x.com/" label="X">

                <X className="h-5 w-5" />

              </SocialIconLink>

            </div>



            <p className="text-sm text-muted-foreground">

              Made with <span className="text-destructive">❤️</span> in India

            </p>

          </div>

        </div>

      </div>

    </motion.footer>

  );

}
