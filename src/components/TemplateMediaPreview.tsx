import { isVideoSource } from '../utils/media';

type TemplateMediaPreviewProps = {
  source?: string;
  alt?: string;
  className?: string;
  videoLabel?: string;
};

export function TemplateMediaPreview({
  source,
  alt = '',
  className = 'h-full w-full object-cover',
  videoLabel = '템플릿 비디오 미리보기',
}: TemplateMediaPreviewProps) {
  if (!source) return null;

  if (isVideoSource(source)) {
    return (
      <video
        src={source}
        className={className}
        autoPlay
        muted
        loop
        playsInline
        aria-label={videoLabel}
      />
    );
  }

  return <img src={source} alt={alt} className={className} draggable={false} />;
}
