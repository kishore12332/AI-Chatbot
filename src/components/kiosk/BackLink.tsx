import Link from "next/link";
import { Tx } from "@/components/i18n/LanguageProvider";
import type { MsgKey } from "@/lib/i18n";
import { IconArrowLeft } from "./icons";

/** The rounded "← Back" chip used at the top-left of every inner screen. `label` is a translation key. */
export default function BackLink({ href, label }: { href: string; label: MsgKey }) {
  return (
    <Link href={href} className="back-link glass-strong press text-ink">
      <IconArrowLeft size={20} />
      <Tx k={label} />
    </Link>
  );
}
