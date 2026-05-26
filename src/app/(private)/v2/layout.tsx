import { V2AuthGate } from "@/features/global-chat/shell/V2AuthGate";
import { V2ScopeProvider } from "@/features/v2-scope/use-v2-scope";

export default function V2Layout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <V2ScopeProvider>
      <V2AuthGate>{children}</V2AuthGate>
    </V2ScopeProvider>
  );
}
