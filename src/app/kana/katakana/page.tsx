import { AppShell } from "@/components/AppShell";
import { KanaModuleClient } from "@/components/KanaModuleClient";

export default function KatakanaPage() {
  return (
    <AppShell
      title="Belajar Katakana (カタカナ)"
      subtitle="Katakana lengkap, kata serapan asing, tanda vokal panjang (ー), dan pembedaan huruf mirip (シ/ツ, ソ/ン)."
    >
      <KanaModuleClient script="katakana" />
    </AppShell>
  );
}
