import { AppShell } from "@/components/AppShell";
import { KanaModuleClient } from "@/components/KanaModuleClient";

export default function HiraganaPage() {
  return (
    <AppShell
      title="Belajar Hiragana (ひらがな)"
      subtitle="46 karakter dasar, dakuten, handakuten, yōon, sokuon, audio, kuis, dan latihan menulis."
    >
      <KanaModuleClient script="hiragana" />
    </AppShell>
  );
}
