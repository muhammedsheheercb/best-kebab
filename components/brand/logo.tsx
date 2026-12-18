import Image from "next/image";

export function Logo({
  className,
  title = "The Best Pizza & Kebab House",
  priority = false,
}: {
  className?: string;
  title?: string;
  priority?: boolean;
}) {
  return (
    <Image
      src="/brand/logo.webp"
      alt={title}
      width={1676}
      height={921}
      sizes="(min-width: 768px) 320px, 200px"
      priority={priority}
      className={className}
    />
  );
}
