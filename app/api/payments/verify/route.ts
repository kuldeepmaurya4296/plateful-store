import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { getAuthSession } from '@/lib/auth/serverAuth';

export async function POST(req: Request) {
  try {
    const user = await getAuthSession();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized: Authentication required.' }, { status: 401 });
    }

    const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = await req.json();

    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return NextResponse.json({ error: 'Missing payment verification credentials.' }, { status: 400 });
    }

    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keySecret) {
      return NextResponse.json({ error: 'Payment gateway secret is not configured.' }, { status: 503 });
    }
    const bodyStr = `${razorpayOrderId}|${razorpayPaymentId}`;
    
    const expectedSignature = crypto
      .createHmac('sha256', keySecret)
      .update(bodyStr)
      .digest('hex');

    const isVerified = expectedSignature === razorpaySignature;

    if (!isVerified) {
      return NextResponse.json({ error: 'Invalid payment signature verification failed.' }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      verified: true,
      paymentId: razorpayPaymentId,
      orderId: razorpayOrderId
    });
  } catch (error: unknown) {
    console.error('Payment verification error:', error);
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') || 'Payment verification failed' }, { status: 500 });
  }
}
