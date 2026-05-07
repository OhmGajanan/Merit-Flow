import { Chrome } from "lucide-react";
import { useAuth } from "../contexts/AuthContext.jsx";

export function LoginPage() {
  const { oauthError } = useAuth();

  function continueWithGoogle() {
    window.location.href = "/api/auth/google";
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <h1>MeritFlow</h1>
        <p>Sign in with your registered Openhouse Google account.</p>
        {oauthError && <div className="alert error">{oauthError}</div>}
        <button className="btn primary google-btn" onClick={continueWithGoogle}>
          <Chrome size={18} />
          Continue with Google
        </button>
      </section>
    </main>
  );
}
