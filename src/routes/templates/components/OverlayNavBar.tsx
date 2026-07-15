import NavigationButton from '../../../components/NavigationButton';

import IconBackground from '../../../assets/icons/ic_background.svg?react';
import IconImage from '../../../assets/icons/ic_image_stroke.svg?react';
import IconSticker from '../../../assets/icons/ic_sticker_stroke.svg?react';
import IconText from '../../../assets/icons/ic_text_stroke.svg?react';

type OverlayNavBarProps = {
  isOverlayFocused: boolean;
  showBackgroundOptions: boolean;
  isEmptyState: boolean;
  profileMode?: boolean;
  onOpenBackgroundOptions: () => void;
  onTriggerOverlaySelect: () => void;
  onTriggerImageSelect?: () => void;
  onAddTextOverlay: () => void;
};

export default function OverlayNavBar({
  isOverlayFocused,
  showBackgroundOptions,
  isEmptyState,
  profileMode = false,
  onOpenBackgroundOptions,
  onTriggerOverlaySelect,
  onTriggerImageSelect,
  onAddTextOverlay,
}: OverlayNavBarProps) {
  if (isOverlayFocused || showBackgroundOptions || isEmptyState) return null;

  return (
    <div className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+2.5rem)] z-50 grid place-items-center">
      <div className={`flex w-fit rounded-xl bg-white shadow-lg ${profileMode ? 'gap-1 px-3' : 'gap-2 px-4'}`}>
        <NavigationButton onClick={onOpenBackgroundOptions} aria-label="배경 이미지 추가">
          {profileMode ? (
            <IconBackground className="w-6 h-6 text-[#222222]" aria-hidden />
          ) : (
            <IconImage className="w-6 h-6 text-[#222222]" aria-hidden />
          )}
          <span className="text-xs font-semibold text-[#222222] leading-none">배경</span>
        </NavigationButton>
        {profileMode && (
          <NavigationButton onClick={onTriggerImageSelect ?? onTriggerOverlaySelect} aria-label="이미지 업로드">
            <IconImage className="w-6 h-6 text-[#222222]" aria-hidden />
            <span className="text-xs font-semibold text-[#222222] leading-none">이미지</span>
          </NavigationButton>
        )}
        <NavigationButton onClick={onTriggerOverlaySelect} aria-label="스티커 추가">
          <IconSticker className="w-6 h-6 text-[#222222]" aria-hidden />
          <span className="text-xs font-semibold text-[#222222] leading-none">스티커</span>
        </NavigationButton>
        <NavigationButton onClick={() => onAddTextOverlay()} aria-label="텍스트 추가">
          <IconText className="w-[21px] h-[21px] text-[#222222] mt-[2px]" aria-hidden />
          <span className="text-xs font-semibold text-[#222222] leading-none mt-[2px]">텍스트</span>
        </NavigationButton>
      </div>
    </div>
  );
}
