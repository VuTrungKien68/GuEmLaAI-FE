/**
 * Utility to convert Wasabi S3 URLs to proxy URLs
 * This helps bypass CORS issues during development
 */

export const getProxiedImageUrl = (imageUrl: string): string => {
  // If it's a Wasabi URL, convert it to use our proxy
  if (imageUrl.includes('wasabisys.com')) {
    const encodedUrl = encodeURIComponent(imageUrl);
    return `/api/proxy-image?url=${encodedUrl}`;
  }
  
  // Return original URL if not from Wasabi
  return imageUrl;
};

/**
 * Check if an image URL is from Wasabi
 */
export const isWasabiUrl = (imageUrl: string): boolean => {
  return imageUrl.includes('wasabisys.com');
};
