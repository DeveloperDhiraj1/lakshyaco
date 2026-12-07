import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, ChevronRight, Loader2, Sparkles } from 'lucide-react';
import SiteHeader from '../components/SiteHeader';
import LakshyaCoFooter from '../components/LakshyaCoFooter';
import Seo from '../components/Seo';
import GlassCard from '../components/ui/GlassCard';
import api from '../services/api';

const formatDate = (value) => {
  if (!value) return 'Date to be announced';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Date to be announced'
    : date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

export default function Scholarships() {
  const [scholarships, setScholarships] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/scholarships/active-list')
      .then((res) => {
        if (!res.data.success || !Array.isArray(res.data.data)) {
          throw new Error(res.data.message || 'Invalid scholarship list response');
        }
        setScholarships(res.data.data);
      })
      .catch((error) => {
        console.error('Failed to load scholarships', error);
        setScholarships([]);
        setError(error.response?.data?.message || 'Unable to load scholarships right now.');
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <Seo
        title="Scholarship Programs"
        description="Explore all current and upcoming LakshyaCo scholarship programs."
      />
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
        <div className="mx-auto max-w-2xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/60 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-orange-600">
            <Sparkles className="h-4 w-4" /> Scholarship programs
          </div>
          <h1 className="mt-5 font-display text-4xl font-bold sm:text-5xl">Find your next opportunity</h1>
          <p className="mt-4 text-muted-foreground">
            Browse all scholarships and open any program to view its details and registration options.
          </p>
        </div>

        {loading ? (
          <div className="flex min-h-[35vh] items-center justify-center">
            <Loader2 className="h-9 w-9 animate-spin text-orange-500" />
          </div>
        ) : error ? (
          <div className="mx-auto mt-12 max-w-xl rounded-2xl border border-rose-500/20 bg-rose-500/5 p-10 text-center">
            <h2 className="font-display text-2xl font-bold">Scholarships could not be loaded</h2>
            <p className="mt-2 text-sm text-muted-foreground">{error}</p>
          </div>
        ) : scholarships.length === 0 ? (
          <div className="mx-auto mt-12 max-w-xl rounded-2xl border border-border bg-card p-10 text-center">
            <h2 className="font-display text-2xl font-bold">No scholarships available</h2>
            <p className="mt-2 text-sm text-muted-foreground">Please check back soon for new opportunities.</p>
          </div>
        ) : (
          <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {scholarships.map((scholarship, index) => (
              <GlassCard key={scholarship._id} className="overflow-hidden !p-0" hover={false}>
                {(scholarship.bannerImage || scholarship.seoImage) && (
                  <img
                    src={scholarship.bannerImage || scholarship.seoImage}
                    alt={scholarship.title}
                    className="h-44 w-full object-cover"
                    loading={index > 2 ? 'lazy' : 'eager'}
                  />
                )}
                <div className="p-5">
                  <span className="inline-flex rounded-full bg-orange-500/10 px-3 py-1 text-xs font-semibold text-orange-700 dark:text-orange-300">
                    {scholarship.registrationClosed ? 'Registration closed' : 'Registration open'}
                  </span>
                  <h2 className="mt-4 font-display text-xl font-bold">{scholarship.title}</h2>
                  {scholarship.subtitle && (
                    <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{scholarship.subtitle}</p>
                  )}
                  <div className="mt-5 space-y-2 text-sm text-muted-foreground">
                    <p className="flex items-center gap-2"><CalendarDays className="h-4 w-4 text-orange-500" /> Exam: {formatDate(scholarship.examDate)}</p>
                    <p>Registration fee: ₹{Number(scholarship.fee || 0)}</p>
                  </div>
                  <Link
                    to={`/scholarship/${scholarship.slug}`}
                    className="mt-6 inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-orange-600"
                  >
                    View scholarship <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
              </GlassCard>
            ))}
          </div>
        )}
      </main>
      <LakshyaCoFooter />
    </div>
  );
}
