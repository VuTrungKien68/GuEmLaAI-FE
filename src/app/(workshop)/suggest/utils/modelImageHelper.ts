import { API } from "../../../lib/api";

type ProfileResponse = {
  modelPicture?: string | null;
  modelPictureUrl?: string | null;
};

/**
 * Fetches the authenticated user's model image URL.
 * Prefers the pre-signed URL that comes with the profile response and
 * falls back to generating a new one if we only have the file name.
 */
export async function fetchModelImageUrl(token: string | null): Promise<string> {
  if (!token) {
    throw new Error("Please sign in again to access your model picture.");
  }

  const profileRes = await fetch(API.ENDPOINTS.USER.GET_PROFILE, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!profileRes.ok) {
    throw new Error("Unable to load your profile. Please refresh and try again.");
  }

  const profile: ProfileResponse = await profileRes.json();
  let modelImageUrl = profile.modelPictureUrl ?? undefined;

  if (!modelImageUrl && profile.modelPicture) {
    const presignedRes = await fetch(
      `${API.ENDPOINTS.WASABI.GET_PRESIGNED_URL(profile.modelPicture)}?folder=model_pictures`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (!presignedRes.ok) {
      throw new Error("Failed to load model picture. Please re-upload it and try again.");
    }

    const data = await presignedRes.json();
    modelImageUrl = data.url;
  }

  if (!modelImageUrl) {
    throw new Error("No model picture found. Please upload one before using try-on.");
  }

  return modelImageUrl;
}
