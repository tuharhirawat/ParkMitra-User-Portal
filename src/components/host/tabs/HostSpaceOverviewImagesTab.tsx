import { Button } from "@/components/ui/button";
import { Space } from "@/types/host";
import { ImagePlus, X } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import api, { getErrorMessage } from "@/services/api";

interface HostSpaceOverviewImagesTabProps {
  space: Space;
  onChanged: () => void;
}

const HostSpaceOverviewImagesTab = ({
  space,
  onChanged,
}: HostSpaceOverviewImagesTabProps) => {
  const [uploadingImage, setUploadingImage] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = Array.from(e.target.files || []);

    if ((space.imageUrls?.length || 0) + files.length > 5) {
      toast.error("Maximum 5 images per listing");
      return;
    }

    setUploadingImage(true);

    try {
      await Promise.all(
        files.map(async (file) => {
          if (file.size > 5 * 1024 * 1024) {
            toast.error("Each image under 5MB");
            return;
          }

          const formData = new FormData();
          formData.append("file", file);
          formData.append("spaceId", space.id);

          await api.post("/ImageUpload/UploadListingImage", formData);
        })
      );

      toast.success("Images updated!");
      onChanged();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploadingImage(false);

      if (imageInputRef.current) {
        imageInputRef.current.value = "";
      }
    }
  };

  const handleRemoveImage = async (index: number) => {
    const imageUrl = space.imageUrls[index];

    if (!imageUrl) return;

    try {
      await api.delete("/ImageUpload/RemoveListingImage", {
        data: {
          spaceId: space.id,
          imageUrl,
        },
      });

      toast.success("Image removed");
      onChanged();
    } catch (err: unknown) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="bg-card border border-border rounded-card p-4 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-display font-semibold text-foreground tabular-nums">
          Photos ({space.imageUrls?.length || 0}/5)
        </h3>

        <Button
          size="sm"
          variant="outline"
          className="gap-1.5 min-h-[44px] sm:min-h-[38px]"
          disabled={uploadingImage}
          onClick={() => imageInputRef.current?.click()}
        >
          <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
          {uploadingImage ? "Uploading..." : "Add Images"}
        </Button>

        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={handleImageUpload}
        />
      </div>

      {space.imageUrls && space.imageUrls.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {space.imageUrls.map((url, i) => (
            <div
              key={i}
              className="relative aspect-[16/10] rounded-media overflow-hidden border border-border bg-muted group"
            >
              <img
                src={url}
                alt={`${space.title} photo ${i + 1}`}
                className="w-full h-full object-cover"
              />

              <button
                type="button"
                aria-label={`Remove photo ${i + 1}`}
                onClick={() => handleRemoveImage(i)}
                className="absolute top-1.5 right-1.5 bg-destructive text-destructive-foreground rounded-control p-1.5 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring transition-opacity [transition-duration:150ms]"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          No photos yet — add up to 5 to help renters recognize the space.
        </p>
      )}
    </div>
  );
};

export default HostSpaceOverviewImagesTab;