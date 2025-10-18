import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';

// GET /api/users/:uid - Get user profile
export async function GET(
  req: NextRequest,
  { params }: { params: { uid: string } }
) {
  try {
    const { uid } = params;

    // Get user profile from Firestore
    const userDoc = await adminDb.collection('users').doc(uid).get();

    if (!userDoc.exists) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        uid,
        ...userDoc.data(),
      },
    });

  } catch (error: any) {
    console.error('Get user error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch user' },
      { status: 500 }
    );
  }
}

// PATCH /api/users/:uid - Update user profile
export async function PATCH(
  req: NextRequest,
  { params }: { params: { uid: string } }
) {
  try {
    const { uid } = params;
    const authHeader = req.headers.get('authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const idToken = authHeader.split('Bearer ')[1];
    const decodedToken = await adminAuth.verifyIdToken(idToken);

    // Verify user is updating their own profile
    if (decodedToken.uid !== uid) {
      return NextResponse.json(
        { error: 'Forbidden: Cannot update another user\'s profile' },
        { status: 403 }
      );
    }

    const updates = await req.json();

    // Validate and sanitize updates
    const allowedFields = ['name', 'bio', 'photoURL', 'phone'];
    const sanitizedUpdates: any = {};

    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        sanitizedUpdates[field] = updates[field];
      }
    }

    sanitizedUpdates.updatedAt = adminDb.FieldValue.serverTimestamp();

    // Update Firestore
    await adminDb.collection('users').doc(uid).update(sanitizedUpdates);

    // Update Firebase Auth if display name changed
    if (sanitizedUpdates.name) {
      await adminAuth.updateUser(uid, {
        displayName: sanitizedUpdates.name,
      });
    }

    if (sanitizedUpdates.photoURL) {
      await adminAuth.updateUser(uid, {
        photoURL: sanitizedUpdates.photoURL,
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Profile updated successfully',
    });

  } catch (error: any) {
    console.error('Update user error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update user' },
      { status: 500 }
    );
  }
}
