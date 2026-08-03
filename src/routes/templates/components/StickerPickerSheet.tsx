import { useEffect, useMemo, useState } from 'react';
import BottomSheet from '../../../components/BottomSheet';
import { useDebounce } from '../../../hooks/useDebounce';
import { useGiphyStickers } from '../../../hooks/templates/useGiphyStickers';
import { useStickerAssets } from '../../../hooks/templates/useStickerAssets';
import IconAdd from '../../../assets/icons/ic_add_stroke.svg?react';
import IconImage from '../../../assets/icons/ic_image_stroke.svg?react';
import IconChevronRight from '../../../assets/icons/ic_chevronRight_stroke.svg?react';
import IconGiphy from '../../../assets/icons/ic_giphy.png';
import MediaUploadSheet from './MediaUploadSheet';

type PickerView = 'main' | 'source' | 'upload' | 'giphy';

type StickerPickerSheetProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onSelectFile: (file: File) => void;
  onSelectSticker: (imageUrl: string) => void;
};

export default function StickerPickerSheet({
  isOpen,
  onOpenChange,
  onSelectFile,
  onSelectSticker,
}: StickerPickerSheetProps) {
  const [view, setView] = useState<PickerView>('main');
  const [giphyQuery, setGiphyQuery] = useState('');
  const debouncedGiphyQuery = useDebounce(giphyQuery, 350);
  const { data: stickerAssets = [], isLoading: isStickerAssetsLoading, isError: isStickerAssetsError } = useStickerAssets();
  const {
    data: giphyData,
    isLoading: isGiphyLoading,
    isFetchingNextPage,
    isError: isGiphyError,
    hasNextPage,
    fetchNextPage,
  } = useGiphyStickers(debouncedGiphyQuery, isOpen && view === 'giphy');
  const giphyStickers = useMemo(() => giphyData?.pages.flatMap((page) => page.stickers) ?? [], [giphyData]);

  useEffect(() => {
    if (!isOpen) return;
    setView('main');
    setGiphyQuery('');
  }, [isOpen]);

  const closeAll = () => onOpenChange(false);
  const selectSticker = (imageUrl: string) => {
    onSelectSticker(imageUrl);
    closeAll();
  };

  return (
    <>
      <BottomSheet
        isOpen={isOpen}
        onOpenChange={onOpenChange}
        title="스티커"
        showCloseButton
        className="h-[365px]"
        contentClassName="px-4 pb-5 pt-4"
      >
        <button
          type="button"
          className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-[#DADADA] bg-white text-[16px] font-bold text-[#111111]"
          onClick={() => setView('source')}
        >
          <IconAdd className="h-6 w-6" aria-hidden />
          스티커 추가하기
        </button>

        <div className="mt-4 grid grid-cols-4 gap-3 overflow-y-auto pb-4">
          {stickerAssets.map((sticker) => (
            <button
              key={sticker.id}
              type="button"
              onClick={() => selectSticker(sticker.imageUrl)}
              className="aspect-square overflow-hidden rounded-[14px] bg-[#F0F0F0]"
              aria-label={`${sticker.name} 스티커 추가`}
            >
              <img src={sticker.imageUrl} alt="" className="h-full w-full object-contain" draggable={false} />
            </button>
          ))}
          {isStickerAssetsLoading &&
            Array.from({ length: 12 }).map((_, index) => (
              <div key={index} className="flex aspect-square items-center justify-center rounded-[14px] bg-[#F0F0F0]">
                <IconImage className="h-12 w-12 opacity-20" aria-hidden />
              </div>
            ))}
        </div>
        {isStickerAssetsError && <p className="mt-2 text-xs text-[#777777]">스티커를 불러오지 못했어요.</p>}
      </BottomSheet>

      <BottomSheet
        isOpen={isOpen && view === 'source'}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setView('main');
        }}
        title="스티커 추가하기"
        showCloseButton
        overlayClassName="bg-black/45"
        className="h-[208px]"
        contentClassName="px-4 py-4"
      >
        <div className="flex flex-col gap-1">
          <button type="button" className="flex h-14 items-center gap-3 text-left" onClick={() => setView('upload')}>
            <span className="flex h-7 w-7 items-center justify-center text-xl" aria-hidden>↥</span>
            <span className="flex-1 text-[15px] font-bold text-[#111111]">직접 올리기</span>
            <IconChevronRight className="h-4 w-4" aria-hidden />
          </button>
          <button type="button" className="flex h-14 items-center gap-3 text-left" onClick={() => setView('giphy')}>
            <img src={IconGiphy} alt="" className="h-5 w-5 object-contain" />
            <span className="flex-1 text-[15px] font-bold text-[#111111]">Giphy에서 찾아보기</span>
            <IconChevronRight className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </BottomSheet>

      <MediaUploadSheet
        isOpen={isOpen && view === 'upload'}
        title="직접 올리기"
        accept="image/*"
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setView('main');
        }}
        onBack={() => setView('source')}
        onSelectFile={(file) => {
          onSelectFile(file);
          closeAll();
        }}
      />

      <BottomSheet
        isOpen={isOpen && view === 'giphy'}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setView('main');
        }}
        title="Giphy에서 찾아보기"
        onBack={() => setView('source')}
        showCloseButton
        overlayClassName="bg-black/45"
        className="h-[524px]"
        contentClassName="px-5 pb-5 pt-4"
      >
        <input
          type="search"
          value={giphyQuery}
          onChange={(event) => setGiphyQuery(event.target.value)}
          placeholder="GIPHY 검색"
          className="h-11 w-full rounded-xl bg-[#F4F4F4] px-4 text-[16px] text-[#222222] outline-none placeholder:text-[#8A8A8A]"
        />
        <p className="mt-2 text-[11px] font-semibold text-[#777777]">Powered by GIPHY</p>
        <div className="mt-4 max-h-[350px] overflow-y-auto overscroll-contain">
          <div className="grid grid-cols-4 gap-3">
            {giphyStickers.map((sticker) => (
              <button
                key={sticker.id}
                type="button"
                onClick={() => selectSticker(sticker.imageUrl)}
                className="aspect-square overflow-hidden rounded-[14px] bg-[#F3F3F3]"
                aria-label={`${sticker.title} 스티커 추가`}
              >
                <img src={sticker.imageUrl} alt="" className="h-full w-full object-contain" draggable={false} />
              </button>
            ))}
            {isGiphyLoading && Array.from({ length: 16 }).map((_, index) => <div key={index} className="aspect-square animate-pulse rounded-[14px] bg-[#F3F3F3]" />)}
          </div>
          {hasNextPage && (
            <button
              type="button"
              onClick={() => void fetchNextPage()}
              disabled={isFetchingNextPage}
              className="mt-3 h-11 w-full rounded-xl bg-[#F3F3F3] text-sm font-semibold disabled:text-[#A0A0A0]"
            >
              {isFetchingNextPage ? '불러오는 중' : '더보기'}
            </button>
          )}
        </div>
        {isGiphyError && <p className="mt-2 text-xs text-[#777777]">GIPHY 스티커를 불러오지 못했어요.</p>}
      </BottomSheet>
    </>
  );
}
