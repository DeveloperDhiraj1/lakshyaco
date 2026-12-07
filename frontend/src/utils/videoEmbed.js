// Parses a lesson's videoUrl and returns the right embed strategy.
// - YouTube (watch, youtu.be, shorts, embed) → <iframe> on youtube.com/embed/
// - Google Drive file links → <iframe> on /preview
// - Vimeo → <iframe> on player.vimeo.com
// - Direct file (mp4, webm, mov, m3u8) → native <video>
// - Anything else falls back to iframe so it at least renders.
export function parseVideoSource(url) {
  if (!url || typeof url !== 'string') {
    return { type: 'none', src: '', provider: null };
  }
  const trimmed = url.trim();

  // YouTube — covers desktop, m.youtube.com, youtu.be, shorts, embed, /v/, ?v= with extra params
  const ytMatch = trimmed.match(
    /(?:(?:www\.|m\.)?youtube\.com\/(?:watch\?(?:[^&]+&)*v=|embed\/|shorts\/|v\/|live\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (ytMatch) {
    const id = ytMatch[1];
    return {
      type: 'iframe',
      provider: 'youtube',
      src: `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1&playsinline=1`
    };
  }

  // Google Drive — `/file/d/FILE_ID/...`, `?id=FILE_ID`, or drive.usercontent.google.com
  const driveFile = trimmed.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);
  if (driveFile) {
    return {
      type: 'iframe',
      provider: 'drive',
      src: `https://drive.google.com/file/d/${driveFile[1]}/preview`
    };
  }
  const driveOpen = trimmed.match(/drive\.google\.com\/(?:open|uc)\?(?:[^&]+&)*id=([a-zA-Z0-9_-]+)/);
  if (driveOpen) {
    return {
      type: 'iframe',
      provider: 'drive',
      src: `https://drive.google.com/file/d/${driveOpen[1]}/preview`
    };
  }
  const driveUserContent = trimmed.match(/drive\.usercontent\.google\.com\/(?:download|u\/\d+\/uc)\?(?:[^&]+&)*id=([a-zA-Z0-9_-]+)/);
  if (driveUserContent) {
    return {
      type: 'iframe',
      provider: 'drive',
      src: `https://drive.google.com/file/d/${driveUserContent[1]}/preview`
    };
  }

  // Vimeo
  const vimeoMatch = trimmed.match(/vimeo\.com\/(?:video\/|channels\/[\w-]+\/|groups\/[\w-]+\/videos\/)?(\d+)/);
  if (vimeoMatch) {
    return {
      type: 'iframe',
      provider: 'vimeo',
      src: `https://player.vimeo.com/video/${vimeoMatch[1]}`
    };
  }

  // Loom
  const loomMatch = trimmed.match(/loom\.com\/(?:share|embed)\/([a-zA-Z0-9]+)/);
  if (loomMatch) {
    return {
      type: 'iframe',
      provider: 'loom',
      src: `https://www.loom.com/embed/${loomMatch[1]}`
    };
  }

  // Direct file → native HTML5 video can play this
  if (/\.(mp4|webm|ogg|mov|m3u8)(\?.*)?$/i.test(trimmed)) {
    return { type: 'video', provider: 'file', src: trimmed };
  }

  // Unknown — try iframe as a last resort; it's safer than a broken <video>.
  return { type: 'iframe', provider: 'unknown', src: trimmed };
}
