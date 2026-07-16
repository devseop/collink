import { useEffect, useMemo, useState } from 'react';
import BottomSheet from '../../../components/BottomSheet';
import { useDebounce } from '../../../hooks/useDebounce';
import { useGiphyStickers } from '../../../hooks/templates/useGiphyStickers';
import { useStickerAssets } from '../../../hooks/templates/useStickerAssets';
import IconCamera from '../../../assets/icons/ic_camera_storke.svg?react';
import IconImage from '../../../assets/icons/ic_image_stroke.svg?react';
import IconGiphy from '../../../assets/icons/ic_giphy.png';

type StickerSource = 'assets' | 'giphy';

type StickerPickerSheetProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onCamera: () => void;
  onUpload: () => void;
  onSelectSticker: (imageUrl: string) => void;
};

const supportsCameraCapture = () => {
  if (typeof navigator === 'undefined') return false;
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
};

export default function StickerPickerSheet({
  isOpen,
  onOpenChange,
  onCamera,
  onUpload,
  onSelectSticker,
}: StickerPickerSheetProps) {
  const [source, setSource] = useState<StickerSource>('assets');
  const [giphyQuery, setGiphyQuery] = useState('');
  const [showCameraAction, setShowCameraAction] = useState(false);
  const [showGiphyCopyright, setShowGiphyCopyright] = useState(false);
  const debouncedGiphyQuery = useDebounce(giphyQuery, 350);
  const {
    data: stickerAssets = [],
    isLoading: isStickerAssetsLoading,
    isError: isStickerAssetsError,
  } = useStickerAssets();
  const {
    data: giphyData,
    isLoading: isGiphyLoading,
    isFetchingNextPage: isGiphyFetchingNextPage,
    isError: isGiphyError,
    hasNextPage: hasMoreGiphyStickers,
    fetchNextPage: fetchNextGiphyPage,
  } = useGiphyStickers(debouncedGiphyQuery, isOpen && source === 'giphy');
  const giphyStickers = useMemo(
    () => giphyData?.pages.flatMap((page) => page.stickers) ?? [],
    [giphyData]
  );

  const displayedStickers = useMemo(
    () => (source === 'assets' ? stickerAssets : giphyStickers),
    [giphyStickers, source, stickerAssets]
  );
  const isLoading = source === 'assets' ? isStickerAssetsLoading : isGiphyLoading;
  const isError = source === 'assets' ? isStickerAssetsError : isGiphyError;

  const closeSheet = () => onOpenChange(false);

  useEffect(() => {
    if (!isOpen) return;
    setSource('assets');
    setGiphyQuery('');
    setShowGiphyCopyright(false);
    setShowCameraAction(supportsCameraCapture());
  }, [isOpen]);

  return (
    <>
      <BottomSheet isOpen={isOpen} onOpenChange={onOpenChange} title="스티커" contentClassName="px-5 pb-8">
        <div className="flex flex-col gap-5">
          <div className="flex h-8 items-center gap-4">
          {showCameraAction && (
            <button
              type="button"
              onClick={() => {
                onCamera();
                closeSheet();
              }}
              className="flex h-8 items-center gap-1.5 text-[#222222]"
              aria-label="카메라로 스티커 촬영"
            >
              <IconCamera className="h-6 w-6 text-[#222222]" aria-hidden />
              <span className="text-sm font-semibold leading-none">카메라</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onUpload();
              closeSheet();
            }}
            className="flex h-8 items-center gap-1.5 text-[#222222]"
            aria-label="이미지 업로드"
          >
            <IconImage className="h-6 w-6" aria-hidden />
            <span className="text-sm font-semibold leading-none">사진</span>
          </button>
          <button
            type="button"
            onClick={() => setSource((current) => (current === 'giphy' ? 'assets' : 'giphy'))}
            className={`flex h-8 items-center gap-1.5 rounded-lg px-1.5 transition-colors ${
              source === 'giphy' ? 'bg-[#222222] text-white' : 'text-[#222222]'
            }`}
            aria-label="GIPHY"
            aria-pressed={source === 'giphy'}
          >
            <span className="flex h-6 w-6 items-center justify-center" aria-hidden>
              <img src={IconGiphy} alt="" className="h-5 w-5 object-contain" draggable={false} />
            </span>
            <span className="text-sm font-semibold leading-none">GIPHY</span>
          </button>
        </div>

        {source === 'giphy' && (
          <div className="flex flex-col gap-2">
            <input
              type="search"
              value={giphyQuery}
              onChange={(event) => setGiphyQuery(event.target.value)}
              placeholder="GIPHY 검색"
              className="h-11 w-full rounded-xl bg-[#F4F4F4] px-4 text-[16px] text-[#222222] outline-none placeholder:text-[#8A8A8A]"
            />
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold leading-none text-[#777777]">Powered by GIPHY</p>
              <button
                type="button"
                className="text-[11px] font-semibold leading-none text-[#777777] underline underline-offset-2"
                onClick={() => setShowGiphyCopyright(true)}
              >
                Copyright
              </button>
            </div>
          </div>
        )}

        <div className="max-h-[360px] overflow-y-auto overscroll-contain pr-1">
          <div className="grid grid-cols-4 gap-3">
            {displayedStickers.map((sticker) => {
              const stickerLabel = 'name' in sticker ? sticker.name : sticker.title;
              return (
                <button
                  key={sticker.id}
                  type="button"
                  onClick={() => {
                    onSelectSticker(sticker.imageUrl);
                    closeSheet();
                  }}
                  className="aspect-square overflow-hidden rounded-[14px] bg-[#F3F3F3]"
                  aria-label={`${stickerLabel} 스티커 추가`}
                >
                  <img src={sticker.imageUrl} alt="" className="h-full w-full object-contain" draggable={false} />
                </button>
              );
            })}

            {isLoading &&
              Array.from({ length: source === 'assets' ? 7 : 8 }).map((_, index) => (
                <div key={index} className="aspect-square animate-pulse rounded-[14px] bg-[#F3F3F3]" />
              ))}
          </div>

          {source === 'giphy' && hasMoreGiphyStickers && (
            <button
              type="button"
              onClick={() => {
                void fetchNextGiphyPage();
              }}
              disabled={isGiphyFetchingNextPage}
              className="mt-3 h-11 w-full rounded-xl bg-[#F3F3F3] text-sm font-semibold text-[#222222] disabled:text-[#A0A0A0]"
            >
              {isGiphyFetchingNextPage ? '불러오는 중' : '더보기'}
            </button>
          )}
        </div>

        {isError && (
          <p className="text-xs leading-none text-[#777777]">
            {source === 'assets' ? '스티커를 불러오지 못했어요.' : 'GIPHY 스티커를 불러오지 못했어요.'}
          </p>
        )}
      </div>
      </BottomSheet>

      {showGiphyCopyright && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 px-8">
          <button
            type="button"
            className="absolute inset-0"
            aria-label="GIPHY 저작권 안내 닫기"
            onClick={() => setShowGiphyCopyright(false)}
          />
          <div className="relative w-full max-w-[320px] rounded-2xl bg-white px-5 py-6 shadow-xl">
            <p className="text-center text-base font-extrabold text-[#222222]">Copyright by GIPHY</p>
            <p className="mt-3 text-center text-sm leading-relaxed text-[#666666]">
              GIPHY에서 제공하는 스티커와 GIF는 GIPHY의 서비스 정책과 각 콘텐츠 권리자의 조건을 따릅니다.
            </p>
            <button
              type="button"
              className="mt-5 w-full rounded-xl bg-[#B1FF8D] px-4 py-3 text-sm font-semibold text-[#222222]"
              onClick={() => setShowGiphyCopyright(false)}
            >
              확인
            </button>
          </div>
        </div>
      )}
    </>
  );
}
