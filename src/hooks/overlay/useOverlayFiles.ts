import { useCallback, useRef, type Dispatch, type SetStateAction } from 'react';
import type { ChangeEvent } from 'react';
import type { ImageOverlay, Overlay } from '../../types/overlay';
import { DEFAULT_IMAGE_SIZE, computeBaseDimensions } from '../../utils/overlayMath';
import { safeRandomUUID } from '../../utils/random';

type UseOverlayFilesOptions = {
  maxOverlays: number;
  setPreviewImage: (value: string | null) => void;
  setBackgroundColor: (value: string | null) => void;
  setIsBackgroundColored: (value: boolean) => void;
  setBackgroundFile: (file: File | null) => void;
  setLastAddedImageOverlayId: (value: string | null) => void;
  setOverlays: Dispatch<SetStateAction<Overlay[]>>;
  overlayCount: number;
};

const readFileAsDataURL = (file: File, onLoad: (result: string) => void) => {
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === 'string') {
      onLoad(reader.result);
    }
  };
  reader.readAsDataURL(file);
};

export function useOverlayFiles({
  maxOverlays,
  setPreviewImage,
  setBackgroundColor,
  setIsBackgroundColored,
  setBackgroundFile,
  setLastAddedImageOverlayId,
  setOverlays,
  overlayCount,
}: UseOverlayFilesOptions) {
  const backgroundInputRef = useRef<HTMLInputElement>(null);
  const overlayInputRef = useRef<HTMLInputElement>(null);
  const overlayCameraInputRef = useRef<HTMLInputElement>(null);

  const selectBackgroundFile = useCallback(
    (file: File) => {
      readFileAsDataURL(file, setPreviewImage);
      setBackgroundColor(null);
      setIsBackgroundColored(false);
      setBackgroundFile(file);
    },
    [setPreviewImage, setBackgroundColor, setIsBackgroundColored, setBackgroundFile]
  );

  const addOverlayFile = useCallback(
    (file: File) => {
      if (overlayCount >= maxOverlays) return;
      readFileAsDataURL(file, (dataUrl) => {
        const appendOverlay = (baseWidth: number, baseHeight: number) => {
          setOverlays((prev) => {
            if (prev.length >= maxOverlays) return prev;
            const newOverlay: ImageOverlay = {
              id: safeRandomUUID(),
              type: 'image',
              image: dataUrl,
              file,
              x: 120 + prev.length * 30,
              y: 120 + prev.length * 30,
              rotation: 0,
              baseWidth,
              baseHeight,
              scalePercent: 100,
            };
            setLastAddedImageOverlayId(newOverlay.id);
            return [...prev, newOverlay];
          });
        };
        const imageElement = new Image();
        imageElement.onload = () => {
          const dimensions = computeBaseDimensions(imageElement.naturalWidth, imageElement.naturalHeight);
          appendOverlay(dimensions.baseWidth, dimensions.baseHeight);
        };
        imageElement.onerror = () => appendOverlay(DEFAULT_IMAGE_SIZE, DEFAULT_IMAGE_SIZE);
        imageElement.src = dataUrl;
      });
    },
    [maxOverlays, overlayCount, setLastAddedImageOverlayId, setOverlays]
  );

  const handleBackgroundChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0];
      if (!file) return;
      selectBackgroundFile(file);
      event.target.value = '';
    },
    [selectBackgroundFile]
  );

  const handleOverlayChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      if (overlayCount >= maxOverlays) return;
      const file = event.target.files?.[0];
      if (!file) return;
      addOverlayFile(file);
      event.target.value = '';
    },
    [addOverlayFile, maxOverlays, overlayCount]
  );

  const triggerBackgroundSelect = useCallback(() => {
    backgroundInputRef.current?.click();
  }, []);

  const triggerOverlaySelect = useCallback(() => {
    if (overlayCount >= maxOverlays) return;
    overlayInputRef.current?.click();
  }, [maxOverlays, overlayCount]);

  const triggerOverlayCameraSelect = useCallback(() => {
    if (overlayCount >= maxOverlays) return;
    overlayCameraInputRef.current?.click();
  }, [maxOverlays, overlayCount]);

  return {
    backgroundInputRef,
    overlayInputRef,
    overlayCameraInputRef,
    handleBackgroundChange,
    handleOverlayChange,
    triggerBackgroundSelect,
    triggerOverlaySelect,
    triggerOverlayCameraSelect,
    selectBackgroundFile,
    addOverlayFile,
  };
}
