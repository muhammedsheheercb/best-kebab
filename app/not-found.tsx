import type { Metadata } from "next";
import { Link } from "next-view-transitions";
import { Logo } from "@/components/brand/logo";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: true },
};

/** Shared 404 for every unmatched URL, including the menu and ordering routes. */
export default function NotFound() {
  return (
    <main className="grid min-h-[100svh] place-items-center bg-night px-6 text-center">
      <div>
        <Logo className="mx-auto h-14 w-auto" />
        <p className="t-sign led-off mt-10 text-[clamp(4rem,18vw,10rem)]">
          404
        </p>
        <p className="mx-auto mt-6 max-w-sm text-mist">
          That page isn’t on the board.
        </p>
        <Link
          href="/"
          className="mt-8 inline-flex h-12 items-center rounded-full bg-red px-6 font-extrabold uppercase tracking-wide text-white hover:bg-red-hi"
        >
          Back to the shop
        </Link>
      </div>
    </main>
  );
}
