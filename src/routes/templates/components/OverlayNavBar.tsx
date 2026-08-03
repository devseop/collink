import NavigationButton from '../../../components/NavigationButton';

import IconBackground from '../../../assets/icons/ic_background.svg?react';
import IconImage from '../../../assets/icons/ic_image_stroke.svg?react';
import IconSticker from '../../../assets/icons/ic_sticker_stroke.svg?react';
import IconText from '../../../assets/icons/ic_text_stroke.svg?react';
import IconLink from '../../../assets/icons/ic_link_stroke_black.svg?react';
import IconTemplate from '../../../assets/icons/ic_template_filled.svg?react';
import IconMotion from '../../../assets/icons/ic_motion_stroke.svg?react';

type OverlayNavBarProps = {
  isOverlayFocused: boolean;
  showBackgroundOptions: boolean;
  isEmptyState: boolean;
  profileMode?: boolean;
  profileEditorMode?: 'home' | 'decorate';
  onOpenBackgroundOptions: () => void;
  onTriggerOverlaySelect: () => void;
  onTriggerImageSelect?: () => void;
  onAddTextOverlay: () => void;
  onOpenProfileLinks?: () => void;
  onOpenPreview?: () => void;
  onEnterDecorate?: () => void;
  onOpenTemplates?: () => void;
  onOpenMotionOptions?: () => void;
};

export default function OverlayNavBar({
  isOverlayFocused,
  showBackgroundOptions,
  isEmptyState,
  profileMode = false,
  profileEditorMode = 'decorate',
  onOpenBackgroundOptions,
  onTriggerOverlaySelect,
  onTriggerImageSelect,
  onAddTextOverlay,
  onOpenProfileLinks,
  onOpenPreview,
  onEnterDecorate,
  onOpenTemplates,
  onOpenMotionOptions,
}: OverlayNavBarProps) {
  if (isOverlayFocused || showBackgroundOptions || (isEmptyState && !profileMode)) return null;

  if (profileMode && profileEditorMode === 'home') {
    return (
      <div className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+23px)] z-50 grid place-items-center">
        <div className="flex w-fit items-center rounded-2xl bg-white px-5 py-3 shadow-[0_3px_16px_rgba(0,0,0,0.18)]">
          <button type="button" className="flex w-[68px] flex-col items-center gap-1 outline-none" onClick={onOpenProfileLinks}>
            <IconLink className="h-6 w-6 text-[#111111]" aria-hidden />
            <span className="text-[12px] font-bold leading-none text-[#111111]">링크</span>
          </button>
          <button type="button" className="flex w-[68px] flex-col items-center gap-1 outline-none" onClick={onOpenPreview}>
            <IconTemplate className="h-6 w-6 text-[#111111]" aria-hidden />
            <span className="text-[12px] font-bold leading-none text-[#111111]">미리보기</span>
          </button>
          <button type="button" className="flex w-[68px] flex-col items-center gap-1 outline-none" onClick={onEnterDecorate}>
            <IconMotion className="h-6 w-6 text-[#111111]" aria-hidden />
            <span className="text-[12px] font-bold leading-none text-[#111111]">꾸미기</span>
          </button>
        </div>
      </div>
    );
  }

  if (profileMode) {
    return (
      <div className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+23px)] z-50 grid place-items-center">
        <div className="flex w-fit items-center rounded-2xl bg-white px-4 py-3 shadow-[0_3px_16px_rgba(0,0,0,0.18)]">
          <button type="button" className="flex w-[56px] flex-col items-center gap-1 outline-none" onClick={onOpenTemplates}>
            <IconTemplate className="h-6 w-6 text-[#111111]" aria-hidden />
            <span className="text-[12px] font-bold leading-none text-[#111111]">템플릿</span>
          </button>
          <button type="button" className="flex w-[56px] flex-col items-center gap-1 border-l border-[#E6E6E6] outline-none" onClick={onOpenBackgroundOptions}>
            <IconBackground className="h-6 w-6 text-[#111111]" aria-hidden />
            <span className="text-[12px] font-bold leading-none text-[#111111]">배경</span>
          </button>
          <button type="button" className="flex w-[56px] flex-col items-center gap-1 outline-none" onClick={onTriggerOverlaySelect}>
            <IconSticker className="h-6 w-6 text-[#111111]" aria-hidden />
            <span className="text-[12px] font-bold leading-none text-[#111111]">스티커</span>
          </button>
          <button type="button" className="flex w-[56px] flex-col items-center gap-1 outline-none" onClick={() => onAddTextOverlay()}>
            <IconText className="mt-[2px] h-[21px] w-[21px] text-[#111111]" aria-hidden />
            <span className="mt-[1px] text-[12px] font-bold leading-none text-[#111111]">텍스트</span>
          </button>
          <button type="button" className="flex w-[56px] flex-col items-center gap-1 outline-none" onClick={onOpenMotionOptions}>
            <IconMotion className="h-6 w-6 text-[#111111]" aria-hidden />
            <span className="text-[12px] font-bold leading-none text-[#111111]">효과</span>
          </button>
        </div>
      </div>
    );
  }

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
