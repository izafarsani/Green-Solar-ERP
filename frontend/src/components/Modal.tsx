import { X } from "lucide-react";

interface ModalProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

export default function Modal({ title, onClose, children }: ModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1C32]/60 p-4">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[12px] border border-[#E4E7EC] bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between gap-4 border-b border-[#E4E7EC] pb-3">
          <h3 className="text-base font-bold text-[#14243A]">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-[#5F687C] hover:bg-[#EFF1F4] hover:text-[#14243A]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
