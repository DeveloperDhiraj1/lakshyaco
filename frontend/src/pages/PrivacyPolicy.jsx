import React from 'react';
import { motion } from 'framer-motion';
import Seo from '../components/Seo';
import SiteHeader from '../components/SiteHeader';
import LakshyaCoFooter from '../components/LakshyaCoFooter';
import GlassCard from '../components/ui/GlassCard';

export default function PrivacyPolicy() {
  const lastUpdated = "October 7, 2026";

  return (
    <div className="relative min-h-screen bg-background text-foreground">
      <Seo title="Privacy Policy - LakshyaCo" description="Read our privacy policy to understand how we collect and protect your data." />
      <div className="pointer-events-none absolute inset-0 bg-mesh-dark opacity-0 dark:opacity-40" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 bg-mesh-light opacity-80 dark:opacity-0" aria-hidden="true" />
      <SiteHeader />
      
      <main className="relative z-10 mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-12 text-center">
          <h1 className="font-heading text-4xl font-bold md:text-5xl">Privacy Policy</h1>
          <p className="mt-4 text-muted-foreground">Last updated: {lastUpdated}</p>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <GlassCard className="prose prose-slate max-w-none dark:prose-invert prose-headings:font-heading prose-a:text-primary !p-8 md:!p-12">
            <h2>1. Information Collection</h2>
            <p>At LakshyaCo, we collect data to provide better services to our users. This includes:</p>
            <ul>
              <li><strong>Account Information:</strong> Name, email address, profile picture, and contact details provided during registration.</li>
              <li><strong>Usage Data:</strong> Information about how you use our mock tests, courses, and library resources to power our AI insights.</li>
              <li><strong>Device Data:</strong> IP address, browser type, and operating system for security and analytics.</li>
            </ul>

            <h2>2. Cookies and Tracking</h2>
            <p>We use essential browser storage and similar technologies to maintain your session, remember your language preference, support the app-install experience, measure application performance, and understand how visitors use the platform. Authentication data such as your access token and basic account details may be stored in your browser's local storage. The install prompt dismissal is stored only in session storage.</p>
            <p>Our Progressive Web App may use a service worker to cache the application shell and previously visited non-API resources for faster loading and limited offline support. It does not cache API responses or payment information. You can clear cookies, site storage, and cached files through your browser or device settings.</p>

            <h2>3. Advertising</h2>
            <p>We may use Google AdSense and other advertising partners to display advertisements on public pages. Google and its partners may use cookies, web beacons, or similar technologies to serve, personalize, measure, and limit the frequency of ads. Where required by applicable law, we request consent before using cookies for personalized advertising.</p>
            <p>You can manage personalized advertising through <a href="https://www.google.com/settings/ads" target="_blank" rel="noreferrer">Google Ads Settings</a>. You can also learn more about how Google uses information from sites and apps that use its services at <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noreferrer">Google's partner-site policy</a>.</p>

            <h2>4. Payment Information</h2>
            <p>All payments are processed securely through our third-party payment gateways (e.g., Razorpay/Stripe). We do not store full credit card numbers or raw banking details on our servers.</p>

            <h2>5. Analytics</h2>
            <p>We utilize analytics services to understand user behavior and improve the platform. This data is aggregated and anonymized wherever possible.</p>

            <h2>6. Data Security</h2>
            <p>We implement industry-standard security measures, including SSL encryption and secure database practices, to protect your personal information against unauthorized access, alteration, or destruction.</p>

            <h2>7. Third-party Services</h2>
            <p>We may share necessary information with trusted third-party providers, such as authentication, email delivery, hosting, analytics, advertising, and payment processors, solely for operating and improving the platform. Promotional banners may link to third-party websites; their privacy practices are governed by their own policies. We do not sell your personal data.</p>

            <h2>8. User Rights</h2>
            <p>You have the right to access, update, or request deletion of your personal data, subject to legal and operational requirements. You can manage most of this directly from your Profile settings or by contacting our support team. You can also uninstall the PWA and clear its local data at any time from your device or browser settings.</p>

            <h2>9. Contact Information</h2>
            <p>If you have any questions or concerns about this Privacy Policy, please contact us at:</p>
            <p><strong>Email:</strong> dhirajsingh13758@gmail.com</p>
          </GlassCard>
        </motion.div>
      </main>

      <LakshyaCoFooter />
    </div>
  );
}
