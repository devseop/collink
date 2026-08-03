import type { ReactNode } from 'react';
import { Dialog, Modal, ModalOverlay } from 'react-aria-components';
import { AnimatePresence, motion, useDragControls } from 'motion/react';
import IconClose from '../assets/icons/ic_close_stroke_black.svg?react';
import IconArrowLeft from '../assets/icons/ic_arrow_left.svg?react';

const CLOSE_DISTANCE_PX = 120;
const CLOSE_VELOCITY_PX = 700;

type BottomSheetProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  title: string;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
  overlayClassName?: string;
  showCloseButton?: boolean;
  onBack?: () => void;
};

export default function BottomSheet({
  isOpen,
  onOpenChange,
  title,
  children,
  className = '',
  contentClassName = '',
  overlayClassName = 'bg-black/0',
  showCloseButton = false,
  onBack,
}: BottomSheetProps) {
  const dragControls = useDragControls();
  const portalContainer =
    typeof document === 'undefined' ? undefined : document.querySelector('.app-shell') ?? document.body;

  return (
    <AnimatePresence>
      {isOpen && (
        <ModalOverlay
          isOpen
          isDismissable
          onOpenChange={onOpenChange}
          UNSTABLE_portalContainer={portalContainer}
          className={`fixed inset-0 z-50 flex items-end justify-center ${overlayClassName}`}
        >
          <Modal className="w-full max-w-[430px] outline-none">
            <Dialog aria-label={title} className="outline-none">
              <motion.div
                initial={{ y: '100%' }}
                animate={{ y: 0 }}
                exit={{ y: '100%' }}
                transition={{ type: 'spring', stiffness: 420, damping: 38 }}
                drag="y"
                dragControls={dragControls}
                dragListener={false}
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={{ top: 0, bottom: 0.5 }}
                onDragEnd={(_, info) => {
                  if (info.offset.y > CLOSE_DISTANCE_PX || info.velocity.y > CLOSE_VELOCITY_PX) {
                    onOpenChange(false);
                  }
                }}
                className={`flex max-h-[88dvh] flex-col overflow-hidden rounded-t-[24px] bg-white shadow-[0_-4px_24px_rgba(0,0,0,0.12)] ${className}`}
                onMouseDown={(event) => event.stopPropagation()}
                onTouchStart={(event) => event.stopPropagation()}
              >
                <div
                  className="cursor-grab touch-none px-4 pb-4 pt-2 active:cursor-grabbing"
                  onPointerDown={(event) => dragControls.start(event)}
                >
                  <div className="mx-auto h-1 w-10 rounded-full bg-[#D6D6D6]" aria-hidden />
                  <div className="mt-3 flex h-9 items-center justify-between">
                    <div className="flex min-w-0 items-center gap-2">
                      {onBack && (
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            onBack();
                          }}
                          className="flex h-8 w-8 shrink-0 items-center justify-center"
                          aria-label="이전 화면"
                        >
                          <IconArrowLeft className="h-5 w-5" aria-hidden />
                        </button>
                      )}
                      <h2 className="truncate text-[17px] font-bold leading-none text-[#111111]">{title}</h2>
                    </div>
                    {showCloseButton && (
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          onOpenChange(false);
                        }}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E8E8E8]"
                        aria-label="닫기"
                      >
                        <IconClose className="h-4 w-4" aria-hidden />
                      </button>
                    )}
                  </div>
                </div>
                <div className={`min-h-0 flex-1 overflow-y-auto overscroll-contain border-t border-[#E8E8E8] ${contentClassName}`}>{children}</div>
              </motion.div>
            </Dialog>
          </Modal>
        </ModalOverlay>
      )}
    </AnimatePresence>
  );
}
