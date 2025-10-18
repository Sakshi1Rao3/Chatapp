# Firebase Integration Design - NovaChat

## Overview

NovaChat is a Telegram-inspired real-time chat application built on Next.js 15 with comprehensive Firebase integration. The system leverages Firebase services for authentication, real-time messaging, cloud storage, and push notifications to deliver a scalable, production-ready chat platform.

### Primary Objectives

- Enable secure user authentication supporting email, phone, and OAuth providers
- Facilitate real-time 1-to-1 and group messaging with delivery status tracking
- Support multimedia message exchange including images, videos, audio, and documents
- Implement user presence tracking (online/offline status and last seen)
- Deliver push notifications for new messages and mentions
- Enforce granular security rules at the database and storage layers

### Technology Stack

| Layer | Technology |
|-------|-----------|
| Frontend Framework | Next.js 15 with React 19 (App Router) |
| Authentication | Firebase Authentication |
| Database | Cloud Firestore |
| File Storage | Firebase Cloud Storage |
| Notifications | Firebase Cloud Messaging (FCM) |
| Real-time Sync | Firestore Realtime Listeners |
| Styling | Tailwind CSS with Radix UI primitives |
| State Management | React Hook Form with Zod validation |

---

## Architecture

### System Architecture

```mermaid
graph TB
    subgraph "Client Layer"
        UI[Next.js Frontend]
        Auth[Auth Components]
        Chat[Chat Components]
        Group[Group Components]
    end
    
    subgraph "Firebase Services"
        FireAuth[Firebase Authentication]
        Firestore[Cloud Firestore]
        Storage[Cloud Storage]
        FCM[Cloud Messaging]
    end
    
    subgraph "Data Layer"
        Users[(Users Collection)]
        Chats[(Chats Collection)]
        Messages[(Messages Collection)]
        Groups[(Groups Collection)]
    end
    
    UI --> Auth
    UI --> Chat
    UI --> Group
    
    Auth --> FireAuth
    Chat --> Firestore
    Chat --> Storage
    Group --> Firestore
    
    FireAuth --> Users
    Firestore --> Users
    Firestore --> Chats
    Firestore --> Messages
    Firestore --> Groups
    
    FCM --> UI
    Storage -.-> Messages
```

### Service Integration Pattern

The application follows a **client-side Firebase SDK integration pattern** where the Next.js frontend directly communicates with Firebase services through dedicated utility modules. Each Firebase service is encapsulated in specialized modules located in the `/lib` directory:

- **firebase.ts**: Core Firebase initialization and configuration
- **firebase-auth.ts**: Authentication operations and user session management
- **firebase-chat.ts**: 1-to-1 messaging and chat session management
- **firebase-groups.ts**: Group creation and member management
- **firebase-user-settings.ts**: User preferences and profile updates

This architecture enables:
- Real-time data synchronization via Firestore listeners
- Direct client-to-Firebase communication with minimal latency
- Automatic offline support and local caching
- Scalability through Firebase's managed infrastructure

---

## Data Models

### Users Collection

**Collection Path**: `/users/{uid}`

The Users collection stores comprehensive user profiles including authentication details, status information, and personalization settings.

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| uid | string | Unique user identifier from Firebase Auth | Primary key, immutable |
| email | string | User's email address | Required, unique |
| displayName | string | User's visible name | Required, 1-50 characters |
| phone | string | Phone number for phone-based auth | Optional, E.164 format |
| photoURL | string | URL to user's profile photo | Optional, stored in Cloud Storage |
| bio | string | User bio/status text | Optional, max 150 characters |
| status | string | Current online status | Enum: "online", "offline", "away" |
| lastSeen | timestamp | Last activity timestamp | Auto-updated on session changes |
| fcmToken | string | Device token for push notifications | Updated on device login |
| settings | map | User preferences object | Nested settings object |
| createdAt | timestamp | Account creation time | Immutable |
| updatedAt | timestamp | Last profile modification time | Auto-updated |

**Settings Sub-object Structure**:

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| darkMode | boolean | false | UI theme preference |
| notifications | boolean | true | Master notification toggle |
| lastSeen | boolean | true | Visibility of last seen status |
| readReceipts | boolean | true | Send read status to senders |
| sound | boolean | true | Enable notification sounds |

### Chats Collection

**Collection Path**: `/chats/{chatId}`

Represents chat sessions for both 1-to-1 and group conversations.

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| chatId | string | Auto-generated unique identifier | Primary key |
| type | string | Chat type indicator | Enum: "direct", "group" |
| participants | array<string> | Array of user UIDs in chat | Min 2 members for direct, no max for groups |
| name | string | Chat display name | Optional for direct, required for groups |
| avatar | string | Chat avatar URL or placeholder | Optional |
| lastMessage | string | Preview of most recent message | Max 100 characters, truncated |
| lastMessageTime | timestamp | Timestamp of last message | Used for sorting chat list |
| createdAt | timestamp | Chat creation time | Immutable |
| updatedAt | timestamp | Last activity timestamp | Updated on new messages |
| isArchived | boolean | Archive status | Default: false |
| mutedUntil | timestamp | Mute notification until time | Optional, per-user map recommended |

### Messages Collection

**Collection Path**: `/messages/{messageId}`

Stores all message content with support for multiple media types.

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| messageId | string | Auto-generated unique identifier | Primary key |
| chatId | string | Reference to parent chat | Indexed for queries |
| senderId | string | UID of message sender | References users collection |
| senderName | string | Display name at send time | Cached for performance |
| text | string | Message text content | Optional for media messages, max 5000 chars |
| mediaURL | string | URL to media file in Storage | Optional, populated for media types |
| mediaType | string | Media file type | Enum: "image", "video", "audio", "document" |
| type | string | Message type | Enum: "text", "image", "video", "audio", "document", "system" |
| fileName | string | Original file name for documents | Optional, for media messages |
| fileSize | number | File size in bytes | Optional, for media messages |
| thumbnailURL | string | Thumbnail URL for videos/images | Optional |
| status | string | Delivery status | Enum: "sent", "delivered", "seen" |
| replyTo | string | Message ID being replied to | Optional |
| mentions | array<string> | Array of mentioned user UIDs | Optional |
| edited | boolean | Indicates if message was edited | Default: false |
| editedAt | timestamp | Last edit timestamp | Optional |
| deletedFor | array<string> | UIDs who deleted this message | Optional |
| createdAt | timestamp | Message creation time | Immutable, used for ordering |

**Message Status Lifecycle**:

```mermaid
stateDiagram-v2
    [*] --> sent: Message created
    sent --> delivered: Received by server
    delivered --> seen: Opened by recipient
    seen --> [*]
```

### Groups Collection

**Collection Path**: `/groups/{groupId}`

Extended metadata for group chats with administrative controls.

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| groupId | string | Auto-generated unique identifier | Primary key |
| name | string | Group display name | Required, 1-100 characters |
| description | string | Group description/about | Optional, max 500 characters |
| avatar | string | Group avatar URL | Optional, stored in Cloud Storage |
| members | array<string> | Array of member UIDs | Min 2 members |
| admins | array<string> | Array of admin UIDs | Subset of members array |
| createdBy | string | UID of group creator | Immutable, references users |
| settings | map | Group settings object | Nested configuration |
| createdAt | timestamp | Group creation time | Immutable |
| updatedAt | timestamp | Last modification time | Auto-updated |

**Group Settings Sub-object**:

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| allowMemberMessages | boolean | true | Non-admins can send messages |
| allowMemberInvite | boolean | false | Non-admins can add members |
| joinApproval | boolean | false | Admin approval required for joins |
| maxMembers | number | 200 | Maximum group size |

### Indexing Strategy

To optimize query performance, the following composite indexes are required:

| Collection | Fields | Order | Purpose |
|------------|--------|-------|---------|
| messages | chatId, createdAt | ASC, ASC | Fetch messages for a chat chronologically |
| chats | participants, updatedAt | CONTAINS, DESC | Fetch user's chats sorted by activity |
| groups | members, updatedAt | CONTAINS, DESC | Fetch user's groups sorted by activity |

---

## Authentication Architecture

### Authentication Flow

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant FireAuth as Firebase Auth
    participant Firestore
    participant FCM
    
    User->>Frontend: Enter credentials
    Frontend->>FireAuth: signUp/signIn request
    FireAuth-->>Frontend: User credentials + UID
    
    alt New User Signup
        Frontend->>Firestore: Create user document
        Firestore-->>Frontend: Document created
    end
    
    Frontend->>FCM: Request notification permission
    FCM-->>Frontend: FCM token
    Frontend->>Firestore: Update user with fcmToken
    Frontend->>Firestore: Set status = "online"
    
    Frontend-->>User: Redirect to chat interface
    
    Note over Frontend,Firestore: On session close
    User->>Frontend: Logout action
    Frontend->>Firestore: Set status = "offline", lastSeen = now()
    Frontend->>FireAuth: signOut()
    FireAuth-->>Frontend: Session terminated
```

### Supported Authentication Methods

| Method | Provider | Implementation Details |
|--------|----------|----------------------|
| Email/Password | Firebase Auth | Standard credential-based authentication with email verification |
| Phone Number | Firebase Auth | SMS-based OTP verification, requires phone number in E.164 format |
| Google OAuth | Firebase Auth | OAuth 2.0 flow with Google identity provider |
| Anonymous | Firebase Auth | Temporary sessions for guest users (optional) |

### Session Persistence Strategy

The application implements **browser local storage persistence** through Firebase Auth's `browserLocalPersistence` mode. This ensures:
- User sessions persist across browser restarts
- Automatic re-authentication on page reload
- Seamless user experience without repeated logins

### User Profile Operations

**Profile Creation on Signup**:
When a new user registers, the system automatically creates a corresponding document in the `/users` collection containing:
- Core identity fields (uid, email, displayName)
- Initial status set to "offline"
- Default settings object with standard preferences
- Creation and update timestamps

**Profile Update Operations**:
Users can modify the following profile attributes:
- displayName
- photoURL (requires media upload to Cloud Storage)
- bio
- settings (nested object update)

All profile updates trigger an automatic `updatedAt` timestamp refresh.

### Presence Tracking Mechanism

User presence is managed through two key fields:

1. **status**: Actively maintained during session
   - Set to "online" on successful authentication
   - Updated to "offline" on explicit logout
   - Can be manually set to "away" by user

2. **lastSeen**: Timestamp of last activity
   - Updated on logout events
   - Used to display "last seen X minutes ago" in UI
   - Respects user privacy settings (can be hidden)

**Presence Update Strategy**:
The frontend monitors authentication state changes through `onAuthStateChanged` listener and updates Firestore status accordingly. For production environments, implementing Cloud Functions for disconnect detection is recommended to handle abrupt session terminations.

---

## Chat Messaging Architecture

### Message Flow - 1-to-1 Chat

```mermaid
sequenceDiagram
    participant Sender
    participant Frontend
    participant Firestore
    participant Storage
    participant Recipient
    
    Sender->>Frontend: Compose message
    
    alt Media Message
        Frontend->>Storage: Upload file
        Storage-->>Frontend: File URL
    end
    
    Frontend->>Firestore: Create message document
    Firestore-->>Frontend: Message ID
    
    Frontend->>Firestore: Update chat lastMessage
    
    Firestore->>Recipient: Real-time listener triggers
    Recipient->>Recipient: Display new message
    
    Recipient->>Firestore: Update message status to "delivered"
    Firestore->>Sender: Status update propagates
    
    Recipient->>Frontend: Open chat window
    Frontend->>Firestore: Update message status to "seen"
    Firestore->>Sender: Status update propagates
```

### Chat Session Management

**Creating a Direct Chat**:
When User A initiates a conversation with User B:
1. System queries `/chats` collection for existing chat where `participants` array contains both UIDs
2. If found, reuse existing chat session
3. If not found, create new chat document with:
   - type: "direct"
   - participants: [uidA, uidB]
   - createdAt and updatedAt timestamps

**Retrieving User's Chat List**:
Fetch all chats where the current user's UID exists in the `participants` array, ordered by `updatedAt` descending. This query requires a composite index on `participants` and `updatedAt`.

### Message Operations

**Sending Messages**:

The message send operation involves two atomic writes:
1. Create message document in `/messages` collection
2. Update parent chat's `lastMessage`, `lastMessageTime`, and `updatedAt` fields

For media messages, the workflow includes:
1. Upload file to Cloud Storage under path: `/chats/{chatId}/media/{fileName}`
2. Retrieve download URL from Storage
3. Create message document with `mediaURL` and `mediaType` populated
4. Update chat metadata

**Message Status Transitions**:

| Status | Trigger | Meaning |
|--------|---------|---------|
| sent | Message created in Firestore | Successfully stored on server |
| delivered | Recipient's device receives update | Delivered to recipient's device |
| seen | Recipient opens chat containing message | Read by recipient |

Status updates are implemented as partial updates to the message document's `status` field.

**Editing Messages**:
Users can edit their own text messages by updating:
- `text` field with new content
- `edited` field to true
- `editedAt` timestamp

**Deleting Messages**:
The system supports two deletion modes:
- **Delete for self**: Add user UID to `deletedFor` array (soft delete)
- **Delete for everyone**: Remove message document (only within 48-hour window, sender only)

### Real-time Synchronization

**Message Listener**:
The frontend establishes a Firestore snapshot listener on the `/messages` collection filtered by `chatId` and ordered by `createdAt`. This listener:
- Fires callback on new message creation
- Detects message modifications (edits, status changes)
- Handles message deletions
- Automatically maintains sorted message order

**Chat List Listener**:
A separate listener monitors the `/chats` collection filtered by the current user's UID in `participants` array. This enables:
- Real-time chat list updates when new conversations are initiated
- Automatic reordering when `lastMessageTime` changes
- Badge updates for unread message counts (implemented client-side)

### Media Handling Strategy

**Storage Structure**:
```
/chats/{chatId}/media/{timestamp}_{fileName}
/profiles/{uid}/{fileName}
/groups/{groupId}/{fileName}
```

**Upload Workflow**:
1. Validate file type and size constraints on client
2. Generate unique file path using timestamp and original filename
3. Upload to Cloud Storage with appropriate metadata
4. Retrieve permanent download URL
5. Create message with URL reference

**Supported Media Types**:

| Type | MIME Types | Size Limit | Thumbnail |
|------|-----------|------------|-----------|
| Image | image/jpeg, image/png, image/gif, image/webp | 10 MB | Auto-generated |
| Video | video/mp4, video/webm | 50 MB | Required |
| Audio | audio/mpeg, audio/wav, audio/ogg | 20 MB | N/A |
| Document | application/pdf, .docx, .xlsx, .txt | 25 MB | N/A |

**Download URL Security**:
Cloud Storage download URLs include Firebase security tokens and are valid indefinitely. Access is controlled through Storage Security Rules that verify:
- User is authenticated
- User is a participant in the chat referenced by the storage path

---

## Group Management Architecture

### Group Creation Flow

```mermaid
sequenceDiagram
    participant Creator
    participant Frontend
    participant Firestore
    participant Members
    
    Creator->>Frontend: Create group (name, members)
    Frontend->>Firestore: Create group document
    Firestore-->>Frontend: Group ID
    
    Frontend->>Firestore: Create group chat document
    Firestore-->>Frontend: Chat ID
    
    Frontend->>Firestore: Create system message "Group created"
    
    Firestore->>Members: Real-time listener triggers
    Members->>Members: Group appears in chat list
```

### Group Operations

**Group Creation**:
When a user creates a new group:
1. Create document in `/groups` collection with:
   - name, description, avatar
   - members array including creator and selected users
   - admins array with creator UID
   - createdBy field referencing creator
   - default settings
2. Create corresponding chat document in `/chats` with type "group"
3. Insert system message announcing group creation

**Member Management**:

| Operation | Initiator | Process | Validation |
|-----------|-----------|---------|------------|
| Add Member | Admin | Append UID to members array | Verify initiator is admin, validate max members limit |
| Remove Member | Admin or Self | Remove UID from members array | Admin can remove anyone; member can remove self |
| Promote to Admin | Admin | Append UID to admins array | Verify user is existing member |
| Revoke Admin | Admin | Remove UID from admins array | Prevent last admin removal |

All member operations update the group's `updatedAt` timestamp and generate system messages in the associated chat.

**Group Metadata Updates**:

Admins can modify:
- Group name (validates length constraints)
- Group description
- Group avatar (requires upload to Storage)
- Group settings (nested object)

Updates trigger timestamp refresh and generate audit system messages.

### Group Permissions Model

| Action | Member | Admin |
|--------|--------|-------|
| Send messages | Conditional (settings.allowMemberMessages) | Always |
| Add members | Conditional (settings.allowMemberInvite) | Always |
| Remove members | Self only | Any member |
| Edit group details | Never | Always |
| Promote/demote admins | Never | Always |
| Delete group | Never | Creator only |

### System Messages

System messages are special message documents with `type: "system"` that announce group events:
- Group created
- Member added: "Admin added User X"
- Member removed: "Admin removed User X" or "User X left"
- Admin promoted: "User X is now an admin"
- Group name changed: "Admin changed group name to X"

These messages have no `senderId` and are styled differently in the UI to distinguish them from user messages.

---

## Push Notifications Architecture

### Notification Flow

```mermaid
sequenceDiagram
    participant Sender
    participant Frontend
    participant Firestore
    participant FCM
    participant Recipient
    
    Sender->>Firestore: Create new message
    Firestore->>Frontend: Realtime listener (sender)
    
    Note over Firestore,FCM: Trigger mechanism (Cloud Function recommended)
    
    Firestore->>FCM: Trigger notification
    FCM->>FCM: Fetch recipient fcmToken
    
    FCM->>Recipient: Push notification
    Recipient->>Recipient: Display system notification
    Recipient->>Frontend: Click notification
    Frontend->>Frontend: Navigate to chat
```

### FCM Token Management

**Token Registration**:
When a user logs in on a device:
1. Request notification permission from browser
2. Retrieve FCM token from Firebase Messaging
3. Update user document with token in `fcmToken` field
4. Token is device-specific and must be refreshed on token rotation events

**Multi-Device Support**:
For users logged in on multiple devices, the data model should be extended to store an array of tokens mapped to device identifiers:
```
fcmTokens: {
  "device_id_1": "token_abc123",
  "device_id_2": "token_xyz789"
}
```

### Notification Payload Structure

**Message Notification**:

| Field | Value | Purpose |
|-------|-------|---------|
| title | Sender's display name or group name | Identifies source |
| body | Message preview (first 100 chars) | Content preview |
| icon | Sender's photoURL or group avatar | Visual identification |
| click_action | Deep link to chat (chatId parameter) | Navigation target |
| data.chatId | Chat document ID | Routing parameter |
| data.messageId | Message document ID | Specific message reference |
| data.senderId | Sender's UID | Filtering for self-sent |

**Notification Conditions**:

Notifications should be sent when:
- Recipient's status is "offline" or "away"
- Recipient has not opened the specific chat in the last 30 seconds
- Recipient's user settings have `notifications` enabled
- For groups: recipient is mentioned OR group is not muted

Notifications should NOT be sent when:
- Sender and recipient are the same user
- Message is a system message
- Recipient has muted the chat

### Cloud Function Trigger Strategy

The recommended implementation uses a Firestore-triggered Cloud Function:

**Trigger**: `onCreate` event on `/messages/{messageId}`

**Logic Flow**:
1. Read the newly created message document
2. Identify recipient(s) from associated chat's `participants` array
3. Fetch each recipient's `fcmToken` from user document
4. Verify notification conditions for each recipient
5. Construct notification payload
6. Send via Firebase Admin SDK's `messaging().send()` method
7. Handle token errors (invalid/expired tokens) by cleaning up user document

### Client-Side Notification Handling

When the frontend receives a notification while app is open:
1. Check if user is currently viewing the referenced chat
2. If yes: suppress notification, mark message as seen immediately
3. If no: display in-app notification banner with click handler
4. Update chat list to reflect new message

---

## Security Rules

### Firestore Security Rules

**Users Collection**:

Rules ensure users can only access their own data, with limited read access to other users for displaying profiles in chats.

```
Conceptual Rules:
- Allow read: if user is authenticated
- Allow write: only on own document (request.auth.uid == userId)
- Prevent modification of: uid, createdAt
- Allow updates to: displayName, photoURL, bio, settings, status, lastSeen, fcmToken
```

**Chats Collection**:

Access restricted to participants only.

```
Conceptual Rules:
- Allow read: if user UID exists in document's participants array
- Allow create: if creator is one of the participants
- Allow update: only to participants, lastMessage, lastMessageTime, updatedAt fields
- Prevent modification of: chatId, type, participants, createdAt
```

**Messages Collection**:

Messages readable only by chat participants.

```
Conceptual Rules:
- Allow read: if user is participant of referenced chat
- Allow create: if sender UID matches authenticated user and user is chat participant
- Allow update: only by sender, only to text, edited, editedAt fields (within time window)
- Allow delete: only by sender (soft delete via deletedFor array)
```

**Groups Collection**:

Members can read, admins can modify.

```
Conceptual Rules:
- Allow read: if user UID exists in members array
- Allow create: if creator is included in initial members and admins arrays
- Allow update members: only by admins
- Allow update metadata (name, description, avatar, settings): only by admins
- Prevent modification of: groupId, createdBy, createdAt
```

### Cloud Storage Security Rules

**Media Files**:

All uploaded media must be associated with a chat the user participates in.

```
Conceptual Rules:
- Allow read: if user is authenticated AND is participant of chat referenced in file path
- Allow write: if user is authenticated AND is participant of chat AND file meets type/size constraints
- Allow delete: only file uploader OR chat admins (for groups)

Path Structure Validation:
- /chats/{chatId}/media/* → validate chatId exists and user is participant
- /profiles/{uid}/* → validate uid matches authenticated user
- /groups/{groupId}/* → validate groupId exists and user is admin
```

**File Validation Constraints**:

| Property | Constraint |
|----------|-----------|
| Max file size | 50 MB |
| Allowed content types | image/*, video/*, audio/*, application/pdf, application/msword, application/vnd.* |
| Filename pattern | Alphanumeric with limited special characters |

### Rate Limiting Strategy

To prevent abuse, implement rate limits at the application layer:

| Operation | Limit | Window | Enforcement |
|-----------|-------|--------|-------------|
| Send message | 20 messages | 1 minute | Client-side + Cloud Function validation |
| Create group | 5 groups | 1 hour | Cloud Function validation |
| Upload media | 10 files | 5 minutes | Client-side + Storage Rules |
| Update profile | 5 updates | 10 minutes | Client-side throttling |

### Data Privacy Considerations

- **Last Seen Privacy**: Respect user's `settings.lastSeen` preference when displaying timestamps
- **Read Receipts**: Only send "seen" status if user has `settings.readReceipts` enabled
- **Profile Visibility**: All authenticated users can view basic profile info (name, photo) for discoverability
- **Message Encryption**: Consider implementing end-to-end encryption for sensitive communications (requires client-side encryption layer)

---

## Real-time Synchronization Strategy

### Firestore Listener Management

**Active Listeners by Component**:

| Component | Collection | Filter | Order | Purpose |
|-----------|-----------|--------|-------|---------|
| Chat Window | /messages | chatId == {currentChatId} | createdAt ASC | Display messages in conversation |
| Chat Sidebar | /chats | participants contains {currentUserId} | updatedAt DESC | Show user's chat list |
| Group Settings | /groups | groupId == {currentGroupId} | N/A | Display group metadata |
| User Presence | /users | uid IN {chatParticipants} | N/A | Show online status indicators |

**Listener Lifecycle**:
- **Attach**: When component mounts and data is needed
- **Detach**: When component unmounts to prevent memory leaks
- **Reattach**: On parameter changes (e.g., switching to different chat)

### Offline Support

Firebase SDK provides automatic offline persistence:
- **Local Cache**: Firestore maintains local cache of recently accessed documents
- **Pending Writes**: Mutations queued locally when offline, synced when connection restored
- **Optimistic Updates**: UI updates immediately with local data, reconciled on sync
- **Conflict Resolution**: Last-write-wins strategy for conflicting updates

**Application-Level Offline Handling**:
- Display connectivity indicator in UI
- Queue media uploads and retry on reconnection
- Show pending message status with sync indicator
- Cache critical data (user profile, recent chats) in IndexedDB

### Data Synchronization Patterns

**Message Sync**:
1. User sends message → Immediately added to local Firestore cache
2. UI displays message with "sending" status
3. Background sync to server → Status updates to "sent"
4. Recipient's listener fires → Message appears with "delivered" status
5. Recipient opens chat → Status updates to "seen"

**Status Propagation**:
When message status changes:
- Update single message document
- Firestore propagates change to all active listeners
- Both sender and recipient UIs reflect new status within ~100ms (typical latency)

### Performance Optimization

**Query Optimization**:
- Limit message queries to most recent 50 messages, paginate older messages
- Use cursor-based pagination with `startAfter` for infinite scroll
- Implement virtual scrolling for long message lists

**Listener Optimization**:
- Detach listeners for inactive chats (not visible in viewport)
- Use single listener for chat list, avoid per-chat listeners in sidebar
- Throttle presence updates to prevent excessive writes (max 1 update per 30 seconds)

**Caching Strategy**:
- Cache user profiles in memory to avoid repeated Firestore reads
- Store chat metadata in React state/context for instant access
- Implement stale-while-revalidate pattern for non-critical data

---

## Testing Strategy

### Authentication Testing

**Unit Test Scenarios**:

| Test Case | Expected Outcome | Validation |
|-----------|------------------|------------|
| Email signup with valid credentials | User created in Auth and Firestore | Verify user document exists with correct fields |
| Email signup with duplicate email | Operation rejected | Expect auth/email-already-in-use error |
| Login with correct password | Session established | auth.currentUser populated |
| Login with incorrect password | Authentication fails | Expect auth/wrong-password error |
| Logout operation | Session cleared | auth.currentUser is null, status updated to offline |
| Profile update | Firestore document modified | Verify updated fields and updatedAt timestamp |

**Integration Test Scenarios**:
- Complete signup-to-chat flow (signup → profile creation → send first message)
- Multi-device session handling (login from two browsers, verify token management)
- Password reset flow (request reset → receive email → set new password)

### Messaging Testing

**Unit Test Scenarios**:

| Test Case | Expected Outcome | Validation |
|-----------|------------------|------------|
| Send text message | Message document created | Verify message fields, chat lastMessage updated |
| Send message to non-existent chat | Operation fails | Expect appropriate error handling |
| Edit own message | Message text updated, edited flag set | Verify editedAt timestamp |
| Delete message for self | User added to deletedFor array | Original message preserved |
| Update message status | Status field transitions correctly | Verify status progression (sent→delivered→seen) |

**Real-time Synchronization Tests**:
- Send message from User A, verify User B's listener fires
- Verify message order consistency across devices
- Test offline message queuing and sync on reconnection

**Media Message Tests**:
- Upload image and verify Storage URL in message document
- Validate file size limits enforcement
- Test concurrent media uploads

### Group Management Testing

**Unit Test Scenarios**:

| Test Case | Expected Outcome | Validation |
|-----------|------------------|------------|
| Create group with valid data | Group and chat documents created | Verify members, admins arrays |
| Add member as admin | Member added to members array | Verify admin permission validation |
| Add member as non-admin (settings.allowMemberInvite = false) | Operation rejected | Expect permission error |
| Remove last admin | Operation rejected | Maintain at least one admin |
| Update group name | Group document updated | Verify system message created |

**Permission Tests**:
- Verify non-admin cannot modify group settings
- Verify member can send messages when allowMemberMessages = true
- Verify member cannot send when allowMemberMessages = false

### Security Rules Testing

**Firestore Rules Tests**:
- Attempt to read another user's private data (expect deny)
- Attempt to modify another user's profile (expect deny)
- Attempt to access chat without being participant (expect deny)
- Attempt to modify immutable fields like createdAt (expect deny)

**Storage Rules Tests**:
- Upload file to another user's profile path (expect deny)
- Upload file exceeding size limit (expect deny)
- Upload disallowed file type (expect deny)
- Access media from chat user is not participant in (expect deny)

### Notification Testing

**FCM Tests**:
- Verify token registration on login
- Verify notification payload structure
- Test notification delivery to offline device
- Verify notification suppression for open chat
- Test multi-device notification distribution

**Mock Testing Approach**:
Use Firebase Emulator Suite to test notifications locally:
- Simulate Cloud Function triggers
- Validate notification conditions logic
- Test token cleanup on expiration

### Performance Testing

**Load Testing Scenarios**:
- Simulate 100 concurrent users in a group chat
- Measure message delivery latency under load
- Test listener performance with 1000+ messages in chat
- Measure Storage upload throughput for large files

**Key Performance Indicators**:

| Metric | Target | Measurement |
|--------|--------|-------------|
| Message delivery latency | < 500ms | Time from send to recipient listener fire |
| Chat list load time | < 1s | Time to fetch and render all user chats |
| Message history pagination | < 300ms | Time to load next 50 messages |
| Media upload time (5MB image) | < 3s | Upload to Storage + document creation |
| Presence update propagation | < 2s | Status change to all listeners |

---

## Environment Configuration

### Firebase Project Setup

**Required Firebase Services**:
- Firebase Authentication (Email, Phone, Google providers)
- Cloud Firestore (Native mode)
- Cloud Storage
- Cloud Messaging
- Cloud Functions (recommended for production)

**Environment Variables**:

All Firebase configuration must be stored in environment variables, never hardcoded:

| Variable | Description | Visibility |
|----------|-------------|------------|
| NEXT_PUBLIC_FIREBASE_API_KEY | Firebase Web API key | Client-side |
| NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN | Authentication domain | Client-side |
| NEXT_PUBLIC_FIREBASE_PROJECT_ID | Firebase project identifier | Client-side |
| NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET | Storage bucket name | Client-side |
| NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID | FCM sender ID | Client-side |
| NEXT_PUBLIC_FIREBASE_APP_ID | Firebase app identifier | Client-side |
| NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID | Analytics measurement ID | Client-side |
| FIREBASE_ADMIN_SDK_KEY | Service account JSON key | Server-side only |

**Configuration File Structure**:

```
.env.local (git-ignored, contains actual values)
.env.example (committed, contains placeholder keys for team reference)
```

The `.env.local` file must be added to `.gitignore` to prevent credential leakage.

### Service Initialization

**Client-Side Initialization**:
The Firebase app is initialized once in `/lib/firebase.ts` and exported as singleton instances:
- `auth`: Authentication service
- `db`: Firestore database
- `storage`: Cloud Storage service

**Error Handling on Initialization**:
If environment variables are missing or invalid:
- Log clear error message indicating which variable is undefined
- Prevent app initialization to avoid runtime errors
- Display user-friendly error in UI during development

### Firebase Emulator Setup (Development)

For local development without consuming production quota:

**Emulator Services**:
- Authentication Emulator (port 9099)
- Firestore Emulator (port 8080)
- Storage Emulator (port 9199)
- Functions Emulator (port 5001)

**Connection Configuration**:
When environment variable `NEXT_PUBLIC_USE_FIREBASE_EMULATOR === "true"`:
- Connect all Firebase services to localhost emulator ports
- Seed emulator with test data (sample users, chats, messages)
- Enable UI access to Emulator Suite (port 4000)

### Quota and Billing Considerations

**Firestore Costs**:
- Document reads: Listener initial snapshot + real-time updates
- Document writes: Message creation, status updates, profile changes
- Storage: Document size (minimal, text-based)

**Storage Costs**:
- Upload bandwidth: Media file uploads
- Download bandwidth: Media file retrieval
- Storage volume: Cumulative media files

**Optimization Strategies**:
- Implement pagination to minimize read operations
- Cache user profiles client-side to reduce duplicate reads
- Compress media before upload to reduce storage costs
- Set lifecycle policies to auto-delete old media files
- Monitor Firebase console for quota usage alerts
