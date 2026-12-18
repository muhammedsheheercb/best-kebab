import { Footer } from "@/components/layout/footer";
import { MobileBar } from "@/components/layout/mobile-bar";
import { Nav } from "@/components/layout/nav";
import { CursorGlow } from "@/components/motion/cursor-glow";
import { ScrollProgress } from "@/components/motion/scroll-progress";
import { SmoothScroll } from "@/components/motion/smooth-scroll";
import { BigThree } from "@/components/sections/big-three";
import { BoardTeaser } from "@/components/sections/board-teaser";
import { Deals } from "@/components/sections/deals";
import { FindUs } from "@/components/sections/find-us";
import { Hero } from "@/components/sections/hero/hero";
import { KebabFirst } from "@/components/sections/kebab-first/kebab-first";
import { LedTicker } from "@/components/sections/led-ticker";
import { Story } from "@/components/sections/story";

export default function Home() {
  return (
    <>
      <SmoothScroll />
      <ScrollProgress />
      <CursorGlow />
      <Nav />
      <main>
        <Hero />
        <LedTicker />
        <BigThree />
        <KebabFirst />
        <Story />
        <BoardTeaser />
        <Deals />
        <FindUs />
      </main>
      <Footer />
      <MobileBar />
    </>
  );
}
