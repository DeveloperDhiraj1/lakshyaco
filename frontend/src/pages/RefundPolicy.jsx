import React from 'react';
import { motion } from 'framer-motion';
import Seo from '../components/Seo';
import SiteHeader from '../components/SiteHeader';
import LakshyaCoFooter from '../components/LakshyaCoFooter';
import GlassCard from '../components/ui/GlassCard';

export default function RefundPolicy() {
  const lastUpdated = "July 12, 2026";

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <Seo title="Refund Policy - LakshyaCo" description="Understanding our refund policy for courses, mock tests, and scholarships." />
      <div className="pointer-events-none absolute inset-0 bg-mesh-dark opacity-0 dark:opacity-40" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 bg-mesh-light opacity-80 dark:opacity-0" aria-hidden="true" />
      <SiteHeader />
      
      <main className="relative z-10 mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-12 text-center">
          <h1 className="font-heading text-4xl font-bold md:text-5xl">Refund Policy</h1>
          <p className="mt-4 text-muted-foreground">Last updated: {lastUpdated}</p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <GlassCard className="prose prose-slate max-w-none dark:prose-invert prose-headings:font-heading prose-a:text-primary !p-8 md:!p-12">
            <h2>1. General Overview</h2>
            <p>At LakshyaCo, we strive to deliver the highest quality educational content. Due to the digital nature of our products, our refund policies are structured to ensure fairness while protecting our intellectual property.</p>

            <h2>2. Registration Fees</h2>
            <p>Fees paid for scholarship registrations (e.g., ₹11 registration) are <strong>strictly non-refundable</strong>. These fees cover administrative costs and server allocations for your unique test attempt.</p>

            <h2>3. Course Purchases</h2>
            <p>For standalone premium courses, we offer a <strong>3-day money-back guarantee</strong> if you are unsatisfied with the content, provided you have consumed less than 10% of the course videos and materials.</p>

            <h2>4. Subscription Refunds</h2>
            <p>Monthly and annual subscription plans are billed in advance. You can cancel your subscription at any time to prevent future billing. However, we do not provide partial refunds for unused time in the current billing cycle.</p>

            <h2>5. Non-refundable Items</h2>
            <p>The following are explicitly non-refundable:</p>
            <ul>
              <li>Downloaded PDF notes and library materials.</li>
              <li>Attempted Mock Tests.</li>
              <li>Live class enrollments after the first session has concluded.</li>
            </ul>

            <h2>6. Refund Timeline</h2>
            <p>Approved refunds are processed within 5-7 business days and will be credited back to the original payment method used during purchase.</p>

            <h2>7. Requesting a Refund</h2>
            <p>To request a refund under the eligible criteria, please email our support team at <strong>dhirajsingh13758@gmail.com</strong> with your registered email ID and the invoice number.</p>
          </GlassCard>
        </motion.div>
      </main>

      <LakshyaCoFooter />
    </div>
  );
}
