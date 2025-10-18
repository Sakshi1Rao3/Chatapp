import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';

export async function DELETE(
  req: NextRequest,
  { params }: { params: { messageId: string } }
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

    const { messageId } = params;

    // Get message
    const messageDoc = await adminDb.collection('messages').doc(messageId).get();

    if (!messageDoc.exists) {
      return NextResponse.json(
        { error: 'Message not found' },
        { status: 404 }
      );
    }

    const messageData = messageDoc.data();

    // Verify user is the sender
    if (messageData?.senderId !== currentUserId) {
      return NextResponse.json(
        { error: 'Forbidden: Can only delete your own messages' },
        { status: 403 }
      );
    }

    // Delete message
    await adminDb.collection('messages').doc(messageId).delete();

    return NextResponse.json({
      success: true,
      message: 'Message deleted successfully',
    });

  } catch (error: any) {
    console.error('Delete message error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to delete message' },
      { status: 500 }
    );
  }
}
