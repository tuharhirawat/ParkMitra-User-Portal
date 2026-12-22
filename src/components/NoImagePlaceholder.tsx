import { ImageOff } from "lucide-react";

const NoImagePlaceholder = () => {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 bg-muted px-3 text-muted-foreground">
      <ImageOff className="w-6 h-6 sm:w-7 sm:h-7 stroke-[1.5] shrink-0" aria-hidden="true" />

      <span className="text-xs font-medium text-center leading-tight">
        No Image Available
      </span>
    </div>
  );
};

export default NoImagePlaceholder;