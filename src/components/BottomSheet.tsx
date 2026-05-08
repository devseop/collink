import type { ReactNode } from 'react';
import { Dialog, Modal, ModalOverlay } from 'react-aria-components';
import { AnimatePresence, motion, useDragControls } from 'motion/react';

const CLOSE_DISTANCE_PX = 120;
const CLOSE_VELOCITY_PX = 700;

type BottomSheetProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  title: string;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
};

export default function BottomSheet({
  isOpen,
  onOpenChange,
  title,
  children,
  className = '',
  contentClassName = '',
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
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/0"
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
                  className="flex cursor-grab touch-none flex-col items-center px-5 pb-5 pt-3 active:cursor-grabbing"
                  onPointerDown={(event) => dragControls.start(event)}
                >
                  <div className="h-1 w-12 rounded-full bg-[#D6D6D6]" aria-hidden />
                  <h2 className="mt-6 w-full text-left text-base font-semibold leading-none text-[#222222]">{title}</h2>
                </div>
                <div className={`min-h-0 flex-1 overflow-y-auto overscroll-contain ${contentClassName}`}>{children}</div>
              </motion.div>
            </Dialog>
          </Modal>
        </ModalOverlay>
      )}
    </AnimatePresence>
  );
}
