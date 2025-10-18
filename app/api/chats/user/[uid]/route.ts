import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';

export async function GET(
  req: NextRequest,
  { params }: { params: { uid: string } }
) {
  try {
    const authHeader = req.headers.get('authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const idToken = authHeader.split('Bearer ')[1];
    const decodedToken = await adminAuth.verifyIdToken(idToken);
    const currentUserId = decodedToken.uid;

    const { uid } = params;

    // Verify user is requesting their own chats
    if (currentUserId !== uid) {
      return NextResponse.json(
        { error: 'Forbidden: Cannot access another user\'s chats' },
        { status: 403 }
      );
    }

    // Get all chats for the user
    const chatsQuery = await adminDb
      .collection('chats')
      .where('members', 'array-contains', uid)
      .orderBy('updatedAt', 'desc')
      .get();

    const chats = chatsQuery.docs.map(doc => ({
      chatId: doc.id,
      ...doc.data(),
    }));

    return NextResponse.json({
      success: true,
      chats,
    });

  } catch (error: any) {
    console.error('Get user chats error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch chats' },
      { status: 500 }
    );
  }
}
