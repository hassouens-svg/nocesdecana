import { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useWedding } from "@/hooks/useWedding";
import { isFeatureEnabled } from "@/lib/featureFlags";

// Bloque l'accès direct par URL à un module masqué par l'admin.
export function FeatureGate({ feature, children }: { feature: string; children: ReactNode }) {
  const { wedding, loading } = useWedding();

  if (loading || !wedding) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-6 h-6 animate-spin text-gold-dark" />
      </div>
    );
  }

  if (!isFeatureEnabled(wedding, feature)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}
