import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Star, Quote, ArrowRight, Loader2, BadgeCheck } from 'lucide-react';
import { SectionHeader } from '../ui/section-header';
import { Card, CardContent } from '../ui/card';
import { Button } from '../ui/button';
import api from '../../services/api';
import WriteReviewModal from './WriteReviewModal';
import { useSelector } from 'react-redux';
import { addToast } from '../../store/slices/uiSlice';
import { useDispatch } from 'react-redux';

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  show: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { duration: 0.6, delay: i * 0.07, ease: [0.22, 1, 0.36, 1] }
  })
};

export default function TestimonialSection() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { token } = useSelector((s) => s.auth);
  const dispatch = useDispatch();
  const averageRating = reviews.length
    ? (reviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / reviews.length).toFixed(1)
    : null;

  useEffect(() => {
    const fetchReviews = async () => {
      try {
        const res = await api.get('/reviews');
        if (res.data.success) {
          setReviews(res.data.data);
        }
      } catch (error) {
        console.error('Error fetching reviews:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchReviews();
  }, []);

  return (
    <section className="mb-20">
      <SectionHeader
        eyebrow="Loved by aspirants"
        title={<>Real students, <span className="text-gradient">real results</span></>}
        align="center"
      />
      {!loading && reviews.length > 0 && (
        <div className="mx-auto mt-5 flex w-fit items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-4 py-2 text-xs font-semibold text-orange-900">
          <Star className="h-3.5 w-3.5 fill-orange-400 text-orange-400" />
          <span>{averageRating}/5 average rating</span>
          <span className="h-1 w-1 rounded-full bg-orange-400" />
          <span>{reviews.length} verified {reviews.length === 1 ? 'review' : 'reviews'}</span>
        </div>
      )}
      
      {loading ? (
        <div className="mt-12 flex justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      ) : reviews.length === 0 ? (
        <div className="mt-12 text-center text-muted-foreground">
          <p>No reviews yet. Be the first to share your experience!</p>
        </div>
      ) : (
        <div className="mt-12 grid grid-cols-1 items-start gap-5 sm:gap-6 md:grid-cols-2 xl:grid-cols-3">
          {reviews.map((t, i) => (
            <motion.div
              key={t._id}
              initial="hidden" whileInView="show" viewport={{ once: true, margin: '-40px' }}
              custom={i} variants={fadeUp}
            >
              <Card className="h-full border-slate-200/80 bg-white shadow-sm transition-shadow hover:shadow-lg">
                <CardContent className="flex h-full flex-col p-5 sm:p-6">
                  <Quote className="h-7 w-7 text-primary/40" />
                  {t.title && <h4 className="mt-4 font-semibold">{t.title}</h4>}
                  <p className="mt-2 break-words text-sm leading-7 text-muted-foreground">&ldquo;{t.message}&rdquo;</p>
                  <div className="mt-4 flex items-center gap-1">
                    {[...Array(t.rating)].map((_, idx) => (
                      <Star key={idx} className="h-4 w-4 fill-orange-400 text-orange-400" />
                    ))}
                  </div>
                  <div className="mt-auto flex items-center gap-3 border-t border-border pt-5">
                    {t.photo ? (
                       <img src={t.photo} alt={t.name} className="h-10 w-10 rounded-full object-cover" loading="lazy" decoding="async" />
                    ) : (
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-primary font-semibold text-slate-900 dark:text-white">
                        {t.name.charAt(0)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{t.name}</p>
                      <p className="flex items-center gap-1 text-xs text-muted-foreground"><BadgeCheck className="h-3.5 w-3.5 text-emerald-600" />Verified learner</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      <div className="mt-10 text-center">
        <Button onClick={() => { if (!token) { dispatch(addToast({ message: 'Please login or register to write a review.', type: 'info' })); return; } setIsModalOpen(true); }} variant="outline">
          Write a Review <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
      </div>

      <WriteReviewModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </section>
  );
}
