
import { Sprout } from "lucide-react";

function LoadingScreen() {
  return (
    <div className="loading-screen" role="status" aria-live="polite">
      <div className="loading-content">
        <div className="loading-logo">
          <Sprout size={30} strokeWidth={1.8} />
        </div>

        <h1 className="loading-brand">
          Good<span>Roots</span>
        </h1>

        <p className="loading-tagline">
          Growing a better tomorrow
        </p>

        <div className="loading-spinner">
          <span></span>
        </div>

        <p className="loading-message">
          Preparing your dashboard...
        </p>
      </div>
    </div>
  );
}

export default LoadingScreen;
