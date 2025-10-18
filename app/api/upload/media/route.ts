import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminStorage } from '@/lib/firebase-admin';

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
    const userId = decodedToken.uid;

    const formData = await req.formData();
    const file = formData.get('file') as File;
    const chatId = formData.get('chatId') as string;
    const messageId = formData.get('messageId') as string;
    const uploadType = formData.get('type') as string || 'chat-media';

    if (!file) {
      return NextResponse.json(
        { error: 'File is required' },
        { status: 400 }
      );
    }

    // Validate file size (max 50MB)
    const maxSize = 50 * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'File size exceeds 50MB limit' },
        { status: 400 }
      );
    }

    // Determine upload path based on type
    let filePath: string;
    const fileExtension = file.name.split('.').pop();
    const timestamp = Date.now();

    switch (uploadType) {
      case 'profile-photo':
        filePath = `profile-photos/${userId}/profile-${timestamp}.${fileExtension}`;
        break;
      case 'group-photo':
        const groupId = formData.get('groupId') as string;
        filePath = `group-photos/${groupId}/group-${timestamp}.${fileExtension}`;
        break;
      case 'chat-media':
      default:
        if (!chatId || !messageId) {
          return NextResponse.json(
            { error: 'chatId and messageId are required for chat media' },
            { status: 400 }
          );
        }
        filePath = `chat-media/${chatId}/${messageId}.${fileExtension}`;
        break;
    }

    // Convert File to Buffer
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Upload to Firebase Storage
    const bucket = adminStorage.bucket();
    const fileRef = bucket.file(filePath);

    await fileRef.save(buffer, {
      metadata: {
        contentType: file.type,
        metadata: {
          uploadedBy: userId,
          originalName: file.name,
        },
      },
    });

    // Make file publicly accessible
    await fileRef.makePublic();

    // Get public URL
    const publicUrl = `https://storage.googleapis.com/${bucket.name}/${filePath}`;

    return NextResponse.json({
      success: true,
      url: publicUrl,
      path: filePath,
      type: file.type,
      size: file.size,
    });

  } catch (error: any) {
    console.error('Media upload error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to upload media' },
      { status: 500 }
    );
  }
}
