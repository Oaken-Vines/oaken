import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Check, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { subscribeToNewsletter } from "@/lib/newsletter";

export function Newsletter() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setState("loading"); setMessage("");
    try {
      await subscribeToNewsletter(email.trim(), import.meta.env['VITE_NEWSLETTER_ENDPOINT']);
      setState("success"); setMessage("You’re on the list. A little discovery is coming your way."); setEmail("");
    } catch (error) { setState("error"); setMessage(error instanceof Error ? error.message : "The launch list is temporarily unavailable."); }
  }
  return <section id="join" className="signup">
    <div className="eyebrow">A first taste of what’s next</div>
    <h2 className="section-heading">Something good<br />is <em>growing.</em></h2>
    <p className="signup-description">Be among the first to discover OAKEN. Join our list for launch updates, new flavour discoveries and a first look at what’s coming.</p>
    <form className="signup-form" onSubmit={submit}>
      <label className="sr-only" htmlFor="launch-email">Email address</label>
      <input id="launch-email" type="email" autoComplete="email" placeholder="Your email address" required value={email} onChange={(event) => setEmail(event.target.value)} disabled={state === "loading" || state === "success"} />
      <Button variant="brand" type="submit" disabled={state === "loading" || state === "success"}>{state === "loading" ? "Joining…" : state === "success" ? "You’re on the list" : "Join the OAKEN list"}{state === "loading" ? <LoaderCircle className="animate-spin" /> : state === "success" ? <Check /> : <ArrowRight />}</Button>
    </form>
    <p className="signup-consent">By joining, you agree to receive OAKEN launch emails. Unsubscribe anytime.<br />Read our <Link to="/privacy">Privacy Policy</Link>. For legal drinking age adults only.</p>
    {message && <p className={`form-message ${state}`} role={state === "error" ? "alert" : "status"}>{message}</p>}
  </section>;
}
