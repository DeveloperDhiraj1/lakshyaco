import React from 'react';
import { motion } from 'framer-motion';
import Seo from '../components/Seo';
import SiteHeader from '../components/SiteHeader';
import LakshyaCoFooter from '../components/LakshyaCoFooter';
import GlassCard from '../components/ui/GlassCard';

export default function Terms() {
  const lastUpdated = "July 12, 2026";

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <Seo title="Terms & Conditions - LakshyaCo" description="Read the Terms and Conditions for using the LakshyaCo platform." />
      <div className="pointer-events-none absolute inset-0 bg-mesh-dark opacity-0 dark:opacity-40" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 bg-mesh-light opacity-80 dark:opacity-0" aria-hidden="true" />
      <SiteHeader />
      
      <main className="relative z-10 mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-12 text-center">
          <h1 className="font-heading text-4xl font-bold md:text-5xl">Terms & Conditions</h1>
          <p className="mt-4 text-muted-foreground">Last updated: {lastUpdated}</p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <GlassCard className="prose prose-slate max-w-none dark:prose-invert prose-headings:font-heading prose-a:text-primary !p-8 md:!p-12">
            <h2>1. Acceptance of Terms</h2>
            <p>By accessing and using LakshyaCo, you accept and agree to be bound by the terms and provisions of this agreement.</p>

            <h2>2. Account Rules</h2>
            <p>You must provide accurate and complete information when creating an account. You are responsible for safeguarding your password. Account sharing is strictly prohibited and may result in permanent suspension.</p>

            <h2>3. Course & Content Access</h2>
            <p>Upon enrollment or subscription, you are granted a limited, non-exclusive, non-transferable license to access the content for personal educational purposes. You may not download, record, or distribute any premium content.</p>

            <h2>4. Scholarship Rules</h2>
            <p>Scholarship tests must be taken fairly. Any attempt to use unfair means, multiple accounts, or external assistance will result in immediate disqualification. The decision of the LakshyaCo team regarding rankings and rewards is final.</p>

            <h2>5. Payments & Subscriptions</h2>
            <p>All payments are subject to verification. Subscriptions will auto-renew unless cancelled prior to the billing date. Pricing is subject to change with prior notice.</p>

            <h2>6. Exam & Mock Test Rules</h2>
            <p>Mock tests are designed to simulate real exam environments. Users are expected to complete them without unfair practices to benefit from the AI analytics. We reserve the right to reset suspicious scores.</p>

            <h2>7. Intellectual Property</h2>
            <p>All content, including videos, notes, mock questions, and logos, is the property of LakshyaCo and protected by copyright laws. Unauthorized reproduction is prohibited.</p>

            <h2>8. Termination</h2>
            <p>We may terminate or suspend access to our service immediately, without prior notice or liability, for any reason whatsoever, including without limitation if you breach the Terms.</p>

            <h2>9. Limitation of Liability</h2>
            <p>LakshyaCo is an educational tool. We do not guarantee success in competitive exams. We are not liable for any indirect, incidental, or consequential damages resulting from your use of the platform.</p>

            <h2>10. Contact</h2>
            <p>For questions regarding these terms, please contact us at dhirajsingh13758@gmail.com.</p>
          </GlassCard>
        </motion.div>
      </main>

      <LakshyaCoFooter />
    </div>
  );
}
