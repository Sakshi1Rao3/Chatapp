import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { FieldValue } from 'firebase-admin/firestore';

// GET /api/groups/:groupId - Get group details
export async function GET(
  req: NextRequest,
  { params }: { params: { groupId: string } }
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

    const { groupId } = params;

    // Get group
    const groupDoc = await adminDb.collection('groups').doc(groupId).get();

    if (!groupDoc.exists) {
      return NextResponse.json(
        { error: 'Group not found' },
        { status: 404 }
      );
    }

    const groupData = groupDoc.data();

    // Verify user is a member
    if (!groupData?.members.includes(currentUserId)) {
      return NextResponse.json(
        { error: 'Forbidden: Not a member of this group' },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      group: {
        groupId,
        ...groupData,
      },
    });

  } catch (error: any) {
    console.error('Get group error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to fetch group' },
      { status: 500 }
    );
  }
}

// PATCH /api/groups/:groupId - Update group details
export async function PATCH(
  req: NextRequest,
  { params }: { params: { groupId: string } }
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

    const { groupId } = params;
    const updates = await req.json();

    // Get group
    const groupDoc = await adminDb.collection('groups').doc(groupId).get();

    if (!groupDoc.exists) {
      return NextResponse.json(
        { error: 'Group not found' },
        { status: 404 }
      );
    }

    const groupData = groupDoc.data();

    // Verify user is an admin
    if (!groupData?.admins.includes(currentUserId)) {
      return NextResponse.json(
        { error: 'Forbidden: Only admins can update group details' },
        { status: 403 }
      );
    }

    // Validate and sanitize updates
    const allowedFields = ['name', 'description'];
    const sanitizedUpdates: any = {};

    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        sanitizedUpdates[field] = updates[field];
      }
    }

    sanitizedUpdates.updatedAt = FieldValue.serverTimestamp();

    // Update group
    await adminDb.collection('groups').doc(groupId).update(sanitizedUpdates);

    return NextResponse.json({
      success: true,
      message: 'Group updated successfully',
    });

  } catch (error: any) {
    console.error('Update group error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to update group' },
      { status: 500 }
    );
  }
}
