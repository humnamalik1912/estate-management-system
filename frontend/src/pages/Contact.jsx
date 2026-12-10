import { useState } from "react";
import { ArrowRight, Clock3, Mail, MapPin, Phone } from "lucide-react";
import { useSearchParams } from "react-router-dom";

export default function Contact() {
  const [params] = useSearchParams();
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  function submitMessage(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) {
      setError("Please check the highlighted fields and try again.");
      return;
    }
    setError("");
    setSent(true);
  }

  return (
    <main className="page-main">
      <section className="page-hero contact-hero"><div className="content-width page-hero-inner">
        <span className="eyebrow">WE'RE HERE TO HELP</span><h1>Let's talk about <span>what's next.</span></h1>
        <p>Questions about a listing, a visit or the EstateHub preview? Send a note to our team.</p>
      </div></section>
      <section className="content-width contact-layout">
        <div className="contact-intro"><span className="eyebrow">GET IN TOUCH</span><h2>Every good move starts with a <span>conversation.</span></h2>
          <p>Reach out and let us know what you're looking for. Our contact details below are sample information for this frontend preview.</p>
          <div className="contact-detail"><span><MapPin /></span><div><strong>Find us</strong><p>Karachi, Pakistan</p></div></div>
          <div className="contact-detail"><span><Phone /></span><div><strong>Give us a call</strong><a href="tel:+923001234567">+92 300 1234567</a></div></div>
          <div className="contact-detail"><span><Mail /></span><div><strong>Write to us</strong><a href="mailto:info@estatehub.com">info@estatehub.com</a></div></div>
          <div className="contact-hours"><Clock3 size={16} /><span>Monday – Saturday <strong>9:00 AM – 6:00 PM</strong></span></div>
        </div>
        <form className="contact-form" onSubmit={submitMessage} noValidate>
          <div className="form-heading"><span className="eyebrow">SEND A NOTE</span><h2>How can we help?</h2><p>Fields marked with * are required.</p></div>
          {sent && <div className="form-message success-message" role="status"><strong>Your message is ready.</strong><span>Your details passed browser validation. This preview does not send or store messages.</span></div>}
          {error && <div className="form-message error-message" role="alert">{error}</div>}
          <div className="form-row">
            <label>Full name *<input name="name" autoComplete="name" required placeholder="Your name" onChange={() => { setSent(false); setError(""); }} /></label>
            <label>Email address *<input name="email" type="email" autoComplete="email" required placeholder="you@example.com" onChange={() => { setSent(false); setError(""); }} /></label>
          </div>
          <label>Subject *<input name="subject" required defaultValue={params.get("subject") || ""} placeholder="What would you like to discuss?" onChange={() => { setSent(false); setError(""); }} /></label>
          <label>Your message *<textarea name="message" rows="5" required minLength="10" placeholder="Tell us a little about what you need..." onChange={() => { setSent(false); setError(""); }} /></label>
          <button type="submit" className="button button-primary">Review your message <ArrowRight size={17} /></button>
          <p className="form-disclaimer">Demo only — no message is sent or saved.</p>
        </form>
      </section>
    </main>
  );
}
