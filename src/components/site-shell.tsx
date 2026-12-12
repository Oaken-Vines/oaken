import { useEffect, useState, type ReactNode, type FormEvent } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { ArrowRight, Leaf, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { isEligibleBirthDate, minimumAge, CANADIAN_REGIONS } from "@/lib/age-verification";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";

const navItems = [
  { label: "Our Story", hash: "story" },
  { label: "Botanicals", hash: "botanicals" },
];

export function SiteShell({ children }: { children: ReactNode }) {
  const [verified, setVerified] = useState(false);
  const [declined, setDeclined] = useState(false);
  const [birthDate, setBirthDate] = useState("");
  const [country, setCountry] = useState("US");
  const [province, setProvince] = useState("");
  const requiredAge = minimumAge(country, province);
  const [error, setError] = useState("");
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = useLocation({ select: (location) => location.pathname });
  useEffect(() => {
    try { setVerified(sessionStorage.getItem("oaken-age-verified-v2") === "verified"); } catch { /* Session access is optional. */ }
    const onScroll = () => setScrolled(window.scrollY > 35);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => { setMenuOpen(false); }, [pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setMenuOpen(false); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [menuOpen]);
  function enter(event: FormEvent) {
    event.preventDefault();
    if (requiredAge === undefined) { setError("Please select your province or territory."); return; }
    if (!isEligibleBirthDate(birthDate, new Date(), requiredAge)) { setError(`You must be ${requiredAge} or older to enter. Please check your date of birth.`); return; }
    try { sessionStorage.setItem("oaken-age-verified-v2", "verified"); } catch { /* Verify for the current view even without session storage. */ }
    setVerified(true);
    window.scrollTo(0, 0);
  }
  if (!verified) return (
    <main className="age-screen">
      <section className="age-panel" aria-labelledby="age-title">
        <div className="wordmark">OAKEN</div><div className="footer-descriptor">Botanical Sparkling</div>
        <Leaf className="age-leaf" strokeWidth={1} aria-hidden="true" />
        <h1 id="age-title">{declined ? "A little patience." : "A little check, first."}</h1>
        {declined ? <><p>This website is intended for adults of legal drinking age. We hope to welcome you when the time is right.</p><Button variant="editorial" onClick={() => { setDeclined(false); setError(""); }}>Return to age check <ArrowRight /></Button></> : <>
          <p>{requiredAge === undefined ? "Please select your location to discover OAKEN." : `You must be ${requiredAge} or older to discover OAKEN.`}<br />Please enter your date of birth.</p>
          <form onSubmit={enter}>
            <label htmlFor="country">Where are you visiting from?</label>
            <Select value={country} onValueChange={(value) => { setCountry(value); setError(""); }}><SelectTrigger id="country" className="age-select"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="US">United States · 21+</SelectItem><SelectItem value="CA">Canada · 18+</SelectItem></SelectContent></Select>
            {country === "CA" && <p className="mt-3 text-left">18+ in Alberta, Manitoba and Quebec; 19+ in other provinces and territories.</p>}
            {country === "CA" && <><label htmlFor="province">Province or territory</label><Select value={province} onValueChange={(value) => { setProvince(value); setError(""); }}><SelectTrigger id="province" className="age-select"><SelectValue placeholder="Select province or territory" /></SelectTrigger><SelectContent>{CANADIAN_REGIONS.map((region) => <SelectItem key={region.code} value={region.code}>{region.name} · {region.age}+</SelectItem>)}</SelectContent></Select></>}
            <label htmlFor="birth-date">Date of birth</label>
            <input id="birth-date" type="date" required value={birthDate} onChange={(event) => { setBirthDate(event.target.value); setError(""); }} aria-describedby={error ? "age-error" : undefined} />
            {error && <div id="age-error" className="form-message error" role="alert">{error}</div>}
            <Button type="submit" variant="brand">Enter OAKEN <ArrowRight /></Button>
          </form>
          <Button variant="editorial" onClick={() => setDeclined(true)}>I’m not of legal age / decline entry</Button>
        </>}
        <p className="age-fineprint">For adults of legal drinking age only. Enjoy responsibly.<br />Your date of birth is checked here and is not stored or sent.</p>
      </section>
    </main>
  );
  return <>
    <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:top-24 focus:left-6 focus:z-50 focus:bg-background focus:text-primary focus:p-3">Skip to content</a>
    <header className={`site-header ${scrolled || pathname !== "/" || menuOpen ? "solid" : ""}`}>
      <Link to="/" className="wordmark" aria-label="OAKEN home">OAKEN</Link>
      <nav className="header-nav" aria-label="Main navigation">
        {navItems.map((item) => <Link key={item.hash} to="/" hash={item.hash}>{item.label}</Link>)}
        <Link to="/collection">The Collection</Link>
        <Link to="/availability">Where to Find</Link>
        <Link to="/contact">Contact</Link>
      </nav>
      <div className="header-actions">
        <Button asChild variant="navigation"><Link to="/" hash="join">Coming soon <ArrowRight /></Link></Button>
        <Button className="menu-toggle" variant="ghost" size="icon" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} aria-controls="mobile-navigation" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</Button>
      </div>
    </header>
    {menuOpen && <nav id="mobile-navigation" className="mobile-nav" aria-label="Mobile navigation">{navItems.map((item) => <Link key={item.hash} to="/" hash={item.hash} onClick={() => setMenuOpen(false)}>{item.label}</Link>)}<Link to="/collection" onClick={() => setMenuOpen(false)}>The Collection</Link><Link to="/availability" onClick={() => setMenuOpen(false)}>Where to Find</Link><Link to="/contact" onClick={() => setMenuOpen(false)}>Contact</Link></nav>}
    {children}
    <footer className="site-footer">
      <div className="footer-main">
        <div className="footer-brand"><Link to="/" className="wordmark">OAKEN</Link><p className="footer-descriptor">Botanical Sparkling</p><p className="footer-line">Stay curious. Stay a little wild.</p></div>
        <nav className="footer-links" aria-label="Explore OAKEN"><h3>Discover</h3><Link to="/" hash="story">Our Story</Link><Link to="/collection">The Collection</Link><Link to="/availability">Where to Find</Link><Link to="/" hash="botanicals">Botanicals</Link><Link to="/contact">Contact</Link><Link to="/design">Design</Link></nav>
        <nav className="footer-links" aria-label="OAKEN information"><h3>Keep in touch</h3><Link to="/" hash="join">Join the OAKEN list <ArrowRight className="inline size-3" /></Link><Link to="/contact" hash="instagram">Instagram · coming soon</Link><Link to="/privacy">Privacy Policy</Link><Link to="/terms">Terms</Link></nav>
      </div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} OAKEN. All rights reserved.</span><span>For legal drinking age adults. US: 21+ · Canada: 18+/19+. Enjoy responsibly.</span><span>Inspired by nature. Made for discovery.</span></div>
    </footer>
  </>;
}
