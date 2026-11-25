export async function persistProfileImage(asset: { uri: string; base64?: string | null; mimeType?: string | null }) {
  return asset.base64 ? `data:${asset.mimeType || 'image/jpeg'};base64,${asset.base64}` : asset.uri;
}
