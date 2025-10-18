# NovaChat Deployment Guide

## Table of Contents
1. [Prerequisites](#prerequisites)
2. [Firebase Setup](#firebase-setup)
3. [Environment Configuration](#environment-configuration)
4. [Firebase Admin SDK Setup](#firebase-admin-sdk-setup)
5. [Deploy Security Rules](#deploy-security-rules)
6. [Deploy to Vercel](#deploy-to-vercel)
7. [Deploy to Firebase Hosting](#deploy-to-firebase-hosting)
8. [Cloud Functions (Optional)](#cloud-functions-optional)
9. [Testing](#testing)
10. [Troubleshooting](#troubleshooting)

---

## Prerequisites

Before deploying NovaChat, ensure you have:

- Node.js 18+ installed
- pnpm package manager
- Firebase account
- Vercel account (optional, for hosting)
- Git installed

---

## Firebase Setup

### 1. Create Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Add project"
3. Enter project name: `novachat` (or your choice)
4. Enable Google Analytics (optional)
5. Create project

### 2. Enable Authentication

1. In Firebase Console, go to **Authentication**
2. Click "Get started"
3. Enable sign-in methods:
   - Email/Password ✓
   - Google (optional) ✓
   - Phone (optional) ✓

### 3. Create Firestore Database

1. Go to **Firestore Database**
2. Click "Create database"
3. Start in **production mode**
4. Choose location (closest to your users)
5. Click "Enable"

### 4. Set Up Cloud Storage

1. Go to **Storage**
2. Click "Get started"
3. Start in **production mode**
4. Choose location (same as Firestore)
5. Click "Done"

### 5. Enable Cloud Messaging

1. Go to **Cloud Messaging**
2. Click "Get started"
3. Generate VAPID key for web push notifications
4. Save the VAPID key

### 6. Get Firebase Configuration

1. Go to **Project Settings** (gear icon)
2. Scroll to "Your apps"
3. Click web icon (</>) to add web app
4. Register app with nickname "NovaChat Web"
5. Copy the Firebase configuration object

---

## Environment Configuration

### 1. Create Environment Files

Create `.env.local` in the project root:

```bash
# Copy from .env.example
cp .env.example .env.local
```

### 2. Add Firebase Configuration

Edit `.env.local` with your Firebase config:

```env
# Firebase Configuration
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=novachat-xxxxx.firebaseapp.com
NEXT_PUBLIC_FIREBASE_DATABASE_URL=https://novachat-xxxxx.firebaseio.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=novachat-xxxxx
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=novachat-xxxxx.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789012
NEXT_PUBLIC_FIREBASE_APP_ID=1:123456789012:web:xxxxxxxxxxxxx
NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID=G-XXXXXXXXXX

# Firebase Cloud Messaging
NEXT_PUBLIC_FIREBASE_VAPID_KEY=Bxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx

# App Configuration
NEXT_PUBLIC_APP_URL=http://localhost:3000
NODE_ENV=development
```

---

## Firebase Admin SDK Setup

### 1. Generate Service Account Key

1. Go to **Project Settings** → **Service accounts**
2. Click "Generate new private key"
3. Save the JSON file securely (DO NOT commit to Git)

### 2. Add Admin Credentials to Environment

Add to `.env.local`:

```env
# Firebase Admin SDK
FIREBASE_ADMIN_PROJECT_ID=novachat-xxxxx
FIREBASE_ADMIN_CLIENT_EMAIL=firebase-adminsdk-xxxxx@novachat-xxxxx.iam.gserviceaccount.com
FIREBASE_ADMIN_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSjAgEAAoIBAQC...\n-----END PRIVATE KEY-----\n"
```

**Important:** The private key must be in quotes and preserve newlines as `\n`

---

## Deploy Security Rules

### 1. Install Firebase CLI

```bash
npm install -g firebase-tools
```

### 2. Login to Firebase

```bash
firebase login
```

### 3. Initialize Firebase

```bash
firebase init
```

Select:
- ✓ Firestore
- ✓ Storage
- ✓ Hosting (optional)

Choose:
- Existing project: `novachat-xxxxx`
- Firestore rules file: `firestore.rules`
- Storage rules file: `storage.rules`

### 4. Deploy Rules

```bash
# Deploy Firestore rules
firebase deploy --only firestore:rules

# Deploy Storage rules
firebase deploy --only storage:rules
```

### 5. Verify Rules

Go to Firebase Console and verify rules are updated:
- Firestore: Check "Rules" tab
- Storage: Check "Rules" tab

---

## Deploy to Vercel

### 1. Install Vercel CLI

```bash
npm install -g vercel
```

### 2. Build the Application

```bash
pnpm install
pnpm build
```

### 3. Deploy to Vercel

```bash
vercel
```

Follow prompts:
- Set up project? Yes
- Link to existing project? No
- Project name: `novachat`
- Directory: `./`
- Override settings? No

### 4. Add Environment Variables

In Vercel Dashboard:
1. Go to project settings
2. Navigate to "Environment Variables"
3. Add all variables from `.env.local`
4. Save and redeploy

### 5. Deploy Production

```bash
vercel --prod
```

---

## Deploy to Firebase Hosting

### 1. Build Application

```bash
pnpm build
```

### 2. Configure Firebase Hosting

Edit `firebase.json`:

```json
{
  "hosting": {
    "public": "out",
    "ignore": [
      "firebase.json",
      "**/.*",
      "**/node_modules/**"
    ],
    "rewrites": [
      {
        "source": "**",
        "destination": "/index.html"
      }
    ]
  }
}
```

### 3. Export Static Build (if using static export)

Add to `next.config.mjs`:

```javascript
const nextConfig = {
  output: 'export',
  images: {
    unoptimized: true,
  },
};
```

Build:
```bash
pnpm build
```

### 4. Deploy

```bash
firebase deploy --only hosting
```

**Note:** Firebase Hosting doesn't support Next.js API routes. Use Vercel or Cloud Functions for API routes.

---

## Cloud Functions (Optional)

For advanced features like scheduled tasks, deploy Cloud Functions:

### 1. Initialize Functions

```bash
firebase init functions
```

### 2. Create Functions

Create `functions/src/index.ts`:

```typescript
import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

admin.initializeApp();

// Auto-update user status on disconnect
export const updateUserStatusOnDisconnect = functions.https.onCall(async (data, context) => {
  const uid = context.auth?.uid;
  if (!uid) throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
  
  await admin.firestore().collection('users').doc(uid).update({
    status: 'offline',
    lastSeen: admin.firestore.FieldValue.serverTimestamp(),
  });
  
  return { success: true };
});

// Send notification on new message
export const onMessageCreated = functions.firestore
  .document('messages/{messageId}')
  .onCreate(async (snap, context) => {
    const message = snap.data();
    const chatId = message.chatId;
    
    // Get chat members
    const chatDoc = await admin.firestore().collection('chats').doc(chatId).get();
    const members = chatDoc.data()?.members || [];
    
    // Send notifications to all members except sender
    const recipients = members.filter((m: string) => m !== message.senderId);
    
    for (const recipientId of recipients) {
      const userDoc = await admin.firestore().collection('users').doc(recipientId).get();
      const token = userDoc.data()?.token;
      
      if (token) {
        await admin.messaging().send({
          token,
          notification: {
            title: message.senderName,
            body: message.text || '[Media]',
          },
          data: {
            chatId,
            messageId: snap.id,
          },
        });
      }
    }
  });
```

### 3. Deploy Functions

```bash
firebase deploy --only functions
```

---

## Testing

### 1. Local Development

```bash
# Start development server
pnpm dev

# Open browser
# http://localhost:3000
```

### 2. Test Authentication

1. Go to signup page
2. Create test account
3. Verify user appears in Firebase Console → Authentication

### 3. Test Chat

1. Create second test user
2. Create chat between users
3. Send messages
4. Verify in Firestore Console

### 4. Test Notifications

1. Register FCM token
2. Send test notification
3. Verify notification received

### 5. Test Media Upload

1. Upload profile photo
2. Send image in chat
3. Verify in Storage Console

---

## Troubleshooting

### Issue: "Permission denied" errors

**Solution:**
- Check Firestore and Storage rules are deployed
- Verify user is authenticated
- Check token is valid

### Issue: "Module not found" errors

**Solution:**
```bash
rm -rf node_modules pnpm-lock.yaml
pnpm install
```

### Issue: Build fails on Vercel

**Solution:**
- Check all environment variables are set
- Verify build command: `pnpm build`
- Check Node.js version (use 18.x)

### Issue: Firebase Admin not working

**Solution:**
- Verify service account key is correct
- Check private key formatting (preserve newlines)
- Ensure environment variables are set in Vercel

### Issue: Notifications not working

**Solution:**
- Verify VAPID key is correct
- Check FCM token is saved in user document
- Ensure Cloud Messaging is enabled
- Test with Firebase Console → Cloud Messaging

### Issue: Real-time updates not working

**Solution:**
- Check Firestore rules allow read access
- Verify listener setup is correct
- Check browser console for errors

---

## Production Checklist

Before going to production:

- [ ] All environment variables set in production
- [ ] Firestore security rules deployed
- [ ] Storage security rules deployed
- [ ] Firebase indexes created (if needed)
- [ ] Rate limiting implemented
- [ ] Error logging configured
- [ ] Analytics enabled
- [ ] Backup strategy in place
- [ ] Monitoring alerts set up
- [ ] Terms of Service added
- [ ] Privacy Policy added
- [ ] SSL certificate configured
- [ ] Domain connected
- [ ] Load testing completed
- [ ] Security audit performed

---

## Monitoring & Maintenance

### Firebase Console Monitoring

- **Authentication:** Monitor user sign-ups and logins
- **Firestore:** Check read/write operations
- **Storage:** Monitor file uploads and storage usage
- **Cloud Messaging:** Track notification delivery

### Performance Monitoring

Enable Firebase Performance Monitoring:
```bash
firebase init performance
```

### Crashlytics (Optional)

For crash reporting, enable Firebase Crashlytics

### Regular Maintenance

- Monitor Firebase quota and billing
- Review security rules regularly
- Update dependencies monthly
- Back up Firestore data weekly
- Clean up unused media files
- Review and optimize indexes

---

## Scaling Considerations

### Database Optimization

- Create composite indexes for complex queries
- Denormalize data where appropriate
- Implement pagination for large datasets
- Use batched writes for bulk operations

### Storage Optimization

- Compress images before upload
- Set up lifecycle policies to delete old files
- Use CDN for static assets

### Cost Optimization

- Monitor Firebase billing
- Set budget alerts
- Optimize query patterns
- Cache frequently accessed data
- Use Cloud Functions sparingly

---

## Support Resources

- [Firebase Documentation](https://firebase.google.com/docs)
- [Next.js Documentation](https://nextjs.org/docs)
- [Vercel Documentation](https://vercel.com/docs)
- [Firebase Support](https://firebase.google.com/support)

---

## License

[Your License Here]

---

**Congratulations! Your NovaChat application is now deployed and ready for production use! 🎉**
