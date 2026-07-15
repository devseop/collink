export const isVideoSource = (source?: string | null) => {
  if (!source) return false;
  if (/^data:video\//i.test(source)) return true;
  return /\.(mp4|webm|ogg|mov)(\?|#|$)/i.test(source);
};
