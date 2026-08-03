import BottomSheet from '../../../components/BottomSheet';
import IconImage from '../../../assets/icons/ic_image_stroke.svg?react';
import { isVideoSource } from '../../../utils/media';
import type { DefaultTemplate } from '../../../types/templates';

type TemplatePickerSheetProps = {
  isOpen: boolean;
  templates: DefaultTemplate[];
  isLoading: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onSelect: (template: DefaultTemplate) => void;
};

const LABELS = ['커스텀', '달력', '다이어리', '아카이브', '폴더', '폴더'];

export default function TemplatePickerSheet({
  isOpen,
  templates,
  isLoading,
  onOpenChange,
  onSelect,
}: TemplatePickerSheetProps) {
  const cells = Array.from({ length: 6 }, (_, index) => (index === 0 ? null : templates[index - 1] ?? null));

  return (
    <BottomSheet
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      title="템플릿"
      showCloseButton
      className="h-[365px]"
      contentClassName="px-4 pb-5 pt-4"
    >
      <div className="grid grid-cols-3 gap-x-4 gap-y-5">
        {cells.map((template, index) => {
          const thumbnail = template?.thumbnailUrl ?? template?.backgroundImageUrl;
          return (
            <button
              key={template?.id ?? `template-cell-${index}`}
              type="button"
              disabled={index > 0 && !template}
              onClick={() => {
                if (template) onSelect(template);
                else if (index === 0) onOpenChange(false);
              }}
              className="text-center disabled:cursor-default"
            >
              <span className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-[14px] border border-[#E3E3E3] bg-[#F0F0F0]">
                {thumbnail ? (
                  isVideoSource(thumbnail) ? (
                    <video src={thumbnail} muted playsInline className="h-full w-full object-cover" />
                  ) : (
                    <img src={thumbnail} alt="" className="h-full w-full object-cover" />
                  )
                ) : (
                  <IconImage className={`h-[64px] w-[64px] opacity-20 ${isLoading ? 'animate-pulse' : ''}`} aria-hidden />
                )}
              </span>
              <span className="mt-2 block text-[13px] font-medium text-[#111111]">{LABELS[index]}</span>
            </button>
          );
        })}
      </div>
    </BottomSheet>
  );
}
