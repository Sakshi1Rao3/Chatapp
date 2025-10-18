# Firebase Setup Guide for NovaChat

## Environment Variables

Add these to your `.env.local` file:

\`\`\`
NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id
\`\`\`

## Firestore Database Schema

### Collections

#### 1. `users` Collection
Stores user profile information.

\`\`\`
users/{uid}
├── uid: string (document ID)
├── email: string
├── displayName: string
├── photoURL: string (optional)
├── bio: string (optional)
├── createdAt: timestamp
├── updatedAt: timestamp
└── settings: object
    ├── darkMode: boolean
    ├── notifications: boolean
    ├── lastSeen: boolean
    └── readReceipts: boolean
\`\`\`

#### 2. `chats` Collection
Stores direct and group chat information.

\`\`\`
chats/{chatId}
├── type: string ("direct" | "group")
├── participants: array<string> (user UIDs)
├── name: string (for groups)
├── avatar: string (for groups)
├── lastMessage: string
├── lastMessageTime: timestamp
├── createdAt: timestamp
└── updatedAt: timestamp
\`\`\`

#### 3. `messages` Collection
Stores all messages.

\`\`\`
messages/{messageId}
├── chatId: string (reference to chats)
├── senderId: string (reference to users)
├── senderName: string
├── content: string
├── timestamp: timestamp
├── status: string ("sent" | "delivered" | "seen")
├── type: string ("text" | "image" | "file")
└── attachmentUrl: string (optional)
\`\`\`

#### 4. `groups` Collection
Stores group information.

\`\`\`
groups/{groupId}
├── name: string
├── avatar: string
├── description: string (optional)
├── admin: string (user UID)
├── members: array<string> (user UIDs)
├── createdAt: timestamp
└── updatedAt: timestamp
\`\`\`

## Firestore Security Rules

\`\`\`
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can read/write their own profile
    match /users/{userId} {
      allow read, write: if request.auth.uid == userId;
    }

    // Users can read chats they're part of
    match /chats/{chatId} {
      allow read: if request.auth.uid in resource.data.participants;
      allow create: if request.auth.uid in request.resource.data.participants;
      allow update: if request.auth.uid in resource.data.participants;
    }

    // Users can read/write messages in their chats
    match /messages/{messageId} {
      allow read: if request.auth.uid in get(/databases/$(database)/documents/chats/$(resource.data.chatId)).data.participants;
      allow create: if request.auth.uid == request.resource.data.senderId;
    }

    // Users can read groups they're members of
    match /groups/{groupId} {
      allow read: if request.auth.uid in resource.data.members;
      allow create: if request.auth.uid == request.resource.data.admin;
      allow update: if request.auth.uid == resource.data.admin;
    }
  }
}
\`\`\`

## Indexes

Create the following composite indexes in Firestore:

1. **chats collection**
   - Fields: `participants` (Array), `updatedAt` (Descending)

2. **messages collection**
   - Fields: `chatId` (Ascending), `timestamp` (Ascending)

3. **groups collection**
   - Fields: `members` (Array)

## Getting Started

1. Create a Firebase project at https://console.firebase.google.com
2. Enable Firestore Database
3. Enable Authentication (Email/Password)
4. Copy your Firebase config to environment variables
5. Set up Firestore security rules
6. Create the required indexes
7. The app will automatically create user profiles on signup
