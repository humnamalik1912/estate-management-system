import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff, KeyRound, Mail, Phone, UserRound } from "lucide-react";
import { useAuth } from "../contexts/AuthContext.jsx";

function getPasswordStrength(password) {
  const checks = [
    password.length >= 8,
    password.length >= 12,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /\d/.test(password),
    /[^a-zA-Z0-9]/.test(password)
  ];
  return checks.filter(Boolean).length;
}

export default function Signup() {
  const { register, storageError } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    accountType: "Customer",
    termsAccepted: false
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const strength = useMemo(() => getPasswordStrength(form.password), [form.password]);
  const strengthLabel = !form.password ? "Use at least 8 characters" : strength < 3 ? "Needs improvement" : strength < 4 ? "Good" : "Strong";

  function updateField(event) {
    const { name, value, checked, type } = event.target;
    setForm((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    if (form.password !== form.confirmPassword) {
      setError("Your passwords do not match.");
      return;
    }
    if (strength < 3) {
      setError("Choose a stronger password with at least 8 characters, a number, and mixed case.");
      return;
    }
    if (!form.termsAccepted) {
      setError("Please accept the terms to create a demo account.");
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name,
        email: form.email,
        phone: form.phone,
        password: form.password,
        accountType: form.accountType
      });
      navigate("/login", {
        replace: true,
        state: {
          registeredEmail: form.email.trim().toLowerCase(),
          registrationSuccess: true
        }
      });
    } catch (registrationError) {
      setError(registrationError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page auth-page-signup">
      <section className="auth-visual auth-visual-signup">
        <Link className="auth-back-link" to="/"><ArrowLeft size={17} /> Back to EstateHub</Link>
        <div className="auth-visual-copy">
          <span className="eyebrow eyebrow-light">Make room for what’s next</span>
          <h1>Find a place<br />to <span>belong.</span></h1>
          <p>Build your shortlist, arrange viewings and make your next move with confidence.</p>
        </div>
        <div className="auth-visual-note"><span className="auth-note-dot" /> Better moves begin at home</div>
      </section>

      <section className="auth-form-wrap">
        <div className="auth-form-card auth-form-card-signup">
          <Link className="auth-mobile-back" to="/"><ArrowLeft size={16} /> EstateHub</Link>
          <div className="auth-form-heading">
            <span className="auth-icon"><UserRound size={21} /></span>
            <span className="eyebrow">Get started</span>
            <h2>Create your account</h2>
            <p>Create an EstateHub account to access your workspace.</p>
          </div>

          <div className="demo-auth-notice" role="note">
            Your password is securely hashed by the EstateHub backend and is never saved in browser storage.
          </div>
          {storageError && <p className="form-message form-message-error" role="alert">{storageError}</p>}

          <form className="auth-form" onSubmit={handleSubmit}>
            <label className="field-label" htmlFor="signup-name">Full name</label>
            <div className="input-with-icon">
              <UserRound size={18} aria-hidden="true" />
              <input id="signup-name" name="name" autoComplete="name" placeholder="Your full name" value={form.name} onChange={updateField} required minLength={2} maxLength={100} />
            </div>

            <label className="field-label" htmlFor="signup-email">Email address</label>
            <div className="input-with-icon">
              <Mail size={18} aria-hidden="true" />
              <input id="signup-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={updateField} required />
            </div>

            <label className="field-label" htmlFor="signup-phone">Phone number</label>
            <div className="input-with-icon">
              <Phone size={18} aria-hidden="true" />
              <input id="signup-phone" name="phone" type="tel" autoComplete="tel" placeholder="+92 300 1234567" value={form.phone} onChange={updateField} required minLength={7} maxLength={24} />
            </div>

            <label className="field-label" htmlFor="signup-account-type">I am joining as</label>
            <select className="auth-select" id="signup-account-type" name="accountType" value={form.accountType} onChange={updateField}>
              <option value="Customer">Customer</option>
              <option value="Agent">Agent</option>
            </select>

            <label className="field-label" htmlFor="signup-password">Password</label>
            <div className="input-with-icon">
              <KeyRound size={18} aria-hidden="true" />
              <input id="signup-password" name="password" type={showPassword ? "text" : "password"} autoComplete="new-password" placeholder="Create a strong password" value={form.password} onChange={updateField} required minLength={8} />
              <button className="input-action" type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((shown) => !shown)}>
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <div className="password-strength" aria-live="polite">
              <div className="strength-bars" aria-hidden="true">
                {[1, 2, 3, 4].map((bar) => <span className={strength >= bar ? `strength-active strength-${strength}` : ""} key={bar} />)}
              </div>
              <span>{strengthLabel}</span>
            </div>

            <label className="field-label" htmlFor="signup-confirm">Confirm password</label>
            <div className="input-with-icon">
              <KeyRound size={18} aria-hidden="true" />
              <input id="signup-confirm" name="confirmPassword" type={showConfirmPassword ? "text" : "password"} autoComplete="new-password" placeholder="Enter your password again" value={form.confirmPassword} onChange={updateField} required />
              <button className="input-action" type="button" aria-label={showConfirmPassword ? "Hide confirmation password" : "Show confirmation password"} onClick={() => setShowConfirmPassword((shown) => !shown)}>
                {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {form.confirmPassword && form.password !== form.confirmPassword && <p className="field-hint field-hint-error">Passwords do not match.</p>}

            <label className="check-row signup-terms-check">
              <input type="checkbox" name="termsAccepted" checked={form.termsAccepted} onChange={updateField} />
              <span>I agree to the <Link to="/contact">Terms of Service</Link> and <Link to="/contact">Privacy Policy</Link>.</span>
            </label>

            {error && <p className="form-message form-message-error" role="alert">{error}</p>}
            <button className="btn btn-primary auth-submit" type="submit" disabled={submitting}>
              {submitting ? "Creating account..." : "Create account"}
            </button>
          </form>

          <p className="auth-switch">Already have an account? <Link to="/login">Sign in <span aria-hidden="true">→</span></Link></p>
        </div>
      </section>
    </main>
  );
}
