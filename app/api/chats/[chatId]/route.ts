import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';

export async function GET(
  req: NextRequest,
  { params }: { params: { chatId: string } }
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

    const { chatId } = params;

    // Get chat details
    const chatDoc = await adminDb.collection('chats').doc(chatId).get();

    if (!chatDoc.exists) {
      return NextResponse.json(
        { error: 'Chat not found' },
        { status: 404 }
      );
    }

    const chatData = chatDoc.data();

    // Verify user is a member of the chat
    if (!chatData?.members.includes(currentUserId)) {
      return NextResponse.json(
        { error: 'Forbidden: Not a member of this chat' },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      chat: {
        chatId,
        ...chatData,
      },
    });

  } catch (error: any) {
    console.error('Get chat error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch chat' },
      { status: 500 }
    );
  }
}
