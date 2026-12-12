import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, GlassWater, Leaf } from "lucide-react";
import { Button } from "@/components/ui/button";
import { products } from "@/lib/products";

export const Route = createFileRoute("/collection")({
  head: () => ({
    meta: [
      { title: "The Collection — OAKEN" },
      {
        name: "description",
        content:
          "Meet BLOOM, SUNWILD and ROOT — three botanical sparkling blends taking shape in the OAKEN collection.",
      },
      { property: "og:title", content: "The Collection — OAKEN" },
      {
        property: "og:description",
        content:
          "Three blends. A world of possibility. Discover the OAKEN botanical collection in development.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Collection,
});

function Collection() {
  return (
    <main id="main-content" className="collection-page">
      <header className="collection-intro">
        <div className="section-inner">
          <p className="eyebrow">The botanical collection</p>
          <h1 className="section-heading">
            Three blends.
            <br />A world of <em>possibility.</em>
          </h1>
          <p className="collection-intro-copy">
            Fruit, herbs, roots and a little unexpected magic. Every OAKEN blend begins with an
            interesting ingredient — and the curiosity to see where it might lead.
          </p>
          <ul className="collection-meta">
            <li>
              <span>Blends</span>
              <strong>Three</strong>
            </li>
            <li>
              <span>Stage</span>
              <strong>In development</strong>
            </li>
            <li>
              <span>Availability</span>
              <strong>Not yet available</strong>
            </li>
          </ul>
        </div>
      </header>

      <section className="blends" aria-label="OAKEN blends">
        {products.map((product, index) => (
          <article
            className={`blend ${index % 2 === 1 ? "blend-reverse" : ""}`}
            key={product.name}
            id={product.name.toLowerCase()}
          >
            <div className="blend-photo">
              <img
                src={product.image}
                alt={`OAKEN ${product.name} concept can with ${product.ingredients}`}
                loading={index === 0 ? "eager" : "lazy"}
              />
              <span className="blend-number" aria-hidden="true">
                {product.number}
              </span>
            </div>
            <div className="blend-copy">
              <p className="eyebrow">Blend {product.number}</p>
              <h2 className="blend-name">{product.name}</h2>
              <p className="blend-profile">{product.profile}</p>
              <p className="blend-description">{product.description}</p>
              <ul className="blend-notes">
                {product.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
              <p className="blend-serve">
                <GlassWater strokeWidth={1} aria-hidden="true" />
                {product.serve}
              </p>
            </div>
          </article>
        ))}
      </section>

      <section className="blend-index" aria-labelledby="blend-index-title">
        <div className="section-inner">
          <div className="blend-index-top">
            <h2 id="blend-index-title">The three, side by side.</h2>
            <p className="eyebrow">The collection at a glance</p>
          </div>
          <ul className="blend-index-list">
            {products.map((product) => (
              <li className="blend-index-item" key={product.name}>
                <h3>{product.name}</h3>
                <p className="blend-index-ingredients">{product.ingredients}</p>
                <p className="blend-index-profile">{product.profile}</p>
              </li>
            ))}
          </ul>
          <p className="blend-index-note">
            <Leaf strokeWidth={1} aria-hidden="true" /> Proposed blends and packaging. The collection
            is still taking shape and is not yet available.
          </p>
        </div>
      </section>

      <section className="collection-cta">
        <div className="section-inner">
          <p className="eyebrow">A closer look</p>
          <h2 className="section-heading">
            Rooted in <em>nature.</em>
          </h2>
          <p>
            Every blend draws on fruit, herbs and botanicals chosen for the character they bring.
            See the ingredients behind the collection, or hear how the idea began.
          </p>
          <div className="collection-actions">
            <Button variant="brand" asChild>
              <Link to="/" hash="botanicals">
                Our botanicals <ArrowRight />
              </Link>
            </Button>
            <Button variant="editorial" asChild>
              <Link to="/" hash="story">
                Read our story <ArrowRight />
              </Link>
            </Button>
            <Button variant="editorial" asChild>
              <Link to="/availability">
                Where to find OAKEN <ArrowRight />
              </Link>
            </Button>
          </div>
          <p className="collection-status-note">
            <Leaf strokeWidth={1} aria-hidden="true" /> For legal drinking age adults. Enjoy
            responsibly.
          </p>
        </div>
      </section>
    </main>
  );
}
