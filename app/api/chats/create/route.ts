import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { FieldValue } from 'firebase-admin/firestore';

export async function POST(req: NextRequest) {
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

    const { recipientId, type = '1-to-1' } = await req.json();

    if (!recipientId) {
      return NextResponse.json(
        { error: 'Recipient ID is required' },
        { status: 400 }
      );
    }

    // Check if chat already exists for 1-to-1
    if (type === '1-to-1') {
      const existingChatsQuery = await adminDb
        .collection('chats')
        .where('members', 'array-contains', currentUserId)
        .where('type', '==', '1-to-1')
        .get();

      for (const doc of existingChatsQuery.docs) {
        const chatData = doc.data();
        if (chatData.members.includes(recipientId)) {
          return NextResponse.json({
            success: true,
            chatId: doc.id,
            existing: true,
          });
        }
      }
    }

    // Create new chat
    const chatData = {
      members: [currentUserId, recipientId],
      type,
      lastMessage: '',
      updatedAt: FieldValue.serverTimestamp(),
      createdAt: FieldValue.serverTimestamp(),
    };

    const chatRef = await adminDb.collection('chats').add(chatData);

    return NextResponse.json({
      success: true,
      chatId: chatRef.id,
      existing: false,
    }, { status: 201 });

  } catch (error: any) {
    console.error('Create chat error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create chat' },
      { status: 500 }
    );
  }
}
