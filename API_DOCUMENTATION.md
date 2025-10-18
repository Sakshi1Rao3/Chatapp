# NovaChat API Documentation

## Table of Contents
1. [Authentication APIs](#authentication-apis)
2. [User Management APIs](#user-management-apis)
3. [Chat Management APIs](#chat-management-apis)
4. [Message APIs](#message-apis)
5. [Group Management APIs](#group-management-apis)
6. [Notification APIs](#notification-apis)
7. [Media Upload APIs](#media-upload-apis)
8. [Real-time Listeners](#real-time-listeners)
9. [Error Handling](#error-handling)

---

## Authentication APIs

### 1. Sign Up
**Endpoint:** `POST /api/auth/signup`

**Description:** Create a new user account

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "securePassword123",
  "displayName": "John Doe",
  "phone": "+1234567890" // Optional
}
```

**Response:**
```json
{
  "success": true,
  "user": {
    "uid": "user_id_here",
    "email": "user@example.com",
    "displayName": "John Doe"
  },
  "customToken": "firebase_custom_token"
}
```

---

### 2. Login
**Endpoint:** `POST /api/auth/login`

**Description:** Authenticate existing user and update status to online

**Headers:**
```
Content-Type: application/json
```

**Request Body:**
```json
{
  "idToken": "firebase_id_token",
  "fcmToken": "fcm_device_token" // Optional
}
```

**Response:**
```json
{
  "success": true,
  "user": {
    "uid": "user_id_here",
    "email": "user@example.com",
    "name": "John Doe",
    "status": "online",
    "lastSeen": "2025-10-18T12:00:00Z"
  }
}
```

---

### 3. Logout
**Endpoint:** `POST /api/auth/logout`

**Description:** Log out user and update status to offline

**Request Body:**
```json
{
  "idToken": "firebase_id_token"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Logged out successfully"
}
```

---

## User Management APIs

### 1. Get User Profile
**Endpoint:** `GET /api/users/:uid`

**Description:** Fetch user profile information

**Response:**
```json
{
  "success": true,
  "user": {
    "uid": "user_id",
    "name": "John Doe",
    "email": "user@example.com",
    "phone": "+1234567890",
    "bio": "Hey there! I'm using NovaChat",
    "photoURL": "https://storage.googleapis.com/...",
    "status": "online",
    "lastSeen": "2025-10-18T12:00:00Z"
  }
}
```

---

### 2. Update User Profile
**Endpoint:** `PATCH /api/users/:uid`

**Description:** Update user profile details

**Headers:**
```
Authorization: Bearer <firebase_id_token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "name": "John Updated",
  "bio": "New bio here",
  "photoURL": "https://storage.googleapis.com/...",
  "phone": "+1234567890"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Profile updated successfully"
}
```

---

## Chat Management APIs

### 1. Create Chat
**Endpoint:** `POST /api/chats/create`

**Description:** Create a new 1-to-1 chat

**Headers:**
```
Authorization: Bearer <firebase_id_token>
```

**Request Body:**
```json
{
  "recipientId": "recipient_user_id",
  "type": "1-to-1"
}
```

**Response:**
```json
{
  "success": true,
  "chatId": "chat_id_here",
  "existing": false
}
```

---

### 2. Get Chat Details
**Endpoint:** `GET /api/chats/:chatId`

**Description:** Fetch chat details

**Headers:**
```
Authorization: Bearer <firebase_id_token>
```

**Response:**
```json
{
  "success": true,
  "chat": {
    "chatId": "chat_id",
    "members": ["user_id_1", "user_id_2"],
    "type": "1-to-1",
    "lastMessage": "Hello!",
    "updatedAt": "2025-10-18T12:00:00Z"
  }
}
```

---

### 3. Get User Chats
**Endpoint:** `GET /api/chats/user/:uid`

**Description:** Get all chats for a user

**Headers:**
```
Authorization: Bearer <firebase_id_token>
```

**Response:**
```json
{
  "success": true,
  "chats": [
    {
      "chatId": "chat_id_1",
      "members": ["user_id_1", "user_id_2"],
      "type": "1-to-1",
      "lastMessage": "Hello!",
      "updatedAt": "2025-10-18T12:00:00Z"
    }
  ]
}
```

---

## Message APIs

### 1. Send Message
**Endpoint:** `POST /api/messages/send`

**Description:** Send a message in a chat

**Headers:**
```
Authorization: Bearer <firebase_id_token>
```

**Request Body:**
```json
{
  "chatId": "chat_id",
  "text": "Hello, how are you?",
  "mediaURL": "https://storage.googleapis.com/...", // Optional
  "type": "text" // text, image, video, audio, doc
}
```

**Response:**
```json
{
  "success": true,
  "messageId": "message_id",
  "message": {
    "messageId": "message_id",
    "chatId": "chat_id",
    "senderId": "user_id",
    "senderName": "John Doe",
    "text": "Hello, how are you?",
    "type": "text",
    "status": "sent"
  }
}
```

---

### 2. Get Messages
**Endpoint:** `GET /api/messages/:chatId`

**Description:** Fetch all messages in a chat

**Headers:**
```
Authorization: Bearer <firebase_id_token>
```

**Response:**
```json
{
  "success": true,
  "messages": [
    {
      "messageId": "msg_1",
      "chatId": "chat_id",
      "senderId": "user_id_1",
      "senderName": "John Doe",
      "text": "Hello!",
      "type": "text",
      "status": "sent",
      "createdAt": "2025-10-18T12:00:00Z"
    }
  ]
}
```

---

### 3. Edit Message
**Endpoint:** `PATCH /api/messages/edit/:messageId`

**Description:** Edit an existing message

**Headers:**
```
Authorization: Bearer <firebase_id_token>
```

**Request Body:**
```json
{
  "text": "Updated message text"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Message updated successfully"
}
```

---

### 4. Delete Message
**Endpoint:** `DELETE /api/messages/delete/:messageId`

**Description:** Delete a message

**Headers:**
```
Authorization: Bearer <firebase_id_token>
```

**Response:**
```json
{
  "success": true,
  "message": "Message deleted successfully"
}
```

---

## Group Management APIs

### 1. Create Group
**Endpoint:** `POST /api/groups/create`

**Description:** Create a new group

**Headers:**
```
Authorization: Bearer <firebase_id_token>
```

**Request Body:**
```json
{
  "name": "My Group",
  "description": "This is a group for friends",
  "memberIds": ["user_id_2", "user_id_3"]
}
```

**Response:**
```json
{
  "success": true,
  "groupId": "group_id",
  "group": {
    "groupId": "group_id",
    "name": "My Group",
    "description": "This is a group for friends",
    "admins": ["user_id_1"],
    "members": ["user_id_1", "user_id_2", "user_id_3"]
  }
}
```

---

### 2. Get Group Details
**Endpoint:** `GET /api/groups/:groupId`

**Description:** Fetch group information

**Headers:**
```
Authorization: Bearer <firebase_id_token>
```

**Response:**
```json
{
  "success": true,
  "group": {
    "groupId": "group_id",
    "name": "My Group",
    "description": "Group description",
    "admins": ["user_id_1"],
    "members": ["user_id_1", "user_id_2", "user_id_3"],
    "createdAt": "2025-10-18T12:00:00Z"
  }
}
```

---

### 3. Update Group
**Endpoint:** `PATCH /api/groups/:groupId`

**Description:** Update group details (admin only)

**Headers:**
```
Authorization: Bearer <firebase_id_token>
```

**Request Body:**
```json
{
  "name": "Updated Group Name",
  "description": "Updated description"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Group updated successfully"
}
```

---

### 4. Add Member
**Endpoint:** `PATCH /api/groups/:groupId/addMember`

**Description:** Add a member to the group (admin only)

**Headers:**
```
Authorization: Bearer <firebase_id_token>
```

**Request Body:**
```json
{
  "memberId": "user_id_4"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Member added successfully"
}
```

---

### 5. Remove Member
**Endpoint:** `PATCH /api/groups/:groupId/removeMember`

**Description:** Remove a member from the group (admin only)

**Headers:**
```
Authorization: Bearer <firebase_id_token>
```

**Request Body:**
```json
{
  "memberId": "user_id_2"
}
```

**Response:**
```json
{
  "success": true,
  "message": "Member removed successfully"
}
```

---

## Notification APIs

### Send Notification
**Endpoint:** `POST /api/notifications/send`

**Description:** Send push notification to users

**Headers:**
```
Authorization: Bearer <firebase_id_token>
```

**Request Body:**
```json
{
  "recipientIds": ["user_id_1", "user_id_2"],
  "title": "New Message",
  "body": "You have a new message from John",
  "data": {
    "chatId": "chat_id",
    "type": "message"
  }
}
```

**Response:**
```json
{
  "success": true,
  "sentCount": 2,
  "failureCount": 0
}
```

---

## Media Upload APIs

### Upload Media
**Endpoint:** `POST /api/upload/media`

**Description:** Upload media files (images, videos, documents)

**Headers:**
```
Authorization: Bearer <firebase_id_token>
Content-Type: multipart/form-data
```

**Request Body (FormData):**
```
file: <File>
chatId: "chat_id" (required for chat-media)
messageId: "message_id" (required for chat-media)
type: "chat-media" | "profile-photo" | "group-photo"
groupId: "group_id" (required for group-photo)
```

**Response:**
```json
{
  "success": true,
  "url": "https://storage.googleapis.com/bucket/path/to/file",
  "path": "chat-media/chat_id/message_id.jpg",
  "type": "image/jpeg",
  "size": 123456
}
```

---

## Real-time Listeners

### 1. Listen to Messages
```typescript
import { subscribeToMessages } from '@/lib/firebase-chat';

const unsubscribe = subscribeToMessages(chatId, (messages) => {
  console.log('New messages:', messages);
});

// Cleanup
unsubscribe();
```

---

### 2. Listen to User Chats
```typescript
import { subscribeToUserChats } from '@/lib/firebase-chat';

const unsubscribe = subscribeToUserChats(userId, (chats) => {
  console.log('User chats:', chats);
});

// Cleanup
unsubscribe();
```

---

### 3. Listen to User Presence
```typescript
import { subscribeToUserPresence } from '@/lib/firebase-presence';

const unsubscribe = subscribeToUserPresence(userId, (status, lastSeen) => {
  console.log('User status:', status, 'Last seen:', lastSeen);
});

// Cleanup
unsubscribe();
```

---

### 4. Listen to Typing Indicators
```typescript
import { subscribeToTypingIndicators } from '@/lib/firebase-presence';

const unsubscribe = subscribeToTypingIndicators(chatId, (typingUsers) => {
  console.log('Users typing:', typingUsers);
});

// Cleanup
unsubscribe();
```

---

## Error Handling

All API endpoints follow a consistent error response format:

```json
{
  "error": "Error message description"
}
```

### Common HTTP Status Codes:
- `200` - Success
- `201` - Created
- `400` - Bad Request (invalid input)
- `401` - Unauthorized (missing or invalid token)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `500` - Internal Server Error

---

## Authentication Flow

1. **Client-side Authentication:**
   - Use Firebase Auth SDK to sign in users
   - Get ID token: `await user.getIdToken()`

2. **API Requests:**
   - Include token in Authorization header: `Bearer <id_token>`
   - Token is verified on each request

3. **Token Refresh:**
   - Firebase automatically refreshes tokens
   - Always use latest token for API calls

---

## Best Practices

1. **Always verify user authentication** before making API calls
2. **Use real-time listeners** for chat messages and presence
3. **Implement retry logic** for failed API calls
4. **Cache user profiles** to reduce API calls
5. **Compress media files** before uploading
6. **Use pagination** for large message lists (to be implemented)
7. **Handle offline scenarios** gracefully
8. **Clean up listeners** when components unmount

---

## Rate Limiting

- API rate limits are handled by Firebase
- Implement client-side throttling for frequent operations
- Use debouncing for typing indicators

---

## Support

For issues or questions, please refer to:
- Firebase Documentation: https://firebase.google.com/docs
- NovaChat GitHub Repository: [Your repo URL]
