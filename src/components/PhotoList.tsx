import { AlertCircle, Image as ImageIcon, Link2, Loader2, MapPinOff, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { useAddress } from "@/hooks/useAddress";
import { locationOf, type PhotoEntry } from "@/hooks/usePhotos";
import { useI18n } from "@/i18n";
import { formatDecimal } from "@/lib/geo";
import { cn } from "@/lib/utils";

interface Props {
  photos: PhotoEntry[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
  addressesEnabled: boolean;
}

export function PhotoList({ photos, selectedId, onSelect, onRemove, addressesEnabled }: Props) {
  return (
    <Card className="overflow-hidden" data-testid="photo-list">
      <ul className="max-h-[320px] divide-y divide-border overflow-y-auto">
        {photos.map((photo, index) => (
          <PhotoItem
            key={photo.id}
            photo={photo}
            number={index + 1}
            selected={photo.id === selectedId}
            onSelect={onSelect}
            onRemove={onRemove}
            addressesEnabled={addressesEnabled}
          />
        ))}
      </ul>
    </Card>
  );
}

function PhotoItem({
  photo,
  number,
  selected,
  onSelect,
  onRemove,
  addressesEnabled,
}: {
  photo: PhotoEntry;
  number: number;
  selected: boolean;
  onSelect: (id: string) => void;
  onRemove: (id: string) => void;
  addressesEnabled: boolean;
}) {
  const { t, lang } = useI18n();
  const location = locationOf(photo);
  const address = useAddress(location, addressesEnabled, lang);
  const name = photo.file?.name ?? t("sharedLocation");

  let subtitle: string;
  if (photo.status === "loading") subtitle = t("analyzing");
  else if (photo.status === "error") subtitle = t("statusError");
  else if (photo.status === "noGps") subtitle = t("statusNoGps");
  else if (address.status === "done" && address.address) subtitle = address.address.label;
  else subtitle = formatDecimal(location!);

  return (
    <li
      className={cn("flex items-center gap-3 px-3 py-2", selected ? "bg-primary/10" : "hover:bg-muted/40")}
      data-testid={`photo-item-${number}`}
    >
      <button
        type="button"
        className="flex min-w-0 flex-1 items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md"
        aria-current={selected}
        onClick={() => onSelect(photo.id)}
      >
        <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-md bg-muted">
          {photo.preview ? (
            <img src={photo.preview.url} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="flex h-full w-full items-center justify-center text-muted-foreground">
              {!photo.file ? <Link2 className="h-4 w-4" /> : <ImageIcon className="h-4 w-4" />}
            </span>
          )}
          <span
            className={cn(
              "absolute bottom-0 left-0 rounded-tr-md px-1 text-[10px] font-semibold text-white",
              location ? "bg-[var(--marker)]" : "bg-muted-foreground",
            )}
          >
            {number}
          </span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{name}</span>
          <span
            className={cn(
              "flex items-center gap-1 truncate text-xs",
              location ? "text-muted-foreground" : "text-destructive",
            )}
          >
            {photo.status === "loading" && <Loader2 className="h-3 w-3 animate-spin" />}
            {photo.status === "noGps" && <MapPinOff className="h-3 w-3" />}
            {photo.status === "error" && <AlertCircle className="h-3 w-3" />}
            <span className="truncate">{subtitle}</span>
          </span>
        </span>
      </button>
      <button
        type="button"
        className="shrink-0 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={t("removePhoto", { name })}
        title={t("removePhoto", { name })}
        onClick={() => onRemove(photo.id)}
      >
        <X className="h-4 w-4" />
      </button>
    </li>
  );
}
