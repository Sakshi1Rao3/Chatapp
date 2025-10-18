import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb, adminMessaging } from '@/lib/firebase-admin';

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

    const { recipientIds, title, body, data = {} } = await req.json();

    if (!recipientIds || !Array.isArray(recipientIds) || recipientIds.length === 0) {
      return NextResponse.json(
        { error: 'Recipient IDs array is required' },
        { status: 400 }
      );
    }

    if (!title || !body) {
      return NextResponse.json(
        { error: 'Title and body are required' },
        { status: 400 }
      );
    }

    // Get FCM tokens for all recipients
    const tokens: string[] = [];
    
    for (const recipientId of recipientIds) {
      if (recipientId === senderId) continue; // Don't notify sender
      
      const userDoc = await adminDb.collection('users').doc(recipientId).get();
      const userData = userDoc.data();
      
      if (userData?.token) {
        tokens.push(userData.token);
      }
    }

    if (tokens.length === 0) {
      return NextResponse.json({
        success: true,
        message: 'No valid tokens found for recipients',
        sentCount: 0,
      });
    }

    // Send notifications
    const message = {
      notification: {
        title,
        body,
      },
      data: {
        ...data,
        senderId,
      },
      tokens,
    };

    const response = await adminMessaging.sendEachForMulticast(message);

    // Log failed tokens to clean them up
    if (response.failureCount > 0) {
      response.responses.forEach((resp, idx) => {
        if (!resp.success) {
          console.error(`Failed to send notification to token ${tokens[idx]}:`, resp.error);
        }
      });
    }

    return NextResponse.json({
      success: true,
      sentCount: response.successCount,
      failureCount: response.failureCount,
    });

  } catch (error: any) {
    console.error('Send notification error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to send notification' },
      { status: 500 }
    );
  }
}
