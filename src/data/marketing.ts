import { Camera, Layers, Sparkles, LayoutTemplate, QrCode, type LucideIcon } from "lucide-react";

export const BRAND_NAME = "MajaaBooth";

export const navLinks = [
  { label: "Features", id: "features" },
  { label: "How It Works", id: "how-it-works" },
  { label: "Contact Us", id: "contact" },
  { label: "FAQ", id: "faq" },
];

/** International format, no + (override with VITE_WHATSAPP_NUMBER in .env) */
const WHATSAPP_MSISDN =
  (import.meta.env.VITE_WHATSAPP_NUMBER as string | undefined)?.replace(/\D/g, "") || "601155846015";

const WHATSAPP_QUOTE_TEXT = `Hi ${BRAND_NAME}, I'd like a quotation.`;

export const WHATSAPP_QUOTE_URL = `https://wa.me/${WHATSAPP_MSISDN}?text=${encodeURIComponent(WHATSAPP_QUOTE_TEXT)}`;

export const features: { icon: LucideIcon; title: string; desc: string }[] = [
  { icon: Camera, title: "Photo Booth", desc: "Canon and webcam capture with professional, studio-grade printing." },
  { icon: Layers, title: "Lenticular", desc: "Specialized lenticular photo workflows, built in." },
  { icon: Sparkles, title: "AI Photobooth", desc: "AI-generated scenes and creative portraits in seconds." },
  { icon: LayoutTemplate, title: "Layout Designer", desc: "Custom photo strips with precise print alignment." },
  { icon: QrCode, title: "Cloud QR", desc: "Instant gallery access with background uploads." },
];

export const faqs = [
  { q: "What is MajaaBooth?", a: "MajaaBooth is an all-in-one photo booth platform: a desktop app that runs your booth, plus a web dashboard to manage machines, galleries, and AI." },
  { q: "What hardware do I need?", a: "A Windows PC, a digital camera or webcam from any major brand (Canon, Sony, Nikon, and others — not Canon-only), and a compatible printer such as DNP. A touchscreen is recommended." },
  { q: "How does device activation work?", a: "Each machine is activated with a license from your dashboard. You can transfer or revoke licenses at any time." },
  { q: "Can I use multiple machines?", a: "Yes. Plans include different machine allowances, and every machine is managed from one dashboard." },
  { q: "How do feature permissions work?", a: "Features like Video, Lenticular, and AI are enabled per machine based on your plan, so each booth only shows what it should." },
  { q: "Where are my event photos stored?", a: "Photos are saved locally first and uploaded in the background to secure cloud galleries for QR delivery." },
  { q: "Can guests download without an account?", a: "Yes. Guests scan a QR code and download directly — no sign-up needed." },
  { q: "What happens when my subscription expires?", a: "Machines lock premium features until renewal. Your existing galleries and settings are kept safe." },
  { q: "Can I manage my booths from the web?", a: "Yes. The dashboard shows machine status, AI usage, and cloud galleries across all your booths." },
  { q: "Can MajaaBooth support offline events?", a: "Yes. The booth runs fully offline and syncs uploads automatically once a connection returns." },
];
