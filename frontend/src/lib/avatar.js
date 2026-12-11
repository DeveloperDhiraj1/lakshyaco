export const DEFAULT_AVATAR = '/images/default-avatar.svg';

export const getAvatarSrc = (src) => (
  typeof src === 'string' && src.trim() && !src.includes('mock-cloud')
    ? src
    : DEFAULT_AVATAR
);

export const handleAvatarError = (event) => {
  event.currentTarget.onerror = null;
  event.currentTarget.src = DEFAULT_AVATAR;
};
