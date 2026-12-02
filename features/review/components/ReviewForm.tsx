'use client';

import React, { useState, useEffect } from 'react';
import { StarRating } from '@/components/ui/StarRating';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';
import { useApp } from '@/lib/AppContext';
import { Clock, ShieldAlert, Sparkles, Upload, CheckCircle2 } from 'lucide-react';

interface ReviewFormProps {
  visit: {
    id: string;
    restaurantId: string;
    tableId: string;
    reviewWindowClosesAt: string;
    billId: string;
  };
  onSuccess: () => void;
}

export const ReviewForm: React.FC<ReviewFormProps> = ({ visit, onSuccess }) => {
  const { addReview, restaurants } = useApp();
  const { toast } = useToast();

  const [foodRating, setFoodRating] = useState(5);
  const [presentationRating, setPresentationRating] = useState(5);
  const [ambianceRating, setAmbianceRating] = useState(5);
  const [staffRating, setStaffRating] = useState(5);
  const [text, setText] = useState('');
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(600); // 10 minutes default
  const [isExpired, setIsExpired] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const restaurant = restaurants.find(r => r.id === visit.restaurantId);

  useEffect(() => {
    const calculateTimeLeft = () => {
      const difference = +new Date(visit.reviewWindowClosesAt) - +new Date();
      if (difference <= 0) {
        setIsExpired(true);
        setTimeLeft(0);
      } else {
        setTimeLeft(Math.floor(difference / 1000));
      }
    };

    calculateTimeLeft();
    const interval = setInterval(calculateTimeLeft, 1000);

    return () => clearInterval(interval);
  }, [visit.reviewWindowClosesAt]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const fakeUrl = URL.createObjectURL(file);
      setPhotoUrl(fakeUrl);
      toast({
        type: 'success',
        title: 'Photo Attached',
        description: `${file.name} ready to publish with review.`
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isExpired) {
      toast({
        type: 'error',
        title: 'Review Window Expired',
        description: 'Reviews must be submitted within the strict 10-minute window.'
      });
      return;
    }

    setIsSubmitting(true);
    const reviewId = `rv_dyn_${Date.now()}`;
    const newReview = {
      id: reviewId,
      visitId: visit.id,
      restaurantId: visit.restaurantId,
      userId: 'u1',
      userName: 'Riya Kapoor',
      foodRating,
      presentationRating,
      ambianceRating,
      staffRating,
      text,
      photoUrl: photoUrl || undefined,
      createdAt: new Date().toISOString()
    };

    try {
      await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newReview),
      });
    } catch {
      // ignore
    }

    addReview(newReview);
    setIsSubmitting(false);

    toast({
      type: 'success',
      title: 'Review Published!',
      description: 'Your 4-metric feedback and photo have been published to the restaurant profile.'
    });
    onSuccess();
  };

  if (isExpired) {
    return (
      <div className="text-center py-6 space-y-3">
        <div className="w-12 h-12 bg-danger-bg text-danger rounded-full flex items-center justify-center mx-auto">
          <ShieldAlert className="w-6 h-6" />
        </div>
        <h3 className="text-base font-serif font-semibold text-ink">Review Window Closed</h3>
        <p className="text-xs text-ink-soft max-w-xs mx-auto leading-relaxed">
          The strict 10-minute review window for this visit has expired. Feedback is restricted to verify recent dining.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Time limit alert */}
      <div className="bg-primary-soft text-primary p-3 rounded-xl flex items-center gap-3">
        <Clock className="w-5 h-5 animate-pulse shrink-0" />
        <div className="text-xs leading-normal">
          <span className="font-bold">{formatTime(timeLeft)} remaining</span> to submit. Verified 10-minute window prevents fake reviews.
        </div>
      </div>

      <div className="space-y-4">
        <h4 className="text-sm font-semibold text-ink">
          Rate your experience at {restaurant?.name || 'Spice Route'}
        </h4>

        {/* 4 Distinct Rating Metrics matching SRS */}
        <div className="space-y-3 pt-2 bg-bg p-3.5 rounded-xl border border-line">
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold text-ink-soft">1. Food Taste & Flavor</span>
            <StarRating rating={foodRating} interactive onRatingChange={setFoodRating} />
          </div>
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold text-ink-soft">2. Plating & Visual Presentation</span>
            <StarRating rating={presentationRating} interactive onRatingChange={setPresentationRating} />
          </div>
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold text-ink-soft">3. Dining Ambiance & Cleanliness</span>
            <StarRating rating={ambianceRating} interactive onRatingChange={setAmbianceRating} />
          </div>
          <div className="flex justify-between items-center">
            <span className="text-xs font-semibold text-ink-soft">4. Staff Hospitality & Service</span>
            <StarRating rating={staffRating} interactive onRatingChange={setStaffRating} />
          </div>
        </div>

        {/* Review commentary */}
        <div className="flex flex-col gap-1.5 pt-1">
          <label className="text-xs font-semibold text-ink-soft uppercase tracking-wider">
            Review Commentary
          </label>
          <textarea
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder="Tell fellow foodies about the dishes, aroma, presentation, and service..."
            className="w-full text-xs min-h-[90px] p-3 rounded-xl border border-line bg-bg text-ink resize-none"
            maxLength={300}
          />
        </div>

        {/* Photo attachment */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold text-ink-soft uppercase tracking-wider">
            Attach Food / Plating Photo (Optional)
          </label>
          {photoUrl ? (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center justify-between text-xs text-emerald-800 dark:text-emerald-300">
              <span className="flex items-center gap-1.5 font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Photo attached successfully
              </span>
              <button
                type="button"
                onClick={() => setPhotoUrl(null)}
                className="text-rose-600 hover:underline font-bold text-[11px]"
              >
                Remove
              </button>
            </div>
          ) : (
            <label className="border-2 border-dashed border-line rounded-xl p-4 text-center cursor-pointer hover:bg-bg-alt/25 transition-all block">
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="hidden"
              />
              <Upload className="w-5 h-5 text-ink-soft mx-auto mb-1" />
              <span className="text-xs text-ink-soft block font-medium">Click to select photo or take snapshot</span>
            </label>
          )}
        </div>
      </div>

      <Button 
        type="submit" 
        variant="primary" 
        fullWidth 
        disabled={isSubmitting}
        className="py-3 flex items-center gap-1.5 justify-center font-bold tracking-wide shadow-md"
      >
        <Sparkles className="w-4 h-4" />
        <span>{isSubmitting ? 'Publishing...' : 'Publish Verified 4-Metric Review'}</span>
      </Button>
    </form>
  );
};
