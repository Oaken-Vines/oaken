import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Check, CircleDashed, Leaf } from "lucide-react";
import { CanViewer } from "@/components/can-viewer";
import packaging from "@/assets/front-back-250-355.webp";
import bloom250Front from "@/assets/design/bloom-250-front.webp";
import bloom250Back from "@/assets/design/bloom-250-back.webp";
import sunwild250Front from "@/assets/design/sunwild-250-front.webp";
import sunwild250Back from "@/assets/design/sunwild-250-back.webp";
import root250Front from "@/assets/design/root-250-front.webp";
import root250Back from "@/assets/design/root-250-back.webp";
import bloom355Front from "@/assets/design/bloom-355-front.webp";
import bloom355Back from "@/assets/design/bloom-355-back.webp";
import sunwild355Front from "@/assets/design/sunwild-355-front.webp";
import sunwild355Back from "@/assets/design/sunwild-355-back.webp";
import root355Front from "@/assets/design/root-355-front.webp";
import root355Back from "@/assets/design/root-355-back.webp";

export const Route = createFileRoute("/design")({
  head: () => ({
    meta: [
      { title: "Design — OAKEN" },
      {
        name: "description",
        content: "The OAKEN can design studio. Review and finalise the 250 mL and 355 mL can designs.",
      },
      { property: "og:title", content: "Design — OAKEN" },
      {
        property: "og:description",
        content: "The can, finalised here. Rotate the 250 mL and 355 mL OAKEN cans and review front, sides, back and top.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Design,
});

type Flavour = {
  name: string;
  ingredients: string;
  front: string;
  back: string;
};

const flavours250: Flavour[] = [
  { name: "BLOOM", ingredients: "Hibiscus · Blood Orange · Ginger", front: bloom250Front, back: bloom250Back },
  { name: "SUNWILD", ingredients: "Pineapple · Lemongrass · Baobab", front: sunwild250Front, back: sunwild250Back },
  { name: "ROOT", ingredients: "Tamarind · Bitter Orange · Kola", front: root250Front, back: root250Back },
];

const flavours355: Flavour[] = [
  { name: "BLOOM", ingredients: "Hibiscus · Blood Orange · Ginger", front: bloom355Front, back: bloom355Back },
  { name: "SUNWILD", ingredients: "Pineapple · Lemongrass · Baobab", front: sunwild355Front, back: sunwild355Back },
  { name: "ROOT", ingredients: "Tamarind · Bitter Orange · Kola", front: root355Front, back: root355Back },
];

const checklist = [
  "Can proportions and shoulder height",
  "Type scale for each size",
  "Side panel artwork and seam position",
  "Legal and nutrition panel",
  "Barcode position and size",
  "Volume mark and alcohol statement",
  "Top lid and tab finish",
];

function SizeSection({
  size,
  flavours,
  note,
}: {
  size: "250" | "355";
  flavours: Flavour[];
  note: string;
}) {
  const [selected, setSelected] = useState(0);
  const flavour = flavours[selected] ?? flavours[0]!;

  return (
    <section className={`design-size design-size-${size}`} aria-labelledby={`design-${size}-title`}>
      <div className="section-inner">
        <div className="section-topline">
          <div>
            <p className="eyebrow">Can design · {size} mL</p>
            <h2 id={`design-${size}-title`} className="section-heading">
              The {size} <em>can.</em>
            </h2>
          </div>
          <p className="design-size-note">{note}</p>
        </div>

        <div className="design-flavours" role="tablist" aria-label={`${size} millilitre flavours`}>
          {flavours.map((item, index) => (
            <button
              key={item.name}
              type="button"
              role="tab"
              aria-selected={index === selected}
              className={index === selected ? "active" : ""}
              onClick={() => setSelected(index)}
            >
              {item.name}
            </button>
          ))}
        </div>

        <div className="design-studio">
          <CanViewer
            front={flavour.front}
            back={flavour.back}
            size={size}
            label={`OAKEN ${flavour.name} ${size} millilitre can design viewer`}
          />
          <div className="design-review">
            <p className="eyebrow">{flavour.ingredients}</p>
            <h3>{flavour.name}</h3>
            <p>
              The front and back artwork below is taken from the locked reference image. Turn the can
              to review how the design carries around the sides and over the top.
            </p>
            <div className="design-flat">
              <figure>
                <img src={flavour.front} alt={`OAKEN ${flavour.name} ${size} millilitre front label artwork`} />
                <figcaption>Front</figcaption>
              </figure>
              <figure>
                <img src={flavour.back} alt={`OAKEN ${flavour.name} ${size} millilitre back label artwork`} />
                <figcaption>Back</figcaption>
              </figure>
            </div>
            <div className="design-checklist">
              <h4>To finalise for {size} mL</h4>
              <ul>
                {checklist.map((item) => (
                  <li key={item}>
                    <CircleDashed aria-hidden="true" />
                    <span>{item}</span>
                    <small>To finalise</small>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Design() {
  return (
    <main id="main-content" className="design-page">
      <header className="design-intro">
        <div className="section-inner design-intro-grid">
          <div>
            <p className="eyebrow">OAKEN · Can design studio</p>
            <h1 className="section-heading">
              The can,
              <br />
              finalised <em>here.</em>
            </h1>
            <p className="design-intro-copy">
              This is where the OAKEN cans will be finished. The design in the reference image is
              locked: cream label, forest wordmark, botanical artwork and flavour colour, exactly as
              shown. What remains is sizing that design properly for two different cans.
            </p>
            <ul className="design-locked">
              <li><Check aria-hidden="true" /> Label design locked as the reference</li>
              <li><Check aria-hidden="true" /> 250 mL at the top, 355 mL below</li>
              <li><Check aria-hidden="true" /> Rotate each can to see front, sides, back and top</li>
            </ul>
          </div>
          <figure className="design-reference">
            <img
              src={packaging}
              alt="Locked OAKEN packaging reference showing BLOOM, SUNWILD and ROOT front and back in 250 millilitre and 355 millilitre cans"
            />
            <figcaption>
              <span>Locked reference</span>
              <span>250 mL top · 355 mL bottom</span>
            </figcaption>
          </figure>
        </div>
      </header>

      <SizeSection
        size="250"
        flavours={flavours250}
        note="Taller and slimmer. The artwork has more vertical room, so the botanical illustration can breathe, while the narrower wrap brings front and back closer together at the sides."
      />
      <SizeSection
        size="355"
        flavours={flavours355}
        note="Wider and shorter. The same artwork scales across a broader face, so type, illustration and side panels need their own balance rather than a simple enlargement of the 250."
      />

      <section className="design-note">
        <div className="section-inner">
          <Leaf aria-hidden="true" strokeWidth={1} />
          <h2>One design. Two cans.</h2>
          <p>
            The sides in the viewer are the front and back artwork wrapped around the can for review.
            Final side panels, legal copy, barcode and lid finish will be set in production artwork.
            These are design concepts, not finished production files.
          </p>
        </div>
      </section>
    </main>
  );
}
