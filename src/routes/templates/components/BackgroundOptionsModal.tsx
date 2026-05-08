import BottomSheet from '../../../components/BottomSheet';
import { useBackgroundTextures } from '../../../hooks/templates/useBackgroundTextures';
import ColorPickerPanel from './ColorPickerPanel';

type BackgroundOptionsModalProps = {
  showBackgroundOptions: boolean;
  setShowBackgroundOptions: (value: boolean) => void;
  setBackgroundOptionsSource: (value: 'empty' | 'navbar' | null) => void;
  triggerBackgroundSelect: () => void;
  colorPickerValue: string;
  handleSelectColor: (color: string) => void;
  handleSelectTexture: (imageUrl: string) => void;
};

export default function BackgroundOptionsModal({
  showBackgroundOptions,
  setShowBackgroundOptions,
  setBackgroundOptionsSource,
  triggerBackgroundSelect,
  colorPickerValue,
  handleSelectColor,
  handleSelectTexture,
}: BackgroundOptionsModalProps) {
  const { data: textures = [], isLoading, isError } = useBackgroundTextures();
  const colorChipValue = colorPickerValue || '#FFFFFF';

  const closeSheet = () => {
    setShowBackgroundOptions(false);
    setBackgroundOptionsSource(null);
  };

  return (
    <BottomSheet
      isOpen={showBackgroundOptions}
      onOpenChange={(isOpen) => {
        setShowBackgroundOptions(isOpen);
        if (!isOpen) {
          setBackgroundOptionsSource(null);
        }
      }}
      title="배경"
      contentClassName="px-5 pb-8"
    >
      <div className="flex flex-col gap-6">
        <section className="flex flex-col gap-4">
          <p className="text-sm font-medium leading-none text-[#222222]">텍스처</p>
          <div className="flex overflow-x-auto pb-1 touch-pan-x scrollbar-none snap-x">
            <button
              type="button"
              onClick={() => {
                triggerBackgroundSelect();
                closeSheet();
              }}
              className="relative h-[72px] w-[72px] shrink-0 snap-start rounded-[14px] border border-[#E2E2E2] bg-[#F3F3F3]"
              aria-label="배경 이미지 업로드"
            >
              <span className="absolute left-1/2 top-1/2 h-5 w-[2px] -translate-x-1/2 -translate-y-1/2 bg-[#5B5B5B]" aria-hidden />
              <span className="absolute left-1/2 top-1/2 h-[2px] w-5 -translate-x-1/2 -translate-y-1/2 bg-[#5B5B5B]" aria-hidden />
            </button>
            {textures.map((texture) => (
              <button
                key={texture.id}
                type="button"
                onClick={() => {
                  handleSelectTexture(texture.imageUrl);
                  closeSheet();
                }}
                className="ml-5 h-[72px] w-[72px] shrink-0 snap-start overflow-hidden rounded-[14px] bg-[#F3F3F3]"
                aria-label={`${texture.name} 텍스처 선택`}
              >
                <img src={texture.imageUrl} alt="" className="h-full w-full object-cover" draggable={false} />
              </button>
            ))}
            {isLoading && (
              <div className="ml-5 h-[72px] w-[72px] shrink-0 rounded-[14px] bg-[#F3F3F3]" aria-label="텍스처 로딩 중" />
            )}
          </div>
          {isError && <p className="text-xs leading-none text-[#777777]">텍스처를 불러오지 못했어요.</p>}
        </section>

        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium leading-none text-[#222222]">색상</p>
            <div
              className="h-6 w-6 rounded-full border border-[#E2E2E2] shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
              style={{ backgroundColor: colorChipValue }}
              aria-label={`선택된 배경 색상 ${colorChipValue}`}
            />
          </div>
          <ColorPickerPanel value={colorChipValue} onChange={handleSelectColor} />
        </section>
      </div>
    </BottomSheet>
  );
}
