const CLOUD_NAME = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined;
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined;

/**
 * Uploads an audio Blob to Cloudinary's free tier using an UNSIGNED upload
 * preset (no backend/API secret needed — safe to call directly from the
 * browser, same as the old Firebase Storage call this replaces).
 *
 * Setup (one-time, in the Cloudinary dashboard):
 *   1. Settings -> Upload -> Upload presets -> Add upload preset
 *   2. Signing Mode: "Unsigned"
 *   3. Save, then copy the preset name + your Cloud name (top-left of dashboard)
 *   4. Put them in .env as VITE_CLOUDINARY_CLOUD_NAME / VITE_CLOUDINARY_UPLOAD_PRESET
 *
 * Cloudinary stores audio under its "video" resource type — this is normal
 * and expected, not a mistake.
 */
export async function uploadAudioToCloudinary(
  blob: Blob,
  folder: string,
  fileNameHint: string
): Promise<string> {
  if (!CLOUD_NAME || !UPLOAD_PRESET) {
    throw new Error(
      "Cloudinary isn't configured yet. Add VITE_CLOUDINARY_CLOUD_NAME and " +
        "VITE_CLOUDINARY_UPLOAD_PRESET to your .env file (see src/lib/cloudinary.ts)."
    );
  }

  const form = new FormData();
  form.append("file", blob, `${fileNameHint}.webm`);
  form.append("upload_preset", UPLOAD_PRESET);
  form.append("folder", folder);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/video/upload`, {
    method: "POST",
    body: form,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`Cloudinary upload failed (${res.status}): ${text}`);
  }

  const data = (await res.json()) as { secure_url: string };
  return data.secure_url;
}
