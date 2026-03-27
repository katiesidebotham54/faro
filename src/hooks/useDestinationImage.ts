import { useState, useEffect } from 'react';
import { fetchDestinationImage, fetchActivityImage } from '@/services/imageService';

export const useDestinationImage = (destination: string | null | undefined): string | null => {
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!destination) return;
    fetchDestinationImage(destination).then(url => setImageUrl(url));
  }, [destination]);

  return imageUrl;
};

export const useActivityImage = (activityName: string, destination: string): string | null => {
  const [imageUrl, setImageUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!activityName || !destination) return;
    fetchActivityImage(activityName, destination).then(url => setImageUrl(url));
  }, [activityName, destination]);

  return imageUrl;
};
