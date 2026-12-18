import { Link } from "next-view-transitions";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import { excludedRoutes } from "@/lib/site";

type SmartLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  children?: ReactNode;
  /** Open in a new tab. Only applied to off-site destinations. */
  external?: boolean;
};

const excluded = Object.values(excludedRoutes);

/** Routes deliberately left unbuilt: they must answer with a real 404. */
const isExcluded = (href: string) =>
  excluded.some((route) => href === route || href.startsWith(`${route}#`));

const isInternalRoute = (href: string) =>
  href.startsWith("/") && !href.startsWith("//");

/**
 * In-app routes go through the view-transition aware `Link`. Excluded routes
 * stay plain anchors so clicking them is a full document request that
 * returns HTTP 404 (and nothing prefetches them). In-page anchors, `tel:` and
 * off-site URLs are plain anchors too.
 */
export function SmartLink({
  href,
  external = false,
  children,
  ...rest
}: SmartLinkProps) {
  if (isInternalRoute(href) && !isExcluded(href)) {
    return (
      <Link href={href} {...rest}>
        {children}
      </Link>
    );
  }
  const offSite = external && !isInternalRoute(href);
  return (
    <a
      href={href}
      {...(offSite ? { target: "_blank", rel: "noopener" } : {})}
      {...rest}
    >
      {children}
    </a>
  );
}
