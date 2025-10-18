import { doc, updateDoc, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { db, auth } from './firebase';
import { onAuthStateChanged } from 'firebase/auth';

/**
 * Update user online status
 * @param userId - User ID
 * @param status - 'online' or 'offline'
 */
export async function updateUserStatus(userId: string, status: 'online' | 'offline'): Promise<void> {
  try {
    const userRef = doc(db, 'users', userId);
    await updateDoc(userRef, {
      status,
      lastSeen: serverTimestamp(),
    });
  } catch (error) {
    console.error('Update status error:', error);
    throw error;
  }
}

/**
 * Subscribe to user presence changes
 * @param userId - User ID
 * @param callback - Callback function
 * @returns Unsubscribe function
 */
export function subscribeToUserPresence(
  userId: string,
  callback: (status: 'online' | 'offline', lastSeen: Date | null) => void
) {
  try {
    const userRef = doc(db, 'users', userId);
    return onSnapshot(userRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        callback(
          data.status || 'offline',
          data.lastSeen?.toDate() || null
        );
      }
    });
  } catch (error) {
    console.error('Subscribe to presence error:', error);
    return () => {};
  }
}

/**
 * Initialize presence tracking for the current user
 * Sets up automatic status updates on connection/disconnection
 */
export function initializePresenceTracking(): () => void {
  let isOnline = true;

  // Track auth state
  const unsubscribeAuth = onAuthStateChanged(auth, async (user) => {
    if (user) {
      // User is signed in
      await updateUserStatus(user.uid, 'online');

      // Set up visibility change handler
      const handleVisibilityChange = async () => {
        if (document.hidden) {
          isOnline = false;
          await updateUserStatus(user.uid, 'offline');
        } else {
          isOnline = true;
          await updateUserStatus(user.uid, 'online');
        }
      };

      // Set up beforeunload handler
      const handleBeforeUnload = async () => {
        await updateUserStatus(user.uid, 'offline');
      };

      document.addEventListener('visibilitychange', handleVisibilityChange);
      window.addEventListener('beforeunload', handleBeforeUnload);

      // Return cleanup function
      return () => {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
        window.removeEventListener('beforeunload', handleBeforeUnload);
      };
    }
  });

  return unsubscribeAuth;
}

/**
 * Update typing indicator
 * @param chatId - Chat ID
 * @param userId - User ID
 * @param isTyping - Typing status
 */
export async function updateTypingStatus(
  chatId: string,
  userId: string,
  isTyping: boolean
): Promise<void> {
  try {
    const chatRef = doc(db, 'chats', chatId);
    await updateDoc(chatRef, {
      [`typing.${userId}`]: isTyping,
    });
  } catch (error) {
    console.error('Update typing status error:', error);
  }
}

/**
 * Subscribe to typing indicators in a chat
 * @param chatId - Chat ID
 * @param callback - Callback with typing users
 * @returns Unsubscribe function
 */
export function subscribeToTypingIndicators(
  chatId: string,
  callback: (typingUsers: string[]) => void
) {
  try {
    const chatRef = doc(db, 'chats', chatId);
    return onSnapshot(chatRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        const typing = data.typing || {};
        const typingUsers = Object.keys(typing).filter(userId => typing[userId]);
        callback(typingUsers);
      }
    });
  } catch (error) {
    console.error('Subscribe to typing indicators error:', error);
    return () => {};
  }
}
