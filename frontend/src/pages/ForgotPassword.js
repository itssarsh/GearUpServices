import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useToast } from "../components/ToastProvider";
import API from "../services/api";
import { getDashboardRouteForRole, getStoredUser } from "../utils/session";
import "./ForgotPassword.css";

const forgotPasswordContent = {
  customer: {
    badge: "Customer Recovery",
    eyebrow: "Forgot Password",
    heading: "Reset your password",
    subheading: "Enter your registered email to continue with password reset.",
    heroTitle: "Recover customer access without leaving the service portal.",
    heroText:
      "Use this screen to start the password reset flow for customer accounts. Backend reset API can be connected later.",
    helperTitle: "What happens next?",
    helperText:
      "Once your reset API is ready, this form can send a reset link or OTP to the user's email.",
    loginRoute: "/",
    submitLabel: "Send reset request",
  },
  mechanic: {
    badge: "Workshop Recovery",
    eyebrow: "Forgot Password",
    heading: "Reset workshop password",
    subheading: "Enter your workshop account email to continue.",
    heroTitle: "Help workshop staff get back into the portal quickly.",
    heroText:
      "This screen is ready for the workshop forgot-password flow. You can connect the backend reset logic whenever you're ready.",
    helperTitle: "Ready for integration",
    helperText:
      "This page currently handles only the frontend experience and keeps the workshop portal separate from customer recovery.",
    loginRoute: "/workshop/login",
    submitLabel: "Send reset request",
  },
};

export default function ForgotPassword({ portalMode = "customer" }) {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();
  const content = forgotPasswordContent[portalMode];

  useEffect(() => {
    const token = localStorage.getItem("token");
    const user = getStoredUser();

    if (token && user?.role) {
      navigate(getDashboardRouteForRole(user.role), { replace: true });
    }
  }, [navigate]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (email.trim() === "") {
      toast.error("Email is required");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await API.post("/users/forgot-password", {
        email: email.trim(),
      });

      toast.success(
        response.data?.message ||
          "If an account exists, reset instructions have been sent."
      );
      setEmail("");
    } catch (error) {
      toast.error(
        error.response?.data?.error || "Failed to send forgot password request"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="forgot-password-page">
      <div className="forgot-password-page__backdrop"></div>

      <div className="forgot-password-layout">
        <div className="forgot-password-hero">
          <span className="forgot-password-hero__badge">{content.badge}</span>
          <h1>{content.heroTitle}</h1>
          <p>{content.heroText}</p>

          <div className="forgot-password-hero__panel">
            <strong>{content.helperTitle}</strong>
            <span>{content.helperText}</span>
          </div>
        </div>

        <form className="forgot-password-card" onSubmit={handleSubmit}>
          <div className="forgot-password-card__header">
            <p className="forgot-password-card__eyebrow">{content.eyebrow}</p>
            <h2>{content.heading}</h2>
            <span>{content.subheading}</span>
          </div>

          <label className="forgot-password-card__field">
            <span>Email</span>
            <input
              placeholder="Enter your registered email"
              type="email"
              value={email}
              disabled={isSubmitting}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>

          <button
            className="forgot-password-card__button"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Sending..." : content.submitLabel}
          </button>

          <p className="forgot-password-card__footer">
            Remember your password? <Link to={content.loginRoute}>Back to login</Link>
          </p>
        </form>
      </div>
    </section>
  );
}
