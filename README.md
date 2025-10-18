# NovaChat Backend - Quick Start Guide

## 🚀 Quick Setup

### 1. Install Dependencies

```bash
pnpm install firebase-admin
```

### 2. Configure Environment

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

Fill in your Firebase credentials in `.env.local`

### 3. Run Development Server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## 📁 Project Structure

```
novachat/
├── app/
│   ├── api/
│   │   ├── auth/          # Authentication endpoints
│   │   │   ├── signup/
│   │   │   ├── login/
│   │   │   └── logout/
│   │   ├── users/         # User management
│   │   ├── chats/         # Chat management
│   │   ├── messages/      # Message operations
│   │   ├── groups/        # Group management
│   │   ├── notifications/ # Push notifications
│   │   └── upload/        # Media uploads
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── auth/
│   ├── chat/
│   ├── groups/
│   ├── settings/
│   └── ui/
├── lib/
│   ├── firebase.ts              # Firebase client SDK
│   ├── firebase-admin.ts        # Firebase Admin SDK
│   ├── firebase-auth.ts         # Auth utilities
│   ├── firebase-chat.ts         # Chat utilities
│   ├── firebase-groups.ts       # Group utilities
│   ├── firebase-storage.ts      # Storage utilities
│   ├── firebase-presence.ts     # Presence tracking
│   └── utils.ts
├── firestore.rules              # Firestore security rules
├── storage.rules                # Storage security rules
├── .env.example                 # Environment template
├── API_DOCUMENTATION.md         # Complete API docs
└── DEPLOYMENT_GUIDE.md          # Deployment instructions
```

---

## 🔥 Firebase Collections Schema

### Users Collection (`/users`)
```typescript
{
  uid: string
  email: string
  name: string
  phone: string
  bio: string
  photoURL: string
  status: 'online' | 'offline'
  lastSeen: Timestamp
  token: string  // FCM token
  createdAt: Timestamp
  updatedAt: Timestamp
}
```

### Chats Collection (`/chats`)
```typescript
{
  chatId: string
  members: string[]  // Array of user IDs
  type: '1-to-1' | 'group'
  groupId?: string   // For group chats
  lastMessage: string
  updatedAt: Timestamp
  createdAt: Timestamp
  typing?: { [userId: string]: boolean }
}
```

### Messages Collection (`/messages`)
```typescript
{
  messageId: string
  chatId: string
  senderId: string
  senderName: string
  text: string
  mediaURL?: string
  type: 'text' | 'image' | 'video' | 'audio' | 'doc'
  status: 'sent' | 'delivered' | 'seen'
  createdAt: Timestamp
  editedAt?: Timestamp
}
```

### Groups Collection (`/groups`)
```typescript
{
  groupId: string
  name: string
  description: string
  admins: string[]   // Array of admin user IDs
  members: string[]  // Array of all member IDs
  groupLastMessage: string
  createdAt: Timestamp
  updatedAt: Timestamp
}
```

---

## 🔐 API Authentication

All protected endpoints require Firebase ID token:

```typescript
// Client-side: Get ID token
const user = auth.currentUser;
const idToken = await user.getIdToken();

// Make API request
const response = await fetch('/api/endpoint', {
  headers: {
    'Authorization': `Bearer ${idToken}`,
    'Content-Type': 'application/json'
  }
});
```

---

## 📡 API Endpoints Summary

### Authentication
- `POST /api/auth/signup` - Create user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user

### Users
- `GET /api/users/:uid` - Get user profile
- `PATCH /api/users/:uid` - Update profile

### Chats
- `POST /api/chats/create` - Create chat
- `GET /api/chats/:chatId` - Get chat details
- `GET /api/chats/user/:uid` - Get user's chats

### Messages
- `POST /api/messages/send` - Send message
- `GET /api/messages/:chatId` - Get messages
- `PATCH /api/messages/edit/:messageId` - Edit message
- `DELETE /api/messages/delete/:messageId` - Delete message

### Groups
- `POST /api/groups/create` - Create group
- `GET /api/groups/:groupId` - Get group
- `PATCH /api/groups/:groupId` - Update group
- `PATCH /api/groups/:groupId/addMember` - Add member
- `PATCH /api/groups/:groupId/removeMember` - Remove member

### Notifications
- `POST /api/notifications/send` - Send notification

### Media
- `POST /api/upload/media` - Upload file

See [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) for detailed API reference.

---

## 🔄 Real-time Features

### Subscribe to Messages
```typescript
import { subscribeToMessages } from '@/lib/firebase-chat';

const unsubscribe = subscribeToMessages(chatId, (messages) => {
  console.log('New messages:', messages);
});
```

### Subscribe to User Presence
```typescript
import { subscribeToUserPresence } from '@/lib/firebase-presence';

const unsubscribe = subscribeToUserPresence(userId, (status, lastSeen) => {
  console.log(`User is ${status}`);
});
```

### Initialize Presence Tracking
```typescript
import { initializePresenceTracking } from '@/lib/firebase-presence';

// Call once on app initialization
const cleanup = initializePresenceTracking();
```

---

## 📤 Media Upload Example

```typescript
// Client-side upload
const formData = new FormData();
formData.append('file', file);
formData.append('chatId', chatId);
formData.append('messageId', messageId);
formData.append('type', 'chat-media');

const response = await fetch('/api/upload/media', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${idToken}`
  },
  body: formData
});

const { url } = await response.json();
```

---

## 🔒 Security Rules

Security rules are defined in:
- `firestore.rules` - Database access control
- `storage.rules` - File storage access control

Deploy rules:
```bash
firebase deploy --only firestore:rules
firebase deploy --only storage:rules
```

---

## 🧪 Testing

### Test Authentication
```bash
# Use Thunder Client, Postman, or curl
curl -X POST http://localhost:3000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "displayName": "Test User"
  }'
```

### Test Protected Endpoint
```bash
curl -X GET http://localhost:3000/api/users/USER_ID \
  -H "Authorization: Bearer YOUR_ID_TOKEN"
```

---

## 📚 Documentation

- **API Reference:** [API_DOCUMENTATION.md](./API_DOCUMENTATION.md)
- **Deployment Guide:** [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md)
- **Firebase Setup:** [FIREBASE_SETUP.md](./FIREBASE_SETUP.md)

---

## 🐛 Common Issues

### "Permission denied" error
- Check Firestore/Storage rules are deployed
- Verify user is authenticated
- Check token is valid

### API routes not working
- Ensure Next.js dev server is running
- Check API route files are in correct folders
- Verify environment variables are set

### Firebase Admin errors
- Check service account credentials
- Verify private key formatting
- Ensure all admin env vars are set

---

## 🎯 Next Steps

1. ✅ Set up Firebase project
2. ✅ Configure environment variables
3. ✅ Deploy security rules
4. 📝 Customize frontend components
5. 🧪 Test all endpoints
6. 🚀 Deploy to production

---

## 📞 Support

For issues or questions:
- Check documentation files
- Review Firebase Console logs
- Check browser/server console for errors

---

**Happy coding! 🎉**
