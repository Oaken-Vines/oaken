import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDown, ArrowRight, Flower2, Leaf, Maximize2, Sparkles, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Newsletter } from "@/components/newsletter";
import { products } from "@/lib/products";
import hero from "@/assets/hero.webp";
import botanicals from "@/assets/botanicals.webp";
import lifestyle from "@/assets/lifestyle.webp";
import ingredients from "@/assets/ingredients.webp";
import packaging from "@/assets/front-back-250-355.webp";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "OAKEN — Nature, with a little sparkle" },
    { name: "description", content: "Meet OAKEN. Fruit, botanicals and a little curiosity, brought together in a botanical sparkling alcoholic beverage collection in development." },
    { property: "og:title", content: "OAKEN — Nature, with a little sparkle" },
    { property: "og:description", content: "A different kind of refreshment. Discover BLOOM, SUNWILD and ROOT — the OAKEN botanical collection in development." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Index,
});

const principles = [
  { title: "REAL INSPIRATION", copy: "Nature has always been our greatest source of inspiration.", image: botanicals, alt: "Fresh blood orange, hibiscus and ginger on sunlit stone" },
  { title: "UNEXPECTED COMBINATIONS", copy: "Familiar ingredients. Unexpected possibilities.", image: ingredients, alt: "An unexpected gathering of fruits, roots and botanical ingredients" },
  { title: "MADE TO BE SHARED", copy: "Good flavours make good moments.", image: lifestyle, alt: "Adults sharing an afternoon around a sunny garden table" },
];
const ingredientNames = ["Hibiscus", "Blood orange", "Ginger", "Pineapple", "Lemongrass", "Baobab", "Tamarind", "Kola"];

function Index() {
  return <main id="main-content">
    <section className="hero">
      <img className="hero-photo" src={hero} alt="OAKEN BLOOM, SUNWILD and ROOT concept cans with fresh citrus and botanicals in warm sunlight" fetchPriority="high" />
      <div className="hero-content reveal">
        <p className="eyebrow">Introducing OAKEN</p>
        <h1>Nature, with<br />a little <em>sparkle.</em></h1>
        <p className="hero-copy">Meet a different kind of refreshment. Fruit, botanicals and a little curiosity, brought together in a sparkling new drinking experience.</p>
        <div className="hero-buttons">
          <Button asChild variant="light"><Link to="/" hash="introduction">Explore OAKEN <ArrowRight /></Link></Button>
          <Button asChild variant="editorial"><Link to="/" hash="botanicals">Our botanicals <ArrowRight /></Link></Button>
        </div>
      </div>
      <Link className="scroll-note" to="/" hash="introduction"><ArrowDown size={15} strokeWidth={1} /> A little discovery awaits</Link>
      <span className="hero-caption">Botanical Sparkling · Coming soon</span>
    </section>
    <div className="brand-strip"><span>Fruit-forward</span><Flower2 strokeWidth={1} /><span>Botanically inspired</span><Sparkles strokeWidth={1} /><span>Lightly sparkling</span><Sun className="strip-last-icon" strokeWidth={1} /><span className="strip-last">Naturally curious</span></div>
    <section id="introduction" className="introduction">
      <div className="section-inner intro-grid">
        <div className="intro-copy"><p className="eyebrow">A different kind of refreshment</p><h2 className="section-heading">Good things<br />grow <em>wild.</em></h2><p className="body-copy">We believe great drinks begin with interesting ingredients. Inspired by the natural world, OAKEN brings together fruit, herbs, roots and botanicals to create something refreshingly different.</p><p className="intro-statement">Thoughtfully inspired by nature.<br />Made for the moments we share.</p><Button variant="editorial" asChild><Link to="/" hash="story">Get to know OAKEN <ArrowRight /></Link></Button></div>
        <figure className="intro-photo"><img src={botanicals} alt="Hibiscus, blood orange, ginger and green leaves on natural stone" loading="lazy" /><div className="botanical-stamp" aria-hidden="true"><Leaf strokeWidth={1} /><span>Naturally curious</span></div><figcaption className="image-caption"><span>From nature. With curiosity.</span><span>Fig. 01</span></figcaption></figure>
      </div>
    </section>
    <section className="philosophy"><div className="section-inner">
      <div className="section-topline"><h2 className="section-heading">A little of what we believe.</h2><p className="eyebrow">The OAKEN philosophy</p></div>
      <div className="philosophy-grid">{principles.map((principle, index) => <article className="principle" key={principle.title}><div className="principle-photo"><img src={principle.image} alt={principle.alt} loading="lazy" /></div><div className="principle-number">0{index + 1} —</div><h3>{principle.title}</h3><p>{principle.copy}</p></article>)}</div>
    </div></section>
    <section id="collection" className="collection"><div className="section-inner">
      <div className="collection-heading"><p className="eyebrow">The botanical collection</p><h2 className="section-heading">Three blends.<br />A world of <em>possibility.</em></h2><p>Fruit, herbs and a little unexpected magic.<br />Meet the OAKEN collection taking shape.</p></div>
      <div className="products">{products.map((product) => <article className="product" key={product.name}><div className="product-image"><img src={product.image} alt={`OAKEN ${product.name} concept can with ${product.ingredients}`} loading="lazy" /></div><div className="product-title"><h3>{product.name}</h3><span className="product-number">BLEND {product.number}</span></div><p className="product-ingredients">{product.ingredients}</p><p className="product-description">{product.description}</p></article>)}</div>
      <p className="collection-cta-row"><Button variant="light" asChild><Link to="/collection">Explore the full collection <ArrowRight /></Link></Button></p>
      <p className="collection-status"><Leaf strokeWidth={1} /> A collection in development. Proposed blends & packaging. Not yet available.</p>
    </div></section>
    <section id="botanicals" className="ingredients"><div className="section-inner">
      <div className="ingredients-heading"><div><p className="eyebrow">Interesting ingredients. Everywhere.</p><h2 className="section-heading">Rooted in <em>nature.</em></h2></div><p className="body-copy">From vibrant fruits to aromatic herbs and remarkable botanicals, we find inspiration in ingredients that bring something special to every blend.</p></div>
      <div className="ingredient-photo"><img src={ingredients} alt="Hibiscus, blood orange, ginger, pineapple, lemongrass, baobab, tamarind and kola, arranged on limestone" loading="lazy" /></div>
      <div className="ingredient-names">{ingredientNames.map((name, index) => <span key={name}><small>0{index + 1}</small>{name}</span>)}</div>
    </div></section>
    <section className="campaign"><img src={lifestyle} alt="Three adults enjoying a relaxed outdoor gathering with botanical drinks and fresh food" loading="lazy" /><div className="campaign-copy"><p className="eyebrow">For the moments in between</p><h2 className="section-heading">Make room for<br />something <em>different.</em></h2><p>Long afternoons. Good company. New discoveries.<br />A little something worth sharing.</p></div></section>
    <section id="story" className="story"><div className="section-inner story-grid">
      <div className="story-image"><img src={botanicals} alt="Sunlight falls over rich citrus, flowers and botanical leaves" loading="lazy" /></div>
      <div><p className="eyebrow">Our story</p><h2 className="section-heading">A different way<br />to think about <em>drinks.</em></h2><p>OAKEN began with a simple curiosity: what happens when you look beyond the ordinary?</p><p>Inspired by the remarkable flavours found in fruit, herbs, roots and botanicals, we’re exploring a different kind of sparkling beverage.</p><p>One that celebrates interesting ingredients, unexpected combinations and the simple pleasure of discovering something new.</p><p className="story-end">This is OAKEN. And we’re just getting started.</p></div>
    </div></section>
    <section id="packaging" className="bg-natural py-16 md:py-24" aria-labelledby="packaging-title">
      <div className="section-inner">
        <div className="section-topline">
          <div>
            <p className="eyebrow mb-4">OAKEN · From every angle</p>
            <h2 id="packaging-title" className="section-heading">Front. Back. <em>Both sizes.</em></h2>
          </div>
          <p className="text-xs text-muted-foreground">250 mL · 355 mL</p>
        </div>
        <figure className="mx-auto max-w-5xl">
          <img src={packaging} alt="OAKEN BLOOM, SUNWILD and ROOT packaging concepts: front and back pairs in 250 mL on the top row and 355 mL on the bottom row" loading="lazy" width={1024} height={1024} className="aspect-square h-auto w-full object-contain" />
          <figcaption className="mt-5 flex flex-wrap items-center justify-between gap-4 text-xs text-muted-foreground">
            <span>Packaging concept · Back labels are illustrative, not final production artwork.</span>
            <Button variant="editorial" asChild><a href={packaging} target="_blank" rel="noopener noreferrer">View full-size image <Maximize2 /></a></Button>
          </figcaption>
        </figure>
      </div>
    </section>
    <Newsletter />
  </main>;
}
