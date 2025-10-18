import { getMessaging, getToken, onMessage } from 'firebase/messaging';
import app from './firebase';

let messaging: any;

// Initialize messaging only in browser environment
if (typeof window !== 'undefined') {
  try {
    messaging = getMessaging(app);
  } catch (error) {
    console.error('Error initializing messaging:', error);
  }
}

/**
 * Request permission and get FCM token
 * @returns FCM token or null
 */
export async function requestNotificationPermission(): Promise<string | null> {
  try {
    if (!messaging) {
      console.warn('Messaging not initialized');
      return null;
    }

    const permission = await Notification.requestPermission();
    
    if (permission === 'granted') {
      const token = await getToken(messaging, {
        vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY,
      });
      
      console.log('FCM Token:', token);
      return token;
    } else {
      console.log('Notification permission denied');
      return null;
    }
  } catch (error) {
    console.error('Error getting FCM token:', error);
    return null;
  }
}

/**
 * Listen for foreground messages
 * @param callback - Callback function to handle messages
 */
export function onForegroundMessage(
  callback: (payload: any) => void
): (() => void) | null {
  try {
    if (!messaging) {
      console.warn('Messaging not initialized');
      return null;
    }

    return onMessage(messaging, (payload) => {
      console.log('Foreground message received:', payload);
      callback(payload);
    });
  } catch (error) {
    console.error('Error setting up foreground message listener:', error);
    return null;
  }
}

/**
 * Show browser notification
 * @param title - Notification title
 * @param options - Notification options
 */
export function showNotification(
  title: string,
  options?: NotificationOptions
): void {
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(title, options);
  }
}

export { messaging };
