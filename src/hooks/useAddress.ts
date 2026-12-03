import { useEffect, useState } from "react";
import { reverseGeocode, type Address } from "@/lib/geocode";
import type { LatLon } from "@/lib/geo";

export type AddressState =
  { status: "off" } | { status: "loading" } | { status: "done"; address: Address | null } | { status: "error" };

/**
 * Address of a point, looked up only when `enabled` (the user opted in).
 * Lookups are queued (1 per second): a higher `priority` is answered first.
 */
export function useAddress(point: LatLon | undefined, enabled: boolean, lang: string, priority = 0): AddressState {
  const latitude = enabled ? point?.latitude : undefined;
  const longitude = enabled ? point?.longitude : undefined;
  const key = latitude !== undefined && longitude !== undefined ? `${latitude},${longitude},${lang}` : null;
  const [result, setResult] = useState<{ key: string; state: AddressState } | null>(null);

  useEffect(() => {
    if (latitude === undefined || longitude === undefined) return;
    const requestKey = `${latitude},${longitude},${lang}`;
    // Aborted when the point or the language changes, so stale lookups leave the queue.
    const controller = new AbortController();
    reverseGeocode(latitude, longitude, lang, { priority, signal: controller.signal }).then(
      (address) => setResult({ key: requestKey, state: { status: "done", address } }),
      () => !controller.signal.aborted && setResult({ key: requestKey, state: { status: "error" } }),
    );
    return () => controller.abort();
  }, [latitude, longitude, lang, priority]);

  if (!key) return { status: "off" };
  return result?.key === key ? result.state : { status: "loading" };
}
