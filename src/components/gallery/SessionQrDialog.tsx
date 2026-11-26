import { QRCodeSVG } from "qrcode.react";
import { Dialog, DialogContent, DialogDescription } from "@/components/ui/dialog";

export function SessionQrDialog({
  open,
  onOpenChange,
  url,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  url: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[380px] border-purple-500/25 bg-gradient-to-b from-[#1a0a30] to-[#120722] text-white sm:rounded-[28px]">
        <DialogDescription className="sr-only">QR code to open this session on another device</DialogDescription>
        <div className="flex flex-col items-center gap-4 pb-1 pt-1">
          <div className="rounded-[20px] bg-white p-3.5">
            <QRCodeSVG value={url} size={220} level="M" fgColor="#120722" aria-label="QR code for this session" />
          </div>
          <p className="text-sm text-purple-200/80">Scan to open this session</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}