import { File, Paths } from 'expo-file-system';

export async function persistProfileImage(asset: { uri: string }) {
  const destination = new File(Paths.document, 'profile-avatar.jpg');
  if (destination.exists) destination.delete();
  await new File(asset.uri).copy(destination);
  return destination.uri;
}
