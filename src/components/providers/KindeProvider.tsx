'use client';

import { KindeProvider as KindeProviderCore } from "@kinde-oss/kinde-auth-nextjs";

export function KindeProvider({ children }: { children: React.ReactNode }) {
  return (
    <KindeProviderCore>
      {children}
    </KindeProviderCore>
  );
} 