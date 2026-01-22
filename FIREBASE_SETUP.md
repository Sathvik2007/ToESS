# 🔥 Firebase Setup Instructions for ToESS Website

## 📋 Prerequisites
1. A Google account
2. Node.js installed on your system
3. The ToESS project running locally

## 🚀 Step-by-Step Setup

### 1. Create Firebase Project
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Create a project" or "Add project"
3. Enter project name: `toess-journal`
4. Enable Google Analytics (optional)
5. Click "Create project"

### 2. Enable Authentication
1. In Firebase Console, go to "Authentication"
2. Click "Get started"
3. Go to "Sign-in method" tab
4. Enable "Email/Password" provider
5. Click "Save"

### 3. Create Firestore Database
1. Go to "Firestore Database"
2. Click "Create database"
3. Choose "Start in test mode" (for development)
4. Select a location (choose closest to your users)
5. Click "Done"

### 4. Enable Storage
1. Go to "Storage"
2. Click "Get started"
3. Choose "Start in test mode"
4. Select a location
5. Click "Done"

### 5. Get Firebase Configuration
1. Go to Project Settings (gear icon)
2. Scroll down to "Your apps"
3. Click "Web" icon (</>)
4. Register app with name: `toess-website`
5. Copy the Firebase configuration object

### 6. Update Firebase Config
Replace the placeholder config in `src/firebase.js` with your actual config:

```javascript
const firebaseConfig = {
  apiKey: "your-api-key",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project.appspot.com",
  messagingSenderId: "123456789",
  appId: "your-app-id"
};
```

### 7. Set Up Firestore Security Rules
Go to Firestore Database > Rules and replace with:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users can read/write their own user document
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    
    // Submissions - authors can read/write their own, editors can read all
    match /submissions/{submissionId} {
      allow read, write: if request.auth != null && 
        (resource.data.authorId == request.auth.uid || 
         get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role in ['editor', 'admin']);
    }
    
    // Reviews - editors and admins can read/write all
    match /reviews/{reviewId} {
      allow read, write: if request.auth != null && 
        get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role in ['editor', 'admin'];
    }
  }
}
```

### 8. Set Up Storage Security Rules
Go to Storage > Rules and replace with:

```javascript
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /submissions/{allPaths=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

## 🎯 Features Enabled

### ✅ Authentication
- User registration with email/password
- Role-based access (Author, Editor, Admin)
- User profile management
- Secure login/logout

### ✅ Data Storage
- **Users Collection**: User profiles with roles
- **Submissions Collection**: Manuscript submissions
- **Reviews Collection**: Review assignments and feedback

### ✅ File Storage
- Manuscript file uploads
- Secure file access
- Automatic file organization

### ✅ Real-time Features
- Live submission status updates
- Real-time review assignments
- Dynamic dashboard updates

## 🔧 Development vs Production

### Development Mode
- Test mode security rules (open access)
- Local development server
- Debug logging enabled

### Production Mode
- Strict security rules
- Production Firebase project
- Performance monitoring
- Error tracking

## 📱 Testing the Integration

1. **Start the development server**: `npm run dev`
2. **Create test accounts** with different roles
3. **Submit test manuscripts** and verify file uploads
4. **Test role-based access** (Author vs Editorial views)
5. **Verify real-time updates** in Firestore console

## 🚨 Important Notes

- **Never commit** your actual Firebase config to version control
- **Use environment variables** for production deployments
- **Set up proper security rules** before going live
- **Monitor usage** in Firebase Console
- **Backup your data** regularly

## 🆘 Troubleshooting

### Common Issues:
1. **Authentication errors**: Check if email/password provider is enabled
2. **Permission denied**: Verify Firestore security rules
3. **File upload fails**: Check Storage rules and file size limits
4. **Real-time updates not working**: Ensure proper Firestore listeners

### Debug Steps:
1. Check browser console for errors
2. Verify Firebase project configuration
3. Test with Firebase Console directly
4. Check network tab for failed requests

## 📞 Support

If you encounter issues:
1. Check Firebase Console for error logs
2. Review browser console for client-side errors
3. Verify all services are properly enabled
4. Test with a fresh Firebase project if needed

---

**🎉 Once configured, your ToESS website will have full backend functionality with real user authentication, data persistence, and file storage!**

