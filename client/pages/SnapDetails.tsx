import MobileShell from "@/components/layout/MobileShell";
import { snapsStore, SnapItem } from "@/data/snaps";
import { useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";

export default function SnapDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const item: SnapItem | undefined = useMemo(
    () => snapsStore.all().find((s) => s.id === id),
    [id],
  );

  if (!item) {
    return (
      <MobileShell>
        <div className="mx-auto max-w-sm text-center py-24">
          <h1 className="text-2xl font-bold mb-2">Snap not found</h1>
          <Button variant="secondary" onClick={() => navigate(-1)}>
            Go back
          </Button>
        </div>
      </MobileShell>
    );
  }

  const images =
    item.images && item.images.length
      ? item.images
      : item.image
        ? [item.image]
        : [];

  return (
    <MobileShell>
      <h1 className="mb-3 text-2xl font-bold">Snap Details</h1>
      {/* Gallery */}
      {images.length > 0 ? (
        <div className="-mx-4 mb-4 px-4">
          <div className="flex gap-3 overflow-x-auto pb-1">
            {images.map((src, idx) => (
              <div
                key={idx}
                className="relative h-44 w-64 shrink-0 overflow-hidden rounded-xl border bg-card shadow-sm"
              >
                <img src={src} alt="" className="h-full w-full object-cover" />
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* Description */}
      {item.description ? (
        <div className="rounded-xl border bg-card p-4 shadow-sm">
          <h2 className="mb-1 text-lg font-semibold">Description</h2>
          <p className="text-sm text-muted-foreground whitespace-pre-wrap">
            {item.description}
          </p>
        </div>
      ) : null}

      {/* Audio */}
      {item.audio ? (
        <div className="mt-4 rounded-xl border bg-card p-4 shadow-sm">
          <h2 className="mb-2 text-lg font-semibold">Voice note</h2>
          <audio controls src={item.audio} className="w-full" />
        </div>
      ) : null}

      <div className="mt-6 text-xs text-muted-foreground">
        <div>Created: {new Date(item.createdAt).toLocaleString()}</div>
        {item.location ? <div>Location: {item.location}</div> : null}
        <div>Status: {item.status}</div>
      </div>
    </MobileShell>
  );
}
