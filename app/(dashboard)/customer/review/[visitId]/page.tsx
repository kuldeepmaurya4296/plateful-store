'use client';

import React, { useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useApp } from '@/lib/AppContext';
import { useAuth } from '@/features/auth/context/AuthContext';
import { ReviewForm } from '@/features/review/components/ReviewForm';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ArrowLeft, CheckCircle2, Utensils } from 'lucide-react';

export default function CustomerReviewVisitPage() {
  const params = useParams();
  const router = useRouter();
  const visitId = params?.visitId as string;

  const { user } = useAuth();
  const { visits, restaurants } = useApp();

  const visit = useMemo(() => visits.find(v => v.id === visitId), [visits, visitId]);
  const restaurant = useMemo(
    () => (visit ? restaurants.find(r => r.id === visit.restaurantId) : undefined),
    [restaurants, visit]
  );

  if (!visit) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 space-y-4 text-center">
        <Card className="p-8 space-y-3">
          <Utensils className="w-8 h-8 text-primary mx-auto opacity-60" />
          <h2 className="text-lg font-serif font-bold text-ink">Visit Record Not Found</h2>
          <p className="text-xs text-ink-soft">
            This dining visit could not be located or you do not have access to review it.
          </p>
          <Link href="/customer/account">
            <Button variant="primary" size="sm" className="mt-2">
              Back to Account
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  if (user && visit.userId !== user.id && user.role === 'customer') {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 text-center">
        <Card className="p-8 space-y-3">
          <h2 className="text-lg font-serif font-bold text-ink">Unauthorized</h2>
          <p className="text-xs text-ink-soft">You can only submit verified dining reviews for your own visits.</p>
          <Link href="/customer/account">
            <Button variant="outline" size="sm">Return to Profile</Button>
          </Link>
        </Card>
      </div>
    );
  }

  if (visit.isReviewed) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 text-center">
        <Card className="p-8 space-y-3">
          <CheckCircle2 className="w-9 h-9 text-emerald-600 mx-auto" />
          <h2 className="text-lg font-serif font-bold text-ink">Already Reviewed</h2>
          <p className="text-xs text-ink-soft">
            Thank you! Your verified review for {restaurant?.name || 'this restaurant'} has already been submitted.
          </p>
          <Link href="/customer/account">
            <Button variant="primary" size="sm">View My Reviews</Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-6 space-y-4 pb-20">
      <div className="flex items-center gap-3 pb-3 border-b border-line">
        <Link href="/customer/account">
          <Button variant="ghost" size="sm" className="!p-1.5 rounded-full border border-line bg-bg">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-base font-serif font-bold text-ink">
            Verified Visit Review · {restaurant?.name || 'Restaurant'}
          </h1>
          <p className="text-[11px] text-ink-soft">Bill ID: {visit.billId}</p>
        </div>
      </div>

      <Card className="p-5">
        <ReviewForm
          visit={{
            id: visit.id,
            restaurantId: visit.restaurantId,
            tableId: visit.tableId,
            reviewWindowClosesAt: visit.reviewWindowClosesAt,
            billId: visit.billId
          }}
          onSuccess={() => router.push('/customer/account')}
        />
      </Card>
    </div>
  );
}
