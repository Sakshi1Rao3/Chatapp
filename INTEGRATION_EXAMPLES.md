# NovaChat Frontend Integration Examples

This document provides code examples for integrating NovaChat backend APIs with your frontend (v0.dev).

## Table of Contents
1. [Authentication Integration](#authentication-integration)
2. [Chat Integration](#chat-integration)
3. [Real-time Message Updates](#real-time-message-updates)
4. [Media Upload Integration](#media-upload-integration)
5. [Push Notifications](#push-notifications)
6. [Presence Tracking](#presence-tracking)

---

## Authentication Integration

### Sign Up Component

```typescript
'use client';

import { useState } from 'react';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth } from '@/lib/firebase';

export function SignUpForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Call backend API
      const response = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, displayName }),
      });

      const data = await response.json();

      if (data.success) {
        // Sign in with custom token
        const { signInWithCustomToken } = await import('firebase/auth');
        await signInWithCustomToken(auth, data.customToken);
        
        // Redirect to chat
        window.location.href = '/chat';
      } else {
        alert(data.error);
      }
    } catch (error) {
      console.error('Signup error:', error);
      alert('Failed to sign up');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSignUp}>
      <input
        type="text"
        placeholder="Display Name"
        value={displayName}
        onChange={(e) => setDisplayName(e.target.value)}
        required
      />
      <input
        type="email"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <input
        type="password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
      />
      <button type="submit" disabled={loading}>
        {loading ? 'Signing up...' : 'Sign Up'}
      </button>
    </form>
  );
}
```

### Login Component

```typescript
'use client';

import { useState, useEffect } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { requestNotificationPermission } from '@/lib/firebase-messaging';

export function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Sign in with Firebase
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const idToken = await userCredential.user.getIdToken();

      // Request notification permission and get FCM token
      const fcmToken = await requestNotificationPermission();

      // Call backend to update status
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken, fcmToken }),
      });

      if (response.ok) {
        window.location.href = '/chat';
      }
    } catch (error) {
      console.error('Login error:', error);
      alert('Failed to log in');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleLogin}>
      <input
        type="email"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <input
        type="password"
        placeholder="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
      />
      <button type="submit" disabled={loading}>
        {loading ? 'Logging in...' : 'Log In'}
      </button>
    </form>
  );
}
```

---

## Chat Integration

### Create Chat

```typescript
'use client';

import { useState } from 'react';
import { auth } from '@/lib/firebase';

export async function createChat(recipientId: string) {
  try {
    const idToken = await auth.currentUser?.getIdToken();
    
    const response = await fetch('/api/chats/create', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ recipientId, type: '1-to-1' }),
    });

    const data = await response.json();
    
    if (data.success) {
      return data.chatId;
    } else {
      throw new Error(data.error);
    }
  } catch (error) {
    console.error('Create chat error:', error);
    throw error;
  }
}
```

### Send Message

```typescript
export async function sendMessage(chatId: string, text: string, mediaURL?: string) {
  try {
    const idToken = await auth.currentUser?.getIdToken();
    
    const response = await fetch('/api/messages/send', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        chatId,
        text,
        mediaURL,
        type: mediaURL ? 'image' : 'text',
      }),
    });

    const data = await response.json();
    
    if (!data.success) {
      throw new Error(data.error);
    }

    return data.message;
  } catch (error) {
    console.error('Send message error:', error);
    throw error;
  }
}
```

### Chat Window Component

```typescript
'use client';

import { useState, useEffect } from 'react';
import { subscribeToMessages } from '@/lib/firebase-chat';

interface Message {
  messageId: string;
  text: string;
  senderId: string;
  senderName: string;
  createdAt: Date;
}

export function ChatWindow({ chatId }: { chatId: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);

  // Subscribe to real-time messages
  useEffect(() => {
    const unsubscribe = subscribeToMessages(chatId, (newMessages) => {
      setMessages(newMessages);
    });

    return () => unsubscribe();
  }, [chatId]);

  const handleSend = async () => {
    if (!newMessage.trim()) return;

    setLoading(true);
    try {
      await sendMessage(chatId, newMessage);
      setNewMessage('');
    } catch (error) {
      alert('Failed to send message');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="chat-window">
      <div className="messages">
        {messages.map((msg) => (
          <div key={msg.messageId} className="message">
            <strong>{msg.senderName}:</strong> {msg.text}
          </div>
        ))}
      </div>

      <div className="input-area">
        <input
          type="text"
          value={newMessage}
          onChange={(e) => setNewMessage(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Type a message..."
        />
        <button onClick={handleSend} disabled={loading}>
          Send
        </button>
      </div>
    </div>
  );
}
```

---

## Real-time Message Updates

### Using Firebase Listeners

```typescript
'use client';

import { useEffect, useState } from 'react';
import { subscribeToUserChats } from '@/lib/firebase-chat';
import { auth } from '@/lib/firebase';

export function ChatList() {
  const [chats, setChats] = useState<any[]>([]);

  useEffect(() => {
    const userId = auth.currentUser?.uid;
    if (!userId) return;

    // Subscribe to real-time chat updates
    const unsubscribe = subscribeToUserChats(userId, (updatedChats) => {
      setChats(updatedChats);
    });

    return () => unsubscribe();
  }, []);

  return (
    <div className="chat-list">
      {chats.map((chat) => (
        <div key={chat.id} className="chat-item">
          <h3>{chat.name}</h3>
          <p>{chat.lastMessage}</p>
        </div>
      ))}
    </div>
  );
}
```

---

## Media Upload Integration

### Upload Image to Chat

```typescript
'use client';

import { useState } from 'react';
import { auth } from '@/lib/firebase';

export function MediaUploader({ chatId, messageId }: { chatId: string; messageId: string }) {
  const [uploading, setUploading] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);

    try {
      const idToken = await auth.currentUser?.getIdToken();

      const formData = new FormData();
      formData.append('file', file);
      formData.append('chatId', chatId);
      formData.append('messageId', messageId);
      formData.append('type', 'chat-media');

      const response = await fetch('/api/upload/media', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${idToken}`,
        },
        body: formData,
      });

      const data = await response.json();

      if (data.success) {
        // Send message with media URL
        await sendMessage(chatId, '', data.url);
        alert('Media uploaded successfully!');
      } else {
        alert('Upload failed');
      }
    } catch (error) {
      console.error('Upload error:', error);
      alert('Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <input
        type="file"
        accept="image/*,video/*"
        onChange={handleFileUpload}
        disabled={uploading}
      />
      {uploading && <p>Uploading...</p>}
    </div>
  );
}
```

---

## Push Notifications

### Initialize Notifications

```typescript
'use client';

import { useEffect } from 'react';
import { onForegroundMessage, requestNotificationPermission } from '@/lib/firebase-messaging';
import { auth } from '@/lib/firebase';

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Request permission on mount
    const initNotifications = async () => {
      const token = await requestNotificationPermission();
      
      if (token && auth.currentUser) {
        // Save token to user profile
        const idToken = await auth.currentUser.getIdToken();
        
        await fetch(`/api/users/${auth.currentUser.uid}`, {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${idToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ token }),
        });
      }
    };

    initNotifications();

    // Listen for foreground messages
    const unsubscribe = onForegroundMessage((payload) => {
      console.log('Received foreground message:', payload);
      
      // Show custom notification or update UI
      const { title, body } = payload.notification || {};
      if (title && body) {
        // You can show a toast notification here
        alert(`${title}: ${body}`);
      }
    });

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  return <>{children}</>;
}
```

---

## Presence Tracking

### Initialize Presence

```typescript
'use client';

import { useEffect } from 'react';
import { initializePresenceTracking } from '@/lib/firebase-presence';

export function PresenceTracker() {
  useEffect(() => {
    const cleanup = initializePresenceTracking();
    return cleanup;
  }, []);

  return null;
}
```

### Display User Status

```typescript
'use client';

import { useEffect, useState } from 'react';
import { subscribeToUserPresence } from '@/lib/firebase-presence';

export function UserStatus({ userId }: { userId: string }) {
  const [status, setStatus] = useState<'online' | 'offline'>('offline');
  const [lastSeen, setLastSeen] = useState<Date | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToUserPresence(userId, (newStatus, newLastSeen) => {
      setStatus(newStatus);
      setLastSeen(newLastSeen);
    });

    return () => unsubscribe();
  }, [userId]);

  return (
    <div className="user-status">
      <span className={status === 'online' ? 'online' : 'offline'}>
        {status === 'online' ? '🟢 Online' : '🔴 Offline'}
      </span>
      {status === 'offline' && lastSeen && (
        <span className="last-seen">
          Last seen: {lastSeen.toLocaleString()}
        </span>
      )}
    </div>
  );
}
```

---

## Typing Indicators

```typescript
'use client';

import { useEffect, useState } from 'react';
import { updateTypingStatus, subscribeToTypingIndicators } from '@/lib/firebase-presence';
import { auth } from '@/lib/firebase';

export function TypingIndicator({ chatId }: { chatId: string }) {
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [isTyping, setIsTyping] = useState(false);

  // Subscribe to typing indicators
  useEffect(() => {
    const unsubscribe = subscribeToTypingIndicators(chatId, (users) => {
      const currentUserId = auth.currentUser?.uid;
      // Filter out current user
      setTypingUsers(users.filter(id => id !== currentUserId));
    });

    return () => unsubscribe();
  }, [chatId]);

  // Update typing status
  const handleTyping = async (typing: boolean) => {
    if (!auth.currentUser) return;
    
    setIsTyping(typing);
    await updateTypingStatus(chatId, auth.currentUser.uid, typing);
  };

  return (
    <div>
      {typingUsers.length > 0 && (
        <div className="typing-indicator">
          {typingUsers.length === 1 
            ? 'Someone is typing...'
            : `${typingUsers.length} people are typing...`
          }
        </div>
      )}
    </div>
  );
}
```

---

## Complete Chat Application Layout

```typescript
'use client';

import { useEffect } from 'react';
import { onAuthChange } from '@/lib/firebase-auth';
import { NotificationProvider } from './NotificationProvider';
import { PresenceTracker } from './PresenceTracker';

export default function ChatLayout({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const unsubscribe = onAuthChange((user) => {
      if (!user) {
        // Redirect to login if not authenticated
        window.location.href = '/login';
      }
    });

    return () => unsubscribe();
  }, []);

  return (
    <NotificationProvider>
      <PresenceTracker />
      {children}
    </NotificationProvider>
  );
}
```

---

## Error Handling Best Practices

```typescript
async function apiCall<T>(
  url: string,
  options?: RequestInit
): Promise<T> {
  try {
    const idToken = await auth.currentUser?.getIdToken();
    
    const response = await fetch(url, {
      ...options,
      headers: {
        ...options?.headers,
        'Authorization': `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Request failed');
    }

    return data;
  } catch (error) {
    console.error('API call error:', error);
    throw error;
  }
}

// Usage
try {
  const result = await apiCall('/api/chats/create', {
    method: 'POST',
    body: JSON.stringify({ recipientId: 'user123' }),
  });
  console.log('Chat created:', result);
} catch (error) {
  alert('Failed to create chat');
}
```

---

This integration guide provides complete examples for connecting your v0.dev frontend with the NovaChat backend APIs!
