export type LocalUser = { name: string; identifier: string; avatarUri?: string | null };
export type LocalCredential = LocalUser & { password: string };
