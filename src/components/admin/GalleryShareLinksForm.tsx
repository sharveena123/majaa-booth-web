import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export function GalleryShareLinksForm({
  websiteUrl,
  whatsappUrl,
  marqueeHeaderText,
  saving,
  onSave,
}: {
  websiteUrl: string;
  whatsappUrl: string;
  marqueeHeaderText: string;
  saving?: boolean;
  onSave: (values: {
    galleryShareWebsiteUrl: string;
    galleryShareWhatsappUrl: string;
    galleryMarqueeHeaderText: string;
  }) => Promise<void>;
}) {
  const [website, setWebsite] = useState(websiteUrl);
  const [whatsapp, setWhatsapp] = useState(whatsappUrl);
  const [headerText, setHeaderText] = useState(marqueeHeaderText);

  return (
    <div className="space-y-3">
      <Field
        label="Header text (marquee)"
        hint="Scrolling line at the top of guest gallery pages . Leave blank if not needed. "
        value={headerText}
        placeholder="THANK YOU FOR VISITING — BOOK AGAIN AT …"
        multiline
        onChange={setHeaderText}
      />
      <Field
        label="Website URL"
        hint="Guests see “Visit our website” on session share pages when set."
        value={website}
        placeholder="https://yourbusiness.com"
        onChange={setWebsite}
      />
      <Field
        label="WhatsApp URL"
        hint="Guests see a WhatsApp us button when set "
        value={whatsapp}
        placeholder="https://wa.me/…"
        onChange={setWhatsapp}
      />
      <Button
        type="button"
        size="sm"
        disabled={saving}
        onClick={() =>
          onSave({
            galleryShareWebsiteUrl: website.trim(),
            galleryShareWhatsappUrl: whatsapp.trim(),
            galleryMarqueeHeaderText: headerText.trim(),
          })
        }
      >
        {saving ? "Saving…" : "Save gallery links"}
      </Button>
    </div>
  );
}

function Field({
  label,
  hint,
  value,
  placeholder,
  multiline,
  onChange,
}: {
  label: string;
  hint: string;
  value: string;
  placeholder: string;
  multiline?: boolean;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      {multiline ? (
        <Textarea
          value={value}
          placeholder={placeholder}
          className="mt-1 min-h-[72px] resize-y bg-background/60 text-sm"
          maxLength={200}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <Input
          value={value}
          placeholder={placeholder}
          className="mt-1 bg-background/60 font-mono text-sm"
          onChange={(e) => onChange(e.target.value)}
        />
      )}
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}