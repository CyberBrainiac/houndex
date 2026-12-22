import Image from "next/image";

export type DogPictureName =
  "sad-dog-error" | "sad-dog-not-found" | "happy-dog-hello" | "happy-dog-saved";

/**
 * A picture of the Houndex dog at the top of a full-page screen (openspec change 261222-1403, DC6).
 * The heading of the screen carries the message, so the picture has no text alternative.
 */
export function DogPicture({ name }: { name: DogPictureName }) {
  return (
    <Image
      src={`/illustrations/${name}.webp`}
      alt=""
      width={240}
      height={180}
      // The picture is always at the top of the screen.
      loading="eager"
      // The file is a small WebP file already.
      unoptimized
    />
  );
}
