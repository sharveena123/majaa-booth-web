import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function GalleryShareLinksForm({
  websiteUrl,
  whatsappUrl,
  saving,
  onSave,
}: {
  websiteUrl: string;
  whatsappUrl: string;
  saving?: boolean;
  onSave: (values: { galleryShareWebsiteUrl: string; galleryShareWhatsappUrl: string }) => Promise<void>;
}) {
  const [website, setWebsite] = useState(websiteUrl);
  const [whatsapp, setWhatsapp] = useState(whatsappUrl);

  return (
    <div className="space-y-3">
      <Field
        label="Website URL"
        hint="Guests see “Visit our website” on session share pages when set."
        value={website}
        placeholder="https://yourbusiness.com"
        onChange={setWebsite}
      />
      <Field
        label="WhatsApp URL"
        hint="Guests see a WhatsApp button when set (e.g. https://wa.me/60123456789)."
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
  onChange,
}: {
  label: string;
  hint: string;
  value: string;
  placeholder: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="text-xs font-medium text-muted-foreground">{label}</label>
      <Input value={value} placeholder={placeholder} className="mt-1 bg-background/60 font-mono text-sm" onChange={(e) => onChange(e.target.value)} />
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}
