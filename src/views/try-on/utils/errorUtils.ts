/**
 * Error handling utilities for Try-On feature
 */

export const getFriendlyErrorMessage = (error: unknown, context: string): string => {
  let rawMessage = 'An unknown error occurred.'

  if (error instanceof Error) {
    rawMessage = error.message
  } else if (typeof error === 'string') {
    rawMessage = error
  } else if (error) {
    rawMessage = String(error)
  }

  try {
    const parsed = JSON.parse(rawMessage)

    if (parsed?.error?.message) {
      rawMessage = parsed.error.message
    }
  } catch {
    // Not JSON - ignore
  }

  if (rawMessage.includes('Unsupported MIME type')) {
    try {
      const parsed = JSON.parse(rawMessage)
      const nested = parsed?.error?.message

      if (nested && nested.includes('Unsupported MIME type')) {
        const mimeType = nested.split(': ')[1] || 'unsupported'

        return `${context}. File type '${mimeType}' is not supported. Please use PNG, JPEG, or WEBP images.`
      }
    } catch {
      // Not JSON but string indicates unsupported type
    }

    return `${context}. Unsupported file format. Please upload PNG, JPEG, or WEBP images.`
  }

  if (rawMessage.toLowerCase().includes('rpc failed') || rawMessage.toLowerCase().includes('xhr error')) {
    return `${context}. A network error occurred. Please check your connection and try again.`
  }

  return `${context}. ${rawMessage}`
}

