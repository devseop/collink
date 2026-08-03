import { useEffect, useState } from 'react';
import BottomSheet from '../../../components/BottomSheet';
import { isVideoSource } from '../../../utils/media';
import IconImage from '../../../assets/icons/ic_image_stroke.svg?react';
import IconEdit from '../../../assets/icons/ic_edit_stroke.svg?react';
import MediaUploadSheet from './MediaUploadSheet';

type BackgroundMode = 'fill' | 'image' | 'video';

type BackgroundOptionsModalProps = {
  showBackgroundOptions: boolean;
  setShowBackgroundOptions: (value: boolean) => void;
  setBackgroundOptionsSource: (value: 'empty' | 'navbar' | null) => void;
  previewImage: string | null;
  colorPickerValue: string;
  handleSelectColor: (color: string) => void;
  selectBackgroundFile: (file: File) => void;
};

export default function BackgroundOptionsModal({
  showBackgroundOptions,
  setShowBackgroundOptions,
  setBackgroundOptionsSource,
  previewImage,
  colorPickerValue,
  handleSelectColor,
  selectBackgroundFile,
}: BackgroundOptionsModalProps) {
  const [mode, setMode] = useState<BackgroundMode>('fill');
  const [uploadMode, setUploadMode] = useState<'image' | 'video' | null>(null);
  const currentMediaMode: BackgroundMode = previewImage
    ? isVideoSource(previewImage)
      ? 'video'
      : 'image'
    : 'fill';
  const color = colorPickerValue || '#ECEEF1';

  useEffect(() => {
    if (!showBackgroundOptions) return;
    setMode(currentMediaMode);
    setUploadMode(null);
  }, [currentMediaMode, showBackgroundOptions]);

  const selectMode = (nextMode: BackgroundMode) => {
    setMode(nextMode);
    if (nextMode === 'fill') {
      handleSelectColor(color === '#FFFFFF' ? '#ECEEF1' : color);
      return;
    }
    if (!previewImage || currentMediaMode !== nextMode) {
      setUploadMode(nextMode);
    }
  };

  return (
    <>
      <BottomSheet
        isOpen={showBackgroundOptions}
        onOpenChange={(isOpen) => {
          setShowBackgroundOptions(isOpen);
          if (!isOpen) setBackgroundOptionsSource(null);
        }}
        title="배경"
        showCloseButton
        contentClassName="px-4 pb-8 pt-4"
      >
        <div className="grid grid-cols-3 gap-4">
          {(['fill', 'image', 'video'] as const).map((item) => {
            const selected = mode === item;
            const showsPreview = previewImage && currentMediaMode === item && item !== 'fill';
            return (
              <button key={item} type="button" className="text-center" onClick={() => selectMode(item)}>
                <span
                  className={`relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-[14px] bg-[#F0F0F0] ${
                    selected ? 'border-2 border-[#111111]' : 'border border-transparent'
                  }`}
                >
                  {showsPreview ? (
                    item === 'video' ? (
                      <video src={previewImage} muted playsInline className="h-full w-full object-cover" />
                    ) : (
                      <img src={previewImage} alt="" className="h-full w-full object-cover" />
                    )
                  ) : (
                    <IconImage className="h-[58px] w-[58px] opacity-20" aria-hidden />
                  )}
                </span>
                <span className="mt-2 block text-[14px] font-medium text-[#111111]">
                  {item === 'fill' ? '채우기' : item === 'image' ? '이미지' : '비디오'}
                </span>
              </button>
            );
          })}
        </div>

        {mode === 'fill' ? (
          <div className="mt-[48px] flex items-center justify-between">
            <p className="text-[14px] font-bold text-[#111111]">배경색</p>
            <label className="relative flex h-11 items-center gap-2 rounded-2xl border border-[#E2E2E2] px-3">
              <span className="h-6 w-6 rounded-lg border border-[#D6D6D6]" style={{ backgroundColor: color }} />
              <span className="text-[13px] font-medium uppercase text-[#111111]">{color}</span>
              <input
                type="color"
                value={color}
                onChange={(event) => handleSelectColor(event.target.value)}
                className="absolute inset-0 cursor-pointer opacity-0"
                aria-label="배경색 선택"
              />
            </label>
          </div>
        ) : (
          <div className="mt-[48px] flex items-center justify-between">
            <p className="text-[14px] font-bold text-[#111111]">배경 {mode === 'image' ? '이미지' : '비디오'}</p>
            {previewImage && currentMediaMode === mode ? (
              <button
                type="button"
                onClick={() => setUploadMode(mode)}
                className="relative h-16 w-16 overflow-hidden rounded-[14px] border border-[#E3E3E3]"
                aria-label={`배경 ${mode === 'image' ? '이미지' : '비디오'} 변경`}
              >
                {mode === 'video' ? (
                  <video src={previewImage} muted playsInline className="h-full w-full object-cover" />
                ) : (
                  <img src={previewImage} alt="" className="h-full w-full object-cover" />
                )}
                <span className="absolute bottom-0 right-0 flex h-8 w-8 items-center justify-center rounded-full bg-white shadow">
                  <IconEdit className="h-4 w-4" aria-hidden />
                </span>
              </button>
            ) : (
              <button type="button" className="text-sm font-semibold underline" onClick={() => setUploadMode(mode)}>
                업로드
              </button>
            )}
          </div>
        )}
      </BottomSheet>

      <MediaUploadSheet
        isOpen={Boolean(uploadMode)}
        title={uploadMode === 'video' ? '비디오 선택하기' : '이미지 선택하기'}
        accept={uploadMode === 'video' ? 'video/mp4,video/webm,video/quicktime' : 'image/*'}
        onOpenChange={(isOpen) => {
          if (!isOpen) setUploadMode(null);
        }}
        onSelectFile={(file) => {
          selectBackgroundFile(file);
          setMode(uploadMode ?? 'image');
        }}
      />
    </>
  );
}
