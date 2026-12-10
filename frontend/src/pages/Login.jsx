import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff, KeyRound, LockKeyhole, Mail } from "lucide-react";
import { useAuth } from "../contexts/AuthContext.jsx";

export default function Login() {
  const { login, storageError, authError } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState(() => location.state?.registeredEmail || "");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showResetHelp, setShowResetHelp] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(() => location.state?.registrationSuccess
    ? "Account created. Sign in with the same email address and password."
    : "");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");
    setSubmitting(true);
    try {
      await login({ email, password, remember });
      const requestedPath = location.state?.from?.pathname
        || new URLSearchParams(location.search).get("redirect");
      const target = requestedPath?.startsWith("/") && !requestedPath.startsWith("//")
        ? requestedPath
        : "/dashboard";
      navigate(target, { replace: true });
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-visual auth-visual-login">
        <Link className="auth-back-link" to="/"><ArrowLeft size={17} /> Back to EstateHub</Link>
        <div className="auth-visual-copy">
          <span className="eyebrow eyebrow-light">A smarter way to find home</span>
          <h1>Come home to<br /><span>something special.</span></h1>
          <p>Save the places you love, compare your shortlist and keep every viewing in one place.</p>
        </div>
        <div className="auth-visual-note"><span className="auth-note-dot" /> Your next chapter starts here</div>
      </section>

      <section className="auth-form-wrap">
        <div className="auth-form-card">
          <Link className="auth-mobile-back" to="/"><ArrowLeft size={16} /> EstateHub</Link>
          <div className="auth-form-heading">
            <span className="auth-icon"><LockKeyhole size={21} /></span>
            <span className="eyebrow">Welcome back</span>
            <h2>Sign in to your account</h2>
            <p>Pick up right where you left off.</p>
          </div>

          <div className="demo-auth-notice" role="note">
            Sign-in uses the EstateHub backend. Your account is stored in the connected database.
          </div>
          {storageError && <p className="form-message form-message-error" role="alert">{storageError}</p>}
          {authError && !error && <p className="form-message form-message-error" role="alert">{authError}</p>}

          <form className="auth-form" onSubmit={handleSubmit}>
            <label className="field-label" htmlFor="login-email">Email address</label>
            <div className="input-with-icon">
              <Mail size={18} aria-hidden="true" />
              <input id="login-email" type="email" autoComplete="email" placeholder="you@example.com" value={email} onChange={(event) => setEmail(event.target.value)} required />
            </div>

            <div className="label-row">
              <label className="field-label" htmlFor="login-password">Password</label>
              <button className="text-button" type="button" onClick={() => { setShowResetHelp((shown) => !shown); setSuccess(""); }}>
                Forgot password?
              </button>
            </div>
            <div className="input-with-icon">
              <KeyRound size={18} aria-hidden="true" />
              <input id="login-password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Enter your password" value={password} onChange={(event) => setPassword(event.target.value)} required />
              <button className="input-action" type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={() => setShowPassword((shown) => !shown)}>
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <label className="check-row">
              <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
              <span>Keep me signed in on this device</span>
            </label>

            {showResetHelp && (
              <p className="form-message form-message-info" role="status">
                Password reset is not connected in this local demo. Use the password you registered with, or create a new demo account.
              </p>
            )}
            {error && <p className="form-message form-message-error" role="alert">{error}</p>}
            {success && <p className="form-message form-message-success" role="status">{success}</p>}

            <button className="btn btn-primary auth-submit" type="submit" disabled={submitting}>
              {submitting ? "Signing in..." : "Sign in"}
            </button>
          </form>

          <p className="auth-switch">New to EstateHub? <Link to="/signup">Create an account <span aria-hidden="true">→</span></Link></p>
          <p className="auth-terms">By continuing, you agree to our <Link to="/contact">Terms of Service</Link> and <Link to="/contact">Privacy Policy</Link>.</p>
        </div>
      </section>
    </main>
  );
}
