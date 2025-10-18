import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb, adminStorage } from '@/lib/firebase-admin';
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
    const senderId = decodedToken.uid;

    const { chatId, text, mediaURL, type = 'text' } = await req.json();

    if (!chatId || (!text && !mediaURL)) {
      return NextResponse.json(
        { error: 'Chat ID and message content are required' },
        { status: 400 }
      );
    }

    // Verify user is a member of the chat
    const chatDoc = await adminDb.collection('chats').doc(chatId).get();

    if (!chatDoc.exists) {
      return NextResponse.json(
        { error: 'Chat not found' },
        { status: 404 }
      );
    }

    const chatData = chatDoc.data();
    if (!chatData?.members.includes(senderId)) {
      return NextResponse.json(
        { error: 'Forbidden: Not a member of this chat' },
        { status: 403 }
      );
    }

    // Get sender info
    const senderDoc = await adminDb.collection('users').doc(senderId).get();
    const senderName = senderDoc.data()?.name || 'Unknown';

    // Create message
    const messageData = {
      chatId,
      senderId,
      senderName,
      text: text || '',
      mediaURL: mediaURL || null,
      type,
      status: 'sent',
      createdAt: FieldValue.serverTimestamp(),
    };

    const messageRef = await adminDb.collection('messages').add(messageData);

    // Update chat's last message
    await adminDb.collection('chats').doc(chatId).update({
      lastMessage: text || `[${type}]`,
      updatedAt: FieldValue.serverTimestamp(),
    });

    return NextResponse.json({
      success: true,
      messageId: messageRef.id,
      message: {
        messageId: messageRef.id,
        ...messageData,
      },
    }, { status: 201 });

  } catch (error: any) {
    console.error('Send message error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to send message' },
      { status: 500 }
    );
  }
}
