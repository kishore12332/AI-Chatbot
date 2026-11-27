import type { Metadata } from "next";
import BackLink from "@/components/kiosk/BackLink";
import VoiceCheck from "@/components/kiosk/VoiceCheck";

export const metadata: Metadata = {
  title: "Voice & Mic Check · Mahabalipuram Tourism Guide",
  robots: { index: false, follow: false },
};

/** Hidden diagnostic page to verify TTS voices and microphone across all 7 languages. */
export default function VoiceCheckPage() {
  return (
    <main className="mx-auto w-full max-w-[960px] px-4 pb-12 pt-4 sm:px-6 lg:px-8 lg:pt-6">
      <BackLink href="/" label="home" />
      <div className="mt-4">
        <VoiceCheck />
      </div>
    </main>
  );
}
