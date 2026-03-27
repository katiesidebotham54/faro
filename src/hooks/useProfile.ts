import { useEffect, useCallback } from 'react';
import { useAuthStore } from '@/store/authStore';
import { useProfileStore } from '@/store/profileStore';
import { fetchProfile, upsertProfile, uploadAvatar } from '@/services/profileService';
import { UserProfile } from '@/types';

export const useProfile = () => {
  const { user } = useAuthStore();
  const { profile, profileLoading, setProfile, setProfileLoading, patchProfile } = useProfileStore();

  useEffect(() => {
    if (!user?.id || user.id === 'guest') return;
    if (profile?.id === user.id) return;

    setProfileLoading(true);
    fetchProfile(user.id)
      .then((p) => setProfile(p))
      .finally(() => setProfileLoading(false));
  }, [user?.id]);

  const saveProfile = useCallback(async (
    updates: Partial<Omit<UserProfile, 'id' | 'updatedAt'>>,
  ): Promise<string | null> => {
    if (!user?.id) return 'Not signed in';
    const { profile: updated, error } = await upsertProfile(user.id, updates);
    if (error) return error;
    if (updated) setProfile(updated);
    return null;
  }, [user?.id, setProfile]);

  const updateAvatar = useCallback(async (imageUri: string): Promise<string | null> => {
    if (!user?.id) return 'Not signed in';
    try {
      const url = await uploadAvatar(user.id, imageUri);
      const { profile: updated, error } = await upsertProfile(user.id, { avatarUrl: url });
      if (error) return error;
      if (updated) setProfile(updated);
      return null;
    } catch (e: any) {
      return e?.message ?? 'Upload failed';
    }
  }, [user?.id, setProfile]);

  return { profile, profileLoading, saveProfile, updateAvatar, patchProfile };
};
