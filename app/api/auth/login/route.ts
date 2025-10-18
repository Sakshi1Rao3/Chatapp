import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { FieldValue } from 'firebase-admin/firestore';

export async function POST(req: NextRequest) {
  try {
    const { idToken, fcmToken } = await req.json();

    if (!idToken) {
      return NextResponse.json(
        { error: 'ID token is required' },
        { status: 400 }
      );
    }

    // Verify the ID token
    const decodedToken = await adminAuth.verifyIdToken(idToken);
    const uid = decodedToken.uid;

    // Update user status to online and save FCM token
    const updates: any = {
      status: 'online',
      lastSeen: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    };

    if (fcmToken) {
      updates.token = fcmToken;
    }

    await adminDb.collection('users').doc(uid).update(updates);

    // Get user profile
    const userDoc = await adminDb.collection('users').doc(uid).get();
    const userData = userDoc.data();

    return NextResponse.json({
      success: true,
      user: {
        uid,
        ...userData,
      },
    });

  } catch (error: any) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: error.message || 'Authentication failed' },
      { status: 401 }
    );
  }
}
