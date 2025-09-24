import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const code = searchParams.get('code');
  const error = searchParams.get('error');

  if (error) {
    // Handle OAuth error
    return NextResponse.redirect(new URL('/login?error=oauth_error', request.url));
  }

  if (!code) {
    return NextResponse.redirect(new URL('/login?error=no_code', request.url));
  }

  try {
    // TODO: Exchange code for access token
    // TODO: Get user info from Google
    // TODO: Create or authenticate user in your system
    // TODO: Set authentication cookies/JWT

    console.log('Google OAuth code received:', code);
    
    // For now, redirect to dashboard
    // In production, you'd handle the OAuth flow here
    return NextResponse.redirect(new URL('/?google_login=success', request.url));
    
  } catch (error) {
    console.error('Google OAuth error:', error);
    return NextResponse.redirect(new URL('/login?error=oauth_failed', request.url));
  }
}