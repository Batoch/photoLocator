import { useEffect, useState } from "react";
import { reverseGeocode, type Address } from "@/lib/geocode";
import type { LatLon } from "@/lib/geo";

export type AddressState =
  { status: "off" } | { status: "loading" } | { status: "done"; address: Address | null } | { status: "error" };

/** Address of a point, looked up only when `enabled` (the user opted in). */
export function useAddress(point: LatLon | undefined, enabled: boolean, lang: string): AddressState {
  const latitude = enabled ? point?.latitude : undefined;
  const longitude = enabled ? point?.longitude : undefined;
  const key = latitude !== undefined && longitude !== undefined ? `${latitude},${longitude},${lang}` : null;
  const [result, setResult] = useState<{ key: string; state: AddressState } | null>(null);

  useEffect(() => {
    if (latitude === undefined || longitude === undefined) return;
    const requestKey = `${latitude},${longitude},${lang}`;
    let cancelled = false;
    reverseGeocode(latitude, longitude, lang).then(
      (address) => !cancelled && setResult({ key: requestKey, state: { status: "done", address } }),
      () => !cancelled && setResult({ key: requestKey, state: { status: "error" } }),
    );
    return () => {
      cancelled = true;
    };
  }, [latitude, longitude, lang]);

  if (!key) return { status: "off" };
  return result?.key === key ? result.state : { status: "loading" };
}
