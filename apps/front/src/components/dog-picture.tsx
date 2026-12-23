import Image from "next/image";

export type DogPictureName =
  | "sad-dog-error"
  | "sad-dog-not-found"
  | "happy-dog-hello"
  | "happy-dog-saved"
  | "happy-dog-found";

export interface DogPictureProps {
  name: DogPictureName;
  /** Another width than 240px. The height follows it. */
  className?: string;
  /** `lazy` for a picture at the end of a long page. */
  loading?: "eager" | "lazy";
}

/**
 * A picture of the Houndex dog above or next to a heading (openspec change 261222-1403, DC6).
 * The heading carries the message, so the picture has no text alternative.
 */
export function DogPicture({
  name,
  className,
  loading = "eager",
}: DogPictureProps) {
  return (
    <Image
      src={`/illustrations/${name}.webp`}
      alt=""
      width={240}
      height={180}
      className={className}
      loading={loading}
      // The file is a small WebP file already.
      unoptimized
    />
  );
}
