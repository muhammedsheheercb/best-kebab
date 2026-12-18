import { cva, type VariantProps } from "class-variance-authority";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ArrowIcon } from "./icons";
import { SmartLink } from "./smart-link";

const wide = { fontVariationSettings: '"wdth" 112' } as const;

const orderButton = cva(
  "group relative inline-flex items-center justify-center gap-2 rounded-full bg-red font-extrabold uppercase tracking-wide text-white shadow-[0_0_0_1px_rgb(255_255_255/0.08)_inset,0_12px_40px_-10px_rgb(227_36_27/0.8)] transition-[background-color,transform,box-shadow] duration-300 hover:bg-red-hi hover:shadow-[0_0_0_1px_rgb(255_255_255/0.15)_inset,0_14px_50px_-8px_rgb(227_36_27/1)] active:scale-[0.98]",
  {
    variants: {
      size: {
        sm: "h-10 px-5 text-sm",
        md: "h-12 px-6 text-[0.95rem]",
        lg: "h-14 px-8 text-base",
      },
    },
    defaultVariants: { size: "md" },
  },
);

const ghostButton = cva(
  "inline-flex items-center justify-center gap-2 rounded-full border border-led/25 font-bold uppercase tracking-wide text-led transition-colors duration-300 hover:border-led/60 hover:bg-led/5",
  {
    variants: {
      size: {
        sm: "h-10 px-4 text-sm",
        md: "h-12 px-5 text-[0.95rem]",
        lg: "h-14 px-7 text-base",
      },
    },
    defaultVariants: { size: "md" },
  },
);

interface ButtonLinkProps {
  href: string;
  children?: ReactNode;
  className?: string;
}

export function OrderButton({
  href,
  children = "Order now",
  size,
  className,
}: ButtonLinkProps & VariantProps<typeof orderButton>) {
  return (
    <SmartLink
      href={href}
      external
      className={cn(orderButton({ size }), className)}
      style={wide}
    >
      {children}
      <ArrowIcon className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" />
    </SmartLink>
  );
}

export function GhostButton({
  href,
  children,
  size,
  external = false,
  className,
}: ButtonLinkProps &
  VariantProps<typeof ghostButton> & { external?: boolean }) {
  return (
    <SmartLink
      href={href}
      external={external}
      className={cn(ghostButton({ size }), className)}
      style={wide}
    >
      {children}
    </SmartLink>
  );
}
