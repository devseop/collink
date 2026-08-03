import { useEffect, useMemo, useState } from 'react';
import { FONT_OPTIONS } from '../../../constants/fonts';
import { DropIndicator, GridList, GridListItem, useDragAndDrop, type DragAndDropHooks } from 'react-aria-components';
import { toastQueue } from '../../../components/appToastQueue';
import BottomSheet from '../../../components/BottomSheet';

import type { Overlay } from '../../../types/overlay';
import type { DroppableCollectionReorderEvent, Key, Selection } from '@react-types/shared';

import IconClose from '../../../assets/icons/ic_close.svg?react';
import IconCheck from '../../../assets/icons/ic_check_stroke_colored.svg?react';

type OverlayEditModalProps = {
  selectedImageOverlay: (Overlay & { type: 'image' }) | null;
  selectedTextOverlay: (Overlay & { type: 'text' }) | null;
  isImageModalOpen: boolean;
  imageOverlays: Array<Overlay & { type: 'image' }>;
  selectedImageId: string | null;
  editingOverlayId: string | null;
  linkInputValue: string;
  setLinkInputValue: (value: string) => void;
  linkDescriptionInputValue: string;
  setLinkDescriptionInputValue: (value: string) => void;
  setIsLinkInputFocused: (value: boolean) => void;
  handleLinkUrlConfirm: () => void;
  handleClose: () => void;
  onSelectImage: (overlayId: string) => void;
  onRemoveImage: (overlayId: string) => void;
  onReorderImages: (event: DroppableCollectionReorderEvent) => void;
  moveUp: (overlayId: string) => void;
  moveDown: (overlayId: string) => void;
  canMoveImageUp: boolean;
  canMoveImageDown: boolean;
  textColorValue: string;
  handleTextColorChange: (color: string) => void;
  handleTextStyleChange: (style: {
    fontFamily?: string;
    fontSize?: number;
    fontWeight?: number;
    underline?: boolean;
    strikethrough?: boolean;
    textColor?: string;
    boxStyle?: 0 | 1 | 2;
  }) => void;
};

export default function OverlayEditModal({
  selectedImageOverlay,
  selectedTextOverlay,
  isImageModalOpen,
  imageOverlays,
  selectedImageId,
  editingOverlayId,
  linkInputValue,
  setLinkInputValue,
  linkDescriptionInputValue,
  setLinkDescriptionInputValue,
  setIsLinkInputFocused,
  handleLinkUrlConfirm,
  handleClose,
  onSelectImage,
  onRemoveImage,
  onReorderImages,
  textColorValue,
  handleTextColorChange,
  handleTextStyleChange,
}: OverlayEditModalProps) {
  const shouldShowTextModal = Boolean(selectedTextOverlay && !editingOverlayId);
  const [isFontMenuOpen, setIsFontMenuOpen] = useState(false);
  const selectedFontLabel =
    FONT_OPTIONS.find((option) => option.family === selectedTextOverlay?.fontFamily)?.label ??
    selectedTextOverlay?.fontFamily ??
    '폰트 선택';

  const { dragAndDropHooks } = useDragAndDrop<Overlay & { type: 'image' }>({
    getItems: (keys, items) =>
      items
        .filter((item) => keys.has(item.id))
        .map((item) => ({
          'text/plain': String(item.id),
          'overlay-image': JSON.stringify({ id: item.id }),
        })),
    onReorder: onReorderImages,
    renderDropIndicator: (target) => <DropIndicator target={target} className="w-full h-full rounded-lg bg-[#98FF7C]/50" />,
    renderDragPreview: (items) => {
      const first = items[0] as Record<string, string> | undefined;
      const raw = first?.['overlay-image'] ?? first?.['text/plain'] ?? '';
      let previewId = '';
      try {
        previewId = typeof raw === 'string' && raw.startsWith('{') ? JSON.parse(raw).id ?? '' : raw;
      } catch {
        previewId = raw;
      }
      const previewImage = imageOverlays.find((overlay) => overlay.id === previewId)?.image ?? '';

      return (
        <div className="pointer-events-none h-14 w-14 overflow-hidden rounded-lg bg-transparent">
          {previewImage ? (
            <img src={previewImage} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="h-full w-full bg-transparent" />
          )}
        </div>
      );
    },
  });

  const selectedKeys = useMemo<Selection>(() => {
    if (!selectedImageId) return new Set<Key>();
    return new Set<Key>([selectedImageId]);
  }, [selectedImageId]);

  const handleSelectionChange = (keys: Selection) => {
    if (keys === 'all') return;

    const nextKey = Array.from(keys)[0];

    if (!nextKey) return;

    onSelectImage(String(nextKey));
  };

  useEffect(() => {
    setIsFontMenuOpen(false);
  }, [selectedTextOverlay, editingOverlayId]);

  const shouldRenderImageModal = Boolean(isImageModalOpen && selectedImageOverlay);

  if (!shouldRenderImageModal && !shouldShowTextModal) return null;

  return (
    <>
      {shouldRenderImageModal && (
        <BottomSheet
          isOpen={shouldRenderImageModal}
          onOpenChange={(isOpen) => {
            if (!isOpen) {
              handleClose();
            }
          }}
          title="스티커 설정"
          className="h-[calc(100dvh-32px)]"
          contentClassName="px-5 pb-6"
        >
            <div className="flex flex-col gap-5 mb-6">
              <div className="flex flex-col gap-4 pb-5">
                {imageOverlays.length > 0 && (
                  <GridList
                    aria-label="스티커 목록"
                    items={imageOverlays}
                    selectionMode="single"
                    selectionBehavior="replace"
                    selectedKeys={selectedKeys}
                    onSelectionChange={handleSelectionChange}
                    onAction={(key) => onSelectImage(String(key))}
                    dragAndDropHooks={dragAndDropHooks as unknown as DragAndDropHooks<Overlay & { type: 'image' }>}
                    layout="grid"
                    className="grid grid-cols-[repeat(4,56px)] gap-2 overflow-visible"
                  >
                    {(item) => {
                      return (
                        <GridListItem id={item.id} textValue="스티커" className="w-fit overflow-visible bg-transparent">
                          {({ isSelected }) => (
                            <div className="relative h-14 w-14">
                              <div
                                className={`relative h-14 w-14 overflow-hidden rounded-lg border box-border bg-[#F4F4F4] ${isSelected ? 'border-2 border-[#98FF7C]' : 'border-transparent'}`}
                              >
                                {isSelected && (
                                  <div className="absolute inset-0 flex items-center justify-center">
                                    <IconCheck className="h-8 w-8 z-10" aria-hidden />
                                    <div className="absolute inset-0 bg-black/60" />
                                  </div>
                                )}
                                <img
                                  src={item.image}
                                  alt="스티커"
                                  className="h-full w-full object-cover"
                                  draggable={false}
                                />
                              </div>
                              {!isSelected && (
                                <button
                                  type="button"
                                  onClick={(event) => {
                                    event.stopPropagation();
                                    onRemoveImage(item.id);
                                  }}
                                  className="absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full bg-white/95 text-[#222222] shadow"
                                  aria-label="스티커 삭제"
                                >
                                  <IconClose className="h-3 w-3" aria-hidden />
                                </button>
                              )}
                            </div>
                          )}
                        </GridListItem>
                      );
                    }}
                  </GridList>
                )}
                <div className="flex flex-col gap-2">
                  <p className="text-sm font-medium text-[#222222]">링크</p>
                  <div className="flex gap-2">
                    <div className="flex items-center rounded-lg bg-[#F4F4F4] px-4 py-3 w-full">
                      <span className="text-sm text-[#313131] mr-[1px]">https://</span>
                      <input
                        type="text"
                        value={linkInputValue}
                        onChange={(event) => setLinkInputValue(event.target.value)}
                        onClick={(event) => event.stopPropagation()}
                        onFocus={() => setIsLinkInputFocused(true)}
                        onBlur={() => setIsLinkInputFocused(false)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') {
                            event.preventDefault();
                            handleLinkUrlConfirm();
                          }
                        }}
                        placeholder="example.com"
                        className="flex-1 text-[16px] bg-transparent focus:outline-none leading-none touch-manipulation"
                      />
                    </div>
                  </div>
                  <span className="text-[11px] text-[#666666] leading-none">이 페이지를 방문하는 사람이 스티커를 누르면 이 링크로 이동할 수 있어요</span>
                </div>
                <div className="flex flex-col gap-2">
                  <p className="text-sm font-medium text-[#222222]">설명</p>
                  <input
                    type="text"
                    value={linkDescriptionInputValue}
                    onChange={(event) => setLinkDescriptionInputValue(event.target.value)}
                    onClick={(event) => event.stopPropagation()}
                    onFocus={() => setIsLinkInputFocused(true)}
                    onBlur={() => setIsLinkInputFocused(false)}
                    placeholder="링크를 간단하게 설명할 문구를 입력해주세요"
                    className="w-full rounded-lg bg-[#F4F4F4] px-4 py-3 text-[16px] focus:outline-none leading-none placeholder:text-[#929292] placeholder:font-sm touch-manipulation"
                  />
                </div>
                <span className="text-[11px] text-[#666666] leading-none">설명을 입력하지 않으면 링크가 대신 보여요</span>
              </div>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  handleLinkUrlConfirm();
                  handleClose();
                  toastQueue.add({ title: '스티커 정보가 저장되었습니다' }, { timeout: 2000 });
                }}
                disabled={!linkInputValue}
                className={`w-full py-4 rounded-lg transition-colors text-base font-semibold leading-none ${linkInputValue ? 'bg-[#B1FF8D] text-black' : 'bg-[#E5E5E5] text-[#B2B2B2] cursor-not-allowed'}`}
              >
                추가하기
              </button>
            </div>
        </BottomSheet>
      )}

      {shouldShowTextModal && selectedTextOverlay && (
        <BottomSheet
          isOpen
          onOpenChange={(isOpen) => {
            if (!isOpen) handleClose();
          }}
          title="텍스트"
          showCloseButton
          className="h-[360px]"
          contentClassName="px-4 pb-5 pt-4"
        >
          <div className="flex flex-col gap-5">
            <section>
              <p className="mb-3 text-[14px] font-bold text-[#111111]">폰트</p>
              <button
                type="button"
                onClick={() => setIsFontMenuOpen(true)}
                className="flex h-[47px] w-full items-center justify-between rounded-xl border border-[#DADADA] px-4 text-[14px] font-medium"
              >
                <span>{selectedFontLabel}</span>
                <span className="text-xl leading-none" aria-hidden>⌄</span>
              </button>
            </section>

            <div className="flex items-center justify-between">
              <p className="text-[14px] font-bold text-[#111111]">색상</p>
              <label className="relative flex h-11 items-center gap-2 rounded-2xl border border-[#E2E2E2] px-3">
                <span className="h-6 w-6 rounded-lg border border-[#D6D6D6]" style={{ backgroundColor: textColorValue }} />
                <span className="text-[13px] font-medium uppercase">{textColorValue}</span>
                <input
                  type="color"
                  value={textColorValue}
                  onChange={(event) => handleTextColorChange(event.target.value)}
                  className="absolute inset-0 cursor-pointer opacity-0"
                  aria-label="텍스트 색상 선택"
                />
              </label>
            </div>

            <div className="flex items-center justify-between">
              <p className="text-[14px] font-bold text-[#111111]">굵기</p>
              <div className="flex rounded-2xl border border-[#E2E2E2] p-1">
                {[
                  { label: '굵게', value: 700 },
                  { label: '보통', value: 500 },
                  { label: '얇게', value: 300 },
                ].map((weight) => (
                  <button
                    key={weight.value}
                    type="button"
                    onClick={() => handleTextStyleChange({ fontWeight: weight.value })}
                    className={`h-8 rounded-xl px-3 text-[13px] font-medium ${
                      Math.abs(selectedTextOverlay.fontWeight - weight.value) < 150 ? 'bg-[#F0F1F4]' : 'bg-white'
                    }`}
                  >
                    {weight.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <p className="text-[14px] font-bold text-[#111111]">스타일</p>
              <div className="flex rounded-2xl border border-[#E2E2E2] p-1">
                {[
                  { label: '기본', underline: false, strikethrough: false },
                  { label: '밑줄', underline: true, strikethrough: false },
                  { label: '취소선', underline: false, strikethrough: true },
                ].map((style) => {
                  const selected = selectedTextOverlay.underline === style.underline && selectedTextOverlay.strikethrough === style.strikethrough;
                  return (
                    <button
                      key={style.label}
                      type="button"
                      onClick={() => handleTextStyleChange({ underline: style.underline, strikethrough: style.strikethrough })}
                      className={`h-8 rounded-xl px-3 text-[13px] font-medium ${selected ? 'bg-[#F0F1F4]' : 'bg-white'}`}
                    >
                      {style.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </BottomSheet>
      )}
      {isFontMenuOpen && selectedTextOverlay && !editingOverlayId && (
        <BottomSheet
          isOpen
          onOpenChange={setIsFontMenuOpen}
          title="폰트"
          onBack={() => setIsFontMenuOpen(false)}
          showCloseButton
          overlayClassName="bg-black/45"
          className="h-[340px]"
          contentClassName="px-4 pb-5 pt-4"
        >
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: '프리텐다드', family: 'Pretendard' },
              ...FONT_OPTIONS,
              { label: '나눔스퀘어 라운드', family: 'NanumSquareRound' },
            ].map((option) => {
              const isSelected = option.family === selectedTextOverlay.fontFamily;
              return (
                <button
                  key={option.family}
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    handleTextStyleChange({ fontFamily: option.family });
                    setIsFontMenuOpen(false);
                  }}
                  className={`h-12 rounded-xl border px-3 text-[15px] transition-colors ${
                    isSelected ? 'border-[#111111] bg-[#F4F4F4]' : 'border-transparent bg-[#F0F1F4]'
                  }`}
                  style={{ fontFamily: option.family }}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </BottomSheet>
      )}
    </>
  );
}
