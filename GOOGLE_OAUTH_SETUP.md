# Google OAuth Setup Guide

## 1. Google Cloud Console Setup

### Step 1: Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the Google+ API and Google OAuth2 API

### Step 2: Configure OAuth Consent Screen

1. Navigate to "APIs & Services" > "OAuth consent screen"
2. Choose "External" user type
3. Fill in required information:
   - App name: Your app name
   - User support email: Your email
   - Developer contact: Your email
4. Add scopes: `email`, `profile`, `openid`

### Step 3: Create OAuth 2.0 Credentials

1. Go to "APIs & Services" > "Credentials"
2. Click "Create Credentials" > "OAuth 2.0 Client ID"
3. Choose "Web application"
4. Add authorized redirect URIs:
   - For development: `http://localhost:3000/api/auth/google/callback`
   - For production: `https://yourdomain.com/api/auth/google/callback`
5. Copy the Client ID and Client Secret

## 2. Environment Configuration

### Step 1: Create .env.local file

Copy `.env.example` to `.env.local` and fill in your Google OAuth credentials:

```bash
cp .env.example .env.local
```

### Step 2: Add your Google OAuth credentials

```
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your_actual_client_id
GOOGLE_CLIENT_SECRET=your_actual_client_secret
NEXT_PUBLIC_GOOGLE_REDIRECT_URI=http://localhost:3000/api/auth/google/callback
```

## 3. Implementation Status

### ✅ What's Done:

- Google OAuth button in LoginForm
- Google OAuth service in auth library
- API route for OAuth callback (placeholder)
- Environment configuration template
- Error handling and loading states

### 🚧 TODO (Next Steps):

1. **Backend Integration**: Implement actual OAuth token exchange
2. **User Management**: Create/authenticate users in your database
3. **Session Management**: Set up JWT tokens or session cookies
4. **Error Handling**: Implement proper error messages for users
5. **Security**: Add CSRF protection and state verification

## 4. Testing

1. Set up Google OAuth credentials
2. Add them to `.env.local`
3. Restart your development server
4. Visit `/login` and click "Continue with Google"
5. You should be redirected to Google's consent screen

## 5. Security Considerations

- Always use HTTPS in production
- Implement proper state verification to prevent CSRF attacks
- Validate and sanitize all user data from Google
- Use secure session storage (httpOnly cookies)
- Implement proper error handling without exposing sensitive information

## 6. Alternative: NextAuth.js

For a more complete solution, consider using [NextAuth.js](https://next-auth.js.org/):

```bash
npm install next-auth @next-auth/prisma-adapter
```

NextAuth.js provides:

- Built-in Google OAuth provider
- Session management
- CSRF protection
- Multiple database adapters
- TypeScript support
