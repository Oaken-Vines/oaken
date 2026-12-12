import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Leaf, Mail, MapPin, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Newsletter } from "@/components/newsletter";
import lifestyle from "@/assets/lifestyle.webp";
import { launchRegions } from "@/lib/launch-regions";

export const Route = createFileRoute("/availability")({
  head: () => ({
    meta: [
      { title: "Where to Find OAKEN — OAKEN" },
      {
        name: "description",
        content:
          "Explore OAKEN's planned launch coverage across all ten Canadian provinces, focused on major urban cities. No stores are confirmed yet.",
      },
      { property: "og:title", content: "Where to Find OAKEN — OAKEN" },
      {
        property: "og:description",
        content:
          "Planned for all ten Canadian provinces, with a focus on major urban cities. OAKEN is not yet available to buy.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Availability,
});

const ways = [
  {
    number: "01",
    icon: MapPin,
    title: "Planned launch regions",
    copy: "Our plan covers all ten Canadian provinces, with stores focused on major urban cities. Specific cities and stockists are still to be announced.",
  },
  {
    number: "02",
    icon: Mail,
    title: "The OAKEN list",
    copy: "Launch emails will share confirmed availability when the list opens. Email signups are not available yet.",
  },
  {
    number: "03",
    icon: Store,
    title: "Retail & hospitality",
    copy: "Interested in carrying OAKEN at your shop, bar or restaurant? Our contact channel will be shared on the contact page when it's ready.",
  },
];

function Availability() {
  return (
    <main id="main-content" className="availability-page">
      <header className="collection-intro">
        <div className="section-inner">
          <p className="eyebrow">Where to find OAKEN</p>
          <h1 className="section-heading">
            Not on shelves
            <br />
            just <em>yet.</em>
          </h1>
          <p className="collection-intro-copy">
            OAKEN is planned for all ten Canadian provinces, with stores focused on major urban
            cities. Our collection is still in development and isn't available to buy yet.
          </p>
          <ul className="collection-meta">
            <li>
              <span>Availability</span>
              <strong>Not yet available</strong>
            </li>
            <li>
              <span>Planned regions</span>
              <strong>All 10 Canadian provinces</strong>
            </li>
            <li>
              <span>Retail focus</span>
              <strong>Major urban cities</strong>
            </li>
          </ul>
        </div>
      </header>

      <section className="availability-ways" aria-labelledby="planned-regions-title">
        <div className="section-inner">
          <div className="section-topline">
            <h2 id="planned-regions-title" className="section-heading">Planned across <em>Canada.</em></h2>
            <p className="eyebrow">Planned · Not yet available</p>
          </div>
          <p className="body-copy mb-8">Stores in major urban cities are our focus in each province. Specific cities, store names and launch dates have not been confirmed.</p>
          <ul className="availability-ways-list">
            {launchRegions.map((region) => (
              <li className="availability-way" key={region.province}>
                <div className="availability-way-top">
                  <MapPin strokeWidth={1} aria-hidden="true" />
                  <span className="availability-way-number">Planned · Not yet available</span>
                </div>
                <h3>{region.province}</h3>
                <p>Retail focus: {region.retailFocus}.</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="availability-ways" aria-labelledby="availability-ways-title">
        <div className="section-inner">
          <div className="section-topline">
            <h2 id="availability-ways-title" className="section-heading">
              How you'll <em>find out.</em>
            </h2>
            <p className="eyebrow">Three ways to hear it first</p>
          </div>
          <ol className="availability-ways-list">
            {ways.map((way) => (
              <li className="availability-way" key={way.number}>
                <div className="availability-way-top">
                  <way.icon strokeWidth={1} aria-hidden="true" />
                  <span className="availability-way-number">{way.number}</span>
                </div>
                <h3>{way.title}</h3>
                <p>{way.copy}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <figure className="availability-photo">
        <img
          src={lifestyle}
          alt="Adults sharing a relaxed outdoor gathering with botanical drinks and fresh food"
          loading="lazy"
        />
        <figcaption>
          <span>Where OAKEN is headed: good company, and somewhere worth finding.</span>
          <span>Fig. 02</span>
        </figcaption>
      </figure>

      <section className="availability-enquiry" aria-labelledby="availability-enquiry-title">
        <div className="section-inner">
          <p className="eyebrow">A little patience</p>
          <h2 id="availability-enquiry-title">
            Something good
            <br />
            is <em>growing.</em>
          </h2>
          <p>
            Our province-wide plans are a starting point, not a list of confirmed stockists.
            Check back for city and store announcements as the collection takes shape.
          </p>
          <div className="availability-actions">
            <Button variant="light" asChild>
              <Link to="/collection">See the collection <ArrowRight /></Link>
            </Button>
            <Button variant="editorial" asChild>
              <Link to="/contact">Retail enquiries <ArrowRight /></Link>
            </Button>
          </div>
          <p className="availability-fineprint">
            <Leaf strokeWidth={1} aria-hidden="true" /> For legal drinking age adults. Enjoy
            responsibly.
          </p>
        </div>
      </section>

      <Newsletter />
    </main>
  );
}
