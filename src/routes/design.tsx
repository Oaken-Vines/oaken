import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Check, CircleDashed, Expand, Leaf } from "lucide-react";
import { CanViewer } from "@/components/can-viewer";
import { BottleViewer } from "@/components/bottle-viewer";
import packaging from "@/assets/front-back-250-355.webp";
import bloomPhoto from "@/assets/bloom.webp";
import sunwildPhoto from "@/assets/sunwild.webp";
import rootPhoto from "@/assets/root.webp";
import reference250 from "@/assets/design/reference-250-row.webp";
import reference355 from "@/assets/design/reference-355-row.webp";
import illustrationBloom from "@/assets/design/illustration-bloom.webp";
import illustrationSunwild from "@/assets/design/illustration-sunwild.webp";
import illustrationRoot from "@/assets/design/illustration-root.webp";

export const Route = createFileRoute("/design")({
  head: () => ({
    meta: [
      { title: "Design — OAKEN" },
      {
        name: "description",
        content: "The OAKEN design studio. Review and finalise the 250 mL and 355 mL cans and the 750 mL bottle.",
      },
      { property: "og:title", content: "Design — OAKEN" },
      {
        property: "og:description",
        content: "The can, finalised here. Rotate the 250 mL and 355 mL OAKEN cans and the 750 mL bottle and review front, sides, back and top.",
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
  photo: string;
  illustration: string;
  colour: string;
};

const flavours: Flavour[] = [
  { name: "BLOOM", ingredients: "Hibiscus · Blood Orange · Ginger", photo: bloomPhoto, illustration: illustrationBloom, colour: "#7a2e35" },
  { name: "SUNWILD", ingredients: "Pineapple · Lemongrass · Baobab", photo: sunwildPhoto, illustration: illustrationSunwild, colour: "#a97a24" },
  { name: "ROOT", ingredients: "Tamarind · Bitter Orange · Kola", photo: rootPhoto, illustration: illustrationRoot, colour: "#9c5527" },
];

// Can back panels follow the user's reference can layout: Nutrition
// Facts box, vertical ingredients, PLEASE RECYCLE, large barcode and
// vertical manufacturer text, with pregnancy warning and best served
// cold. No logo on the back; name and flavour stay as vertical side
// text. Nutrition values, formula, manufacturer and barcode are
// placeholders to confirm.
const checklistCan = [
  "Can proportions and shoulder height",
  "Type scale for each size",
  "Side panel artwork and seam position",
  "Alcohol base and regulatory category to confirm",
  "Bilingual common name, EN/FR, to confirm",
  "Bilingual ingredient list, EN/FR, formula to confirm",
  "Allergen, gluten and sulphite statement if triggered",
  "Name and principal place of business, lot code",
  "First province, deposit and return note, barcode",
  "Nutrition values to confirm for the table",
  "Pregnancy warning and best served cold wording",
  "Top lid and tab finish",
];

function SizeSection({
  size,
  reference,
  note,
}: {
  size: "250" | "355";
  reference: string;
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
            front={flavour.photo}
            illustration={flavour.illustration}
            flavourName={flavour.name}
            ingredients={flavour.ingredients}
            colour={flavour.colour}
            size={size}
            label={`OAKEN ${flavour.name} ${size} millilitre can design viewer`}
          />
          <div className="design-review">
            <p className="eyebrow">{flavour.ingredients}</p>
            <h3>{flavour.name}</h3>
            <p>
              The can photography below is the flavour reference from the home page, shown in
              full. Turn the viewer to review how the design carries around the sides and over
              the top at {size} mL size.
            </p>
            <figure className="design-photo">
              <img
                src={flavour.photo}
                alt={`OAKEN ${flavour.name} can photography with ${flavour.ingredients.toLowerCase()}`}
                width={512}
                height={1024}
              />
              <figcaption>
                <span>{flavour.name} can photography</span>
                <span>Flavour reference</span>
              </figcaption>
            </figure>
            <div className="design-checklist">
              <h4>To finalise for {size} mL</h4>
              <ul>
                <li>
                  <Check aria-hidden="true" />
                  <span>5% alc./vol. and {size} mL volume mark added</span>
                  <small>Legal copy to confirm</small>
                </li>
                {checklistCan.map((item) => (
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

        <figure className="design-row-reference">
          <a href={reference} target="_blank" rel="noreferrer" aria-label={`Open the locked ${size} millilitre front and back reference at full size`}>
            <img
              src={reference}
              alt={`Locked OAKEN ${size} millilitre packaging reference showing BLOOM, SUNWILD and ROOT, front and back`}
              width={1024}
              height={size === "250" ? 425 : 463}
              loading="lazy"
            />
          </a>
          <figcaption>
            <span>Locked front and back reference · {size} mL</span>
            <span className="design-row-enlarge"><Expand aria-hidden="true" /> Click to enlarge</span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}

const checklistBottle = [
  "Clear glass, fill level and bottle dimensions",
  "Cork and closure finish, neck tag",
  "Arch label shape, artwork and gold trim",
  "Liquid colour per blend at 10% alc./vol.",
  "Legal panel, pregnancy warning and barcode",
  "Manufacturer name and principal place of business",
  "Bilingual common name and ingredient list, EN/FR",
  "Case, capsule and shelf presentation",
];

function BottleSection() {
  const [selected, setSelected] = useState(0);
  const flavour = flavours[selected] ?? flavours[0]!;

  return (
    <section className="design-size design-bottle" aria-labelledby="design-bottle-title">
      <div className="section-inner">
        <div className="section-topline">
          <div>
            <p className="eyebrow">Bottle design · 750 mL · 10% alc./vol.</p>
            <h2 id="design-bottle-title" className="section-heading">
              The <em>bottle.</em>
            </h2>
          </div>
          <p className="design-size-note">
            The bottle size, below the cans. A squat apothecary bottle with broad shoulders, a
            short neck, a thick glass lip and a natural cork stopper. The glass is transparent,
            so the colour is the liquid itself, stopping at a fill line below the shoulder with
            clear glass above it. Working size 750 mL at 10% alc./vol., to confirm. The front
            label keeps its content in a tall arch die-cut shape, somewhat different from the
            cans, and this is the starting point we will finalise together.
          </p>
        </div>

        <div className="design-flavours" role="tablist" aria-label="Bottle flavours">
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
          <BottleViewer
            illustration={flavour.illustration}
            flavourName={flavour.name}
            ingredients={flavour.ingredients}
            colour={flavour.colour}
            label={`OAKEN ${flavour.name} 750 millilitre bottle design viewer`}
          />
          <div className="design-review">
            <p className="eyebrow">{flavour.ingredients}</p>
            <h3>{flavour.name}</h3>
            <p>
              Turn the bottle to review the arch label, the clear glass and fill line, the cork, and the back label
              with its legal placeholders. The liquid tint changes with the blend: deep amber red
              for BLOOM, golden amber for SUNWILD, darker amber for ROOT. Nothing here is final
              yet, this section is where the bottle design gets worked on.
            </p>
            <div className="design-checklist">
              <h4>To finalise for the bottle</h4>
              <ul>
                <li>
                  <Check aria-hidden="true" />
                  <span>750 mL working size and 10% alc./vol. stated</span>
                  <small>To confirm</small>
                </li>
                {checklistBottle.map((item) => (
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
              <li><Check aria-hidden="true" /> 250 mL at the top, 355 mL below, bottle after that</li>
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
        reference={reference250}
        note="Slimmer can, working size 53 mm diameter by 134 mm tall. This one matches the can photography on the right: OAKEN, Botanical Sparkling, blend name, flower and fruit illustration and the ingredients stacked on three lines, measured from the photograph for size, placement and spacing, set slightly quieter with more cream breathing space. The exposed aluminium shoulder takes the blend colour while the lid stays aluminium, with a slim blend band low at the bottom above the silver base rim. The 5% alc./vol. statement and 250 mL volume mark are on the front and back. The back follows the reference layout the user supplied: Nutrition Facts box upper centre, ingredients running vertically beside it, PLEASE RECYCLE vertical at bottom left, a large barcode lower centre with numbers along its edge, and manufacturer text running vertically down the right side, plus a pregnancy warning and best served cold. There is no logo on the back; the name and flavour stay as vertical side text. Nutrition values, full formula, manufacturer details and barcode are placeholders to confirm before production artwork."
      />
      <SizeSection
        size="355"
        reference={reference355}
        note="Wider can, working size 58 mm diameter by 145 mm tall. The 355 replicates the finished 250 design, appropriated to this size: the wider face opens the type and illustration out, the vertical spacing compresses slightly, and the back grid widens its centre column. Same front stack, OAKEN, Botanical Sparkling, blend name, fruit illustration with colour pop, ingredients on three lines in the blend colour, 5% alc./vol. and 355 mL volume mark, exposed aluminium shoulder in the blend colour with the lid staying aluminium, and a slim blend band low at the bottom. Same back layout too: Nutrition Facts box for a 355 mL serving, vertical ingredients and manufacturer text, PLEASE RECYCLE, large barcode, pregnancy warning and best served cold, no logo on the back. Values, formula, manufacturer and barcode are placeholders to confirm."
      />

      <BottleSection />

      <section className="design-note">
        <div className="section-inner">
          <Leaf aria-hidden="true" strokeWidth={1} />
          <h2>One design. Two cans. One bottle.</h2>
          <p>
            The viewers recreate the locked label at working size for each can and the starting bottle design, with side panels,
            legal and barcode zones marked for finalising. Final side panels, legal
            copy, barcode and lid finish will be set in production artwork. These are design
            concepts, not finished production files. Working dimensions to confirm with the
            manufacturer.
          </p>
        </div>
      </section>
    </main>
  );
}
