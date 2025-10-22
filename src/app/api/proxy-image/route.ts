import { NextRequest, NextResponse } from 'next/server';

/**
 * Proxy endpoint to fetch images from Wasabi S3 and bypass CORS
 * This allows the frontend to load images that don't have CORS headers
 */
export async function GET(request: NextRequest) {
  try {
    // Get the image URL from query parameter
    const searchParams = request.nextUrl.searchParams;
    const imageUrl = searchParams.get('url');

    if (!imageUrl) {
      return NextResponse.json(
        { error: 'Missing image URL parameter' },
        { status: 400 }
      );
    }

    // Validate that it's a Wasabi URL (security check)
    if (!imageUrl.includes('wasabisys.com')) {
      return NextResponse.json(
        { error: 'Invalid image URL. Only Wasabi S3 URLs are allowed.' },
        { status: 403 }
      );
    }

    // Fetch the image from Wasabi with timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

    const imageResponse = await fetch(imageUrl, {
      signal: controller.signal,
    }).finally(() => clearTimeout(timeoutId));

    if (!imageResponse.ok) {
      return NextResponse.json(
        { error: 'Failed to fetch image from Wasabi' },
        { status: imageResponse.status }
      );
    }

    // Get the image data
    const imageBuffer = await imageResponse.arrayBuffer();
    const contentType = imageResponse.headers.get('content-type') || 'image/webp';

    // Check size limit (10MB for most serverless platforms)
    const sizeInMB = imageBuffer.byteLength / (1024 * 1024);
    if (sizeInMB > 10) {
      return NextResponse.json(
        { error: 'Image too large (max 10MB)' },
        { status: 413 }
      );
    }

    // Return the image with proper CORS headers
    return new NextResponse(imageBuffer, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=3600, s-maxage=86400', // Browser: 1h, CDN: 24h
        'Access-Control-Allow-Origin': '*', // Allow from any origin
        'Access-Control-Allow-Methods': 'GET',
        'Access-Control-Allow-Headers': 'Content-Type',
        'CDN-Cache-Control': 'max-age=86400', // CDN caching for 24 hours
      },
    });
  } catch (error) {
    console.error('Error proxying image:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Handle OPTIONS request for CORS preflight
export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}
