import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/contact")({
  head: () => ({ meta: [
    { title: "Keep in touch — OAKEN" },
    { name: "description", content: "Stay curious and keep in touch with OAKEN as our botanical sparkling collection takes shape." },
    { property: "og:title", content: "Keep in touch — OAKEN" },
    { property: "og:description", content: "A little discovery is coming. Find the latest on OAKEN’s launch." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: Contact,
});
function Contact() { return <main id="main-content" className="document-page"><div className="document-inner"><p className="eyebrow">OAKEN · Keep in touch</p><h1 className="section-heading">Good things<br />start with <em>curiosity.</em></h1><p>Our collection is taking shape. Our contact channel will be shared here when it’s ready.</p><p>For a first look at what’s growing, visit our launch list.</p><Button variant="brand" asChild><Link to="/" hash="join">The OAKEN list <ArrowRight /></Link></Button><h2 id="instagram">Find us in the wild.</h2><p>Our Instagram is coming soon. The official account will be linked here once it’s ready.</p></div></main>; }
