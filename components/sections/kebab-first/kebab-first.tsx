import { Reveal } from "@/components/motion/reveal";
import { SmartLink } from "@/components/ui/smart-link";
import { kebabs, menuAnchor, sections } from "@/lib/site";
import { DonerSpit } from "./doner-spit";

const kebabsLink = menuAnchor(sections.kebabs);

export function KebabFirst() {
  return (
    <section
      id="kebabs"
      aria-labelledby="kebabs-title"
      className="relative overflow-clip bg-night py-16 md:py-36"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 md:px-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-20">
        <div className="relative order-2 mx-auto w-full max-w-[22rem] lg:order-1 lg:max-w-none lg:sticky lg:top-28 lg:self-start lg:motion-reduce:static">
          <div
            aria-hidden="true"
            className="absolute inset-x-[-10%] bottom-[-4%] h-24 rounded-[50%] bg-chair/10 blur-3xl"
          />
          <DonerSpit className="relative mx-auto h-[clamp(17rem,48svh,24rem)] w-auto max-w-full lg:h-[clamp(25rem,72svh,44rem)]" />
        </div>
        <div className="order-1 min-w-0 lg:order-2">
          <Reveal>
            <p className="t-eyebrow text-chair">First on the board</p>
            <h2
              id="kebabs-title"
              className="t-sign mt-4 text-[clamp(3.4rem,13vw,8.5rem)]"
            >
              Kebab
              <br />
              <span className="text-transparent [-webkit-text-stroke:2px_var(--color-led)]">
                first.
              </span>
            </h2>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-mist md:text-xl">
              Off the spit, off the grill, into warm bread with salad and your
              sauce. Pizza, burgers and the rest are on the board too.
            </p>
          </Reveal>
          <ul className="mt-10 divide-y divide-line border-y border-line">
            {kebabs.map((item, i) => (
              <li key={item.id}>
                <Reveal delay={i * 0.05}>
                  <SmartLink
                    href={kebabsLink}
                    className="group grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 py-4 md:py-5"
                  >
                    <span className="min-w-0">
                      <span className="t-dish block text-lg leading-tight transition-colors group-hover:text-chair md:text-2xl">
                        {item.name}
                      </span>
                      <span className="mt-1 block text-xs font-semibold uppercase tracking-[0.16em] text-mist/70">
                        Kebabs
                      </span>
                    </span>
                    <span className="t-wide text-lg tabular-nums text-led md:text-2xl">
                      {item.price}
                    </span>
                  </SmartLink>
                </Reveal>
              </li>
            ))}
          </ul>
          <SmartLink
            href={kebabsLink}
            className="mt-6 inline-flex items-center gap-3 py-3 text-sm font-extrabold uppercase tracking-[0.18em] text-led transition-colors hover:text-chair"
          >
            All {kebabs.length} on the board
            <span aria-hidden="true" className="h-px w-10 bg-current" />
          </SmartLink>
        </div>
      </div>
    </section>
  );
}
