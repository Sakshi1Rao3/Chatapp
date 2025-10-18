import { NextRequest, NextResponse } from 'next/server';
import { adminAuth, adminDb } from '@/lib/firebase-admin';
import { FieldValue } from 'firebase-admin/firestore';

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
    const { memberId } = await req.json();

    if (!memberId) {
      return NextResponse.json(
        { error: 'Member ID is required' },
        { status: 400 }
      );
    }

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
        { error: 'Forbidden: Only admins can remove members' },
        { status: 403 }
      );
    }

    // Cannot remove admins
    if (groupData?.admins.includes(memberId)) {
      return NextResponse.json(
        { error: 'Cannot remove group admins' },
        { status: 400 }
      );
    }

    // Remove member from group
    await adminDb.collection('groups').doc(groupId).update({
      members: FieldValue.arrayRemove(memberId),
      updatedAt: FieldValue.serverTimestamp(),
    });

    // Update corresponding chat
    const chatsQuery = await adminDb
      .collection('chats')
      .where('groupId', '==', groupId)
      .get();

    if (!chatsQuery.empty) {
      const chatDoc = chatsQuery.docs[0];
      await adminDb.collection('chats').doc(chatDoc.id).update({
        members: FieldValue.arrayRemove(memberId),
        updatedAt: FieldValue.serverTimestamp(),
      });
    }

    return NextResponse.json({
      success: true,
      message: 'Member removed successfully',
    });

  } catch (error: any) {
    console.error('Remove member error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to remove member' },
      { status: 500 }
    );
  }
}
