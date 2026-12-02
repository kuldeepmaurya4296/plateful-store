import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { dbConnect } from '@/lib/db/connection';
import { User } from '@/lib/db/models/User';
import { OtpCode } from '@/lib/db/models/OtpCode';
import { rateLimit, getClientIp } from '@/lib/rateLimit';

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const limitResult = rateLimit(`pwd_reset_${ip}`, 10, 60000); // 10 attempts per minute
    if (!limitResult.success) {
      return NextResponse.json(
        { error: 'Too many reset attempts. Please try again after 1 minute.' },
        { status: 429 }
      );
    }

    const body = await req.json();
    const { action, emailOrUsername, otp, newPassword } = body;

    if (!emailOrUsername) {
      return NextResponse.json({ error: 'Account username or email is required.' }, { status: 400 });
    }

    await dbConnect();
    const cleanQuery = emailOrUsername.trim().toLowerCase();

    // Verify user exists
    const user = await User.findOne({
      $or: [{ username: cleanQuery }, { email: cleanQuery }]
    });

    if (!user) {
      return NextResponse.json({ error: 'No account found matching this email or username.' }, { status: 404 });
    }

    // 1. Request OTP Code
    if (action === 'request') {
      const generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();
      const codeHash = await bcrypt.hash(generatedOtp, 10);
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes expiry

      // Remove any previous active OTPs for this identifier
      await OtpCode.deleteMany({ identifier: cleanQuery, type: 'password_reset' });

      await OtpCode.create({
        identifier: cleanQuery,
        codeHash,
        type: 'password_reset',
        expiresAt,
        verified: false
      });

      return NextResponse.json({
        success: true,
        message: `Verification code sent to ${user.email || user.username}.`,
        // Return simulated test OTP code in development mode or non-production
        ...(process.env.NODE_ENV !== 'production' && { testOtp: generatedOtp })
      });
    }

    // 2. Verify OTP Code
    if (action === 'verify') {
      if (!otp) {
        return NextResponse.json({ error: 'Verification code (OTP) is required.' }, { status: 400 });
      }

      const activeOtpRecord = await OtpCode.findOne({
        identifier: cleanQuery,
        type: 'password_reset',
        expiresAt: { $gt: new Date() }
      });

      if (!activeOtpRecord) {
        return NextResponse.json({ error: 'Verification code has expired or was not requested.' }, { status: 400 });
      }

      const isValid = await bcrypt.compare(otp.trim(), activeOtpRecord.codeHash);
      if (!isValid) {
        return NextResponse.json({ error: 'Invalid verification code.' }, { status: 400 });
      }

      activeOtpRecord.verified = true;
      await activeOtpRecord.save();

      return NextResponse.json({
        success: true,
        message: 'Verification code successfully confirmed.'
      });
    }

    // 3. Reset Password (Requires OTP and new password)
    if (!newPassword || newPassword.length < 6) {
      return NextResponse.json({ error: 'New password must be at least 6 characters long.' }, { status: 400 });
    }

    if (!otp) {
      return NextResponse.json({ error: 'Verification code is required to complete password reset.' }, { status: 400 });
    }

    const activeOtpRecord = await OtpCode.findOne({
      identifier: cleanQuery,
      type: 'password_reset',
      expiresAt: { $gt: new Date() }
    });

    if (!activeOtpRecord) {
      return NextResponse.json({ error: 'Verification code has expired. Please request a new code.' }, { status: 400 });
    }

    const isValid = activeOtpRecord.verified || (await bcrypt.compare(otp.trim(), activeOtpRecord.codeHash));
    if (!isValid) {
      return NextResponse.json({ error: 'Invalid verification code.' }, { status: 400 });
    }

    // Update password hash
    const passwordHash = await bcrypt.hash(newPassword, 10);
    user.passwordHash = passwordHash;
    await user.save();

    // Invalidate OTP
    await OtpCode.deleteMany({ identifier: cleanQuery, type: 'password_reset' });

    return NextResponse.json({
      success: true,
      message: `Password successfully updated for account ${user.username}.`
    });
  } catch (error: unknown) {
    console.error('Reset password API error:', error);
    return NextResponse.json({ error: (error instanceof Error ? error.message : 'Server error') || 'Failed to reset password.' }, { status: 500 });
  }
}
