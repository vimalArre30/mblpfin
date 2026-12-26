/** Left-hand panel shared by the log in and onboarding screens. */
export default function AuthSide() {
  return (
    <div className="lg-side">
      <h1>Your money, where you left it.</h1>
      <p className="lede">Log in with your phone number. New here? The same number creates your account in under a minute.</p>
      <ul className="lg-points">
        <li>
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
          <span><b>No password to remember.</b> A 6-digit code comes by SMS each time.</span>
        </li>
        <li>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a4 4 0 0 1 4 4v4a4 4 0 0 1-8 0V7a4 4 0 0 1 4-4z" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
          <span><b>Same account everywhere.</b> Your phone and your laptop open the same books.</span>
        </li>
        <li>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l5 5L20 6" /></svg>
          <span><b>Free for the first 1,000 people.</b> No limits, no card.</span>
        </li>
      </ul>
    </div>
  );
}
