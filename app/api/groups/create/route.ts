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
    const adminId = decodedToken.uid;

    const { name, description, memberIds = [] } = await req.json();

    if (!name) {
      return NextResponse.json(
        { error: 'Group name is required' },
        { status: 400 }
      );
    }

    // Create group
    const groupData = {
      name,
      description: description || '',
      admins: [adminId],
      members: [adminId, ...memberIds.filter((id: string) => id !== adminId)],
      groupLastMessage: '',
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    };

    const groupRef = await adminDb.collection('groups').add(groupData);

    // Also create a chat entry for the group
    await adminDb.collection('chats').add({
      type: 'group',
      groupId: groupRef.id,
      members: groupData.members,
      lastMessage: '',
      updatedAt: FieldValue.serverTimestamp(),
      createdAt: FieldValue.serverTimestamp(),
    });

    return NextResponse.json({
      success: true,
      groupId: groupRef.id,
      group: {
        groupId: groupRef.id,
        ...groupData,
      },
    }, { status: 201 });

  } catch (error: any) {
    console.error('Create group error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create group' },
      { status: 500 }
    );
  }
}
