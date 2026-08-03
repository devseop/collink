import { useRef, useState } from 'react';
import BottomSheet from '../../../components/BottomSheet';

type MediaUploadSheetProps = {
  isOpen: boolean;
  title: string;
  accept: string;
  onOpenChange: (isOpen: boolean) => void;
  onSelectFile: (file: File) => void;
  onBack?: () => void;
};

export default function MediaUploadSheet({
  isOpen,
  title,
  accept,
  onOpenChange,
  onSelectFile,
  onBack,
}: MediaUploadSheetProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const selectFile = (file?: File) => {
    if (!file) return;
    onSelectFile(file);
    onOpenChange(false);
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      title={title}
      onBack={onBack}
      showCloseButton
      overlayClassName="bg-black/45"
      contentClassName="px-4 pb-4 pt-4"
    >
      <button
        type="button"
        className={`flex h-[170px] w-full flex-col items-center justify-center rounded-lg border border-dashed text-center transition-colors ${
          isDragging ? 'border-[#6FD34B] bg-[#F4FFE9]' : 'border-[#B8B8B8] bg-white'
        }`}
        onClick={() => inputRef.current?.click()}
        onDragEnter={(event) => {
          event.preventDefault();
          setIsDragging(true);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setIsDragging(false);
          selectFile(event.dataTransfer.files?.[0]);
        }}
      >
        <span className="relative mb-4 block h-8 w-6 border-2 border-[#111111]" aria-hidden>
          <span className="absolute -right-[2px] -top-[2px] h-3 w-3 border-b-2 border-l-2 border-[#111111] bg-white" />
        </span>
        <span className="text-[14px] font-medium leading-[1.4] text-[#111111]">
          파일을 선택하거나 드래그하여<br />업로드를 진행해주세요.
        </span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(event) => {
          selectFile(event.target.files?.[0]);
          event.target.value = '';
        }}
      />
    </BottomSheet>
  );
}
