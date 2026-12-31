import React, { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { Link, useNavigate } from "react-router-dom";
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, getIdTokenResult } from "firebase/auth";
import { auth } from "../firebase/config";
import "./Admin.css";

function AdminLogin() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setChecking(false);
        return;
      }
      try {
        const token = await getIdTokenResult(user);
        if (token.claims.admin === true) {
          navigate("/secretlogin/dashboard", { replace: true });
          return;
        }
        await signOut(auth);
        setError("This account is not authorized to access the administration dashboard.");
      } catch (authError) {
        setError("We could not verify administrator access. Please sign in again.");
      }
      setChecking(false);
    });
    return unsubscribe;
  }, [navigate]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
      const token = await getIdTokenResult(credential.user, true);
      if (token.claims.admin !== true) {
        await signOut(auth);
        setPassword("");
        setError("Access denied. This account has not been granted the administrator role.");
        return;
      }
      navigate("/secretlogin/dashboard", { replace: true });
    } catch (authError) {
      const code = authError?.code || "";
      if (["auth/invalid-credential", "auth/user-not-found", "auth/wrong-password"].includes(code)) {
        setError("The email address or password is incorrect.");
      } else if (code === "auth/too-many-requests") {
        setError("Too many unsuccessful attempts. Please try again later.");
      } else if (code === "auth/network-request-failed") {
        setError("A network error occurred. Check your connection and try again.");
      } else {
        setError("Sign-in failed. Please verify the account and Firebase Authentication settings.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="admin-auth-page">
      <Helmet>
        <title>Administrator Sign In | MDS</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <div className="admin-auth-topline">
        <Link to="/" className="admin-brand"><span>MDS</span><i />Software Development Services</Link>
        <span className="admin-private-label">PRIVATE ADMINISTRATION</span>
      </div>
      <section className="admin-auth-card" aria-labelledby="admin-login-title">
        <div className="admin-auth-mark">MDS <span>／</span> MANAGEMENT</div>
        <p className="admin-eyebrow">SECURE WORKSPACE</p>
        <h1 id="admin-login-title">Administrator sign in</h1>
        <p className="admin-auth-copy">Access customer inquiries, quotation requests, and follow-up records.</p>

        {error && <div className="admin-alert admin-alert-error" role="alert">{error}</div>}
        {checking ? (
          <div className="admin-loading-line"><span className="admin-spinner" /> Checking existing session…</div>
        ) : (
          <form className="admin-login-form" onSubmit={handleSubmit}>
            <label htmlFor="admin-email">Email address</label>
            <input id="admin-email" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={254} placeholder="admin@example.com" />
            <div className="admin-password-label">
              <label htmlFor="admin-password">Password</label>
            </div>
            <div className="admin-password-wrap">
              <input id="admin-password" type={showPassword ? "text" : "password"} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required maxLength={128} placeholder="Enter your password" />
              <button type="button" className="admin-show-password" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? "Hide" : "Show"}</button>
            </div>
            <button type="submit" className="admin-primary-button admin-login-button" disabled={busy || !email.trim() || !password}>
              {busy ? <><span className="admin-spinner admin-spinner-dark" /> Verifying access…</> : "Sign in securely"}
            </button>
          </form>
        )}
        <div className="admin-auth-foot"><span className="admin-lock-dot" /> Administrator accounts are provisioned by MDS only.</div>
      </section>
      <div className="admin-auth-bottom"><span>© {new Date().getFullYear()} MDS Software Development Services</span><Link to="/">Return to website</Link></div>
    </main>
  );
}

export default AdminLogin;
