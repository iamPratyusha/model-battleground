import { useRef } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import "./Site.css";

gsap.registerPlugin(useGSAP);

const stages = [
  { index: "A", title: "First answer", note: "Waiting for a prompt" },
  { index: "B", title: "Second answer", note: "Waiting for a prompt" },
  { index: "C", title: "Third answer", note: "Waiting for a prompt" },
];

export function Site() {
  const siteRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const motion = gsap.matchMedia();
      motion.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("[data-enter]", {
          y: 14,
          autoAlpha: 0,
          duration: 0.55,
          stagger: 0.08,
          ease: "power2.out",
        });
      });

      return () => motion.revert();
    },
    { scope: siteRef },
  );

  return (
    <div className="site" id="top" ref={siteRef}>
      <a className="skip-link" href="#content">
        Skip to content
      </a>

      <header className="site-header">
        <a className="wordmark" href="#top" aria-label="Model Battleground home">
          <span className="wordmark__symbol" aria-hidden="true">
            MB
          </span>
          <span className="wordmark__name">
            Model
            <br />
            Battleground
          </span>
        </a>
        <nav aria-label="Primary navigation">
          <a href="#format">The format</a>
          <a href="#key-handling">Key handling</a>
        </nav>
        <span className="site-header__edition">Independent model testing</span>
      </header>

      <main id="content">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero__copy">
            <p className="eyebrow" data-enter>
              Compare models / keep control
            </p>
            <h1 className="hero__title" data-enter id="hero-title">
              Model
              <br />
              Battleground
            </h1>
            <p className="hero__description" data-enter>
              Give several AI models the same prompt. Compare their answers,
              speed, and cost using your own provider keys.
            </p>
            <div className="hero__actions" data-enter>
              <a className="action-link" href="#format">
                See how a battle works
              </a>
              <span className="status" role="status">
                <span className="status__dot" aria-hidden="true" />
                Foundation in progress
              </span>
            </div>
          </div>

          <div
            aria-label="One prompt branches into separate model answers"
            className="flow-map"
            data-enter
            role="img"
          >
            <div className="flow-map__source">
              <span className="micro-label">01 / Shared input</span>
              <p>One prompt. Sent unchanged.</p>
            </div>
            <div className="flow-map__branches" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            <ol className="flow-map__lanes">
              {stages.map((stage) => (
                <li className="flow-lane" key={stage.index}>
                  <span className="flow-lane__index">{stage.index}</span>
                  <span className="flow-lane__content">
                    <span className="flow-lane__title">{stage.title}</span>
                    <span className="flow-lane__note">{stage.note}</span>
                  </span>
                  <span className="flow-lane__state">Stand by</span>
                </li>
              ))}
            </ol>
            <div className="flow-map__footer">
              <span>Same conditions</span>
              <span>Independent results</span>
            </div>
          </div>

          <span aria-hidden="true" className="hero__index">
            MB / 001
          </span>
        </section>

        <section className="manifesto section-wrap" id="format">
          <div className="section-heading">
            <p className="eyebrow">01 / A fair comparison</p>
            <h2>One input. Every answer on its own merits.</h2>
          </div>
          <div className="manifesto__detail">
            <p>
              A battle starts with a prompt you choose. Each selected model gets
              the same input, so you can judge the response without the noise of
              a leaderboard or a brand name.
            </p>
            <ul className="signal-list" aria-label="What a battle will compare">
              <li>Response quality</li>
              <li>Time to first token</li>
              <li>Generation speed</li>
              <li>Estimated cost</li>
            </ul>
          </div>
        </section>

        <section
          className="privacy section-wrap"
          id="key-handling"
          aria-labelledby="privacy-title"
        >
          <p className="eyebrow">02 / Your credentials</p>
          <div className="privacy__body">
            <h2 id="privacy-title">Your key stays on your side.</h2>
            <p>
              The planned connection model keeps provider keys in page memory
              and sends requests directly to supported providers. This website
              will not store or relay those keys.
            </p>
            <span className="privacy__note">
              No account required / no key storage
            </span>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <a className="wordmark wordmark--footer" href="#top">
          <span className="wordmark__symbol" aria-hidden="true">
            MB
          </span>
          <span className="wordmark__name">Model Battleground</span>
        </a>
        <p>Independent comparisons start with an honest prompt.</p>
        <a href="#top">Back to top</a>
      </footer>
    </div>
  );
}
