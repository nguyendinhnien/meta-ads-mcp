import { V2ScopeProvider } from "@/features/v2-scope/use-v2-scope";

export default function V2Layout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <V2ScopeProvider>{children}</V2ScopeProvider>;
}

