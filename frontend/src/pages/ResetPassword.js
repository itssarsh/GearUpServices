import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useToast } from "../components/ToastProvider";
import API from "../services/api";
import { getDashboardRouteForRole, getStoredUser } from "../utils/session";
import "./ResetPassword.css";

const resetPasswordContent = {
  customer: {
    badge: "Customer Recovery",
    eyebrow: "Reset Password",
    heading: "Set a new password",
    subheading: "Create a new password for your customer account.",
    heroTitle: "Finish password recovery and get back into your service portal.",
    heroText:
      "Use the reset link from your email to open this page, then choose a secure new password for your customer account.",
    helperTitle: "Reset link required",
    helperText:
      "This page expects a reset token and email in the URL. If they are missing or expired, request a fresh reset link.",
    loginRoute: "/",
    forgotRoute: "/forgot-password",
    submitLabel: "Reset password",
  },
  mechanic: {
    badge: "Workshop Recovery",
    eyebrow: "Reset Password",
    heading: "Create workshop password",
    subheading: "Set a new password for your workshop account.",
    heroTitle: "Restore workshop access with a new secure password.",
    heroText:
      "Open the reset link from your email and set a new password to get back into the workshop portal.",
    helperTitle: "Need a valid link",
    helperText:
      "If the reset token is missing or expired, go back and request another forgot-password link for the workshop portal.",
    loginRoute: "/workshop/login",
    forgotRoute: "/workshop/forgot-password",
    submitLabel: "Reset password",
  },
};

export default function ResetPassword({ portalMode = "customer" }) {
  const [searchParams] = useSearchParams();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();
  const content = resetPasswordContent[portalMode];
  const email = useMemo(() => searchParams.get("email")?.trim() || "", [searchParams]);
  const token = useMemo(() => searchParams.get("token")?.trim() || "", [searchParams]);
  const hasValidResetParams = Boolean(email && token);

  useEffect(() => {
    const storedToken = localStorage.getItem("token");
    const user = getStoredUser();

    if (storedToken && user?.role) {
      navigate(getDashboardRouteForRole(user.role), { replace: true });
    }
  }, [navigate]);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!hasValidResetParams) {
      toast.error("Reset link is invalid. Please request a new link.");
      return;
    }

    if (password.trim() === "" || confirmPassword.trim() === "") {
      toast.error("All fields are required");
      return;
    }

    if (password.length < 6) {
      toast.error("Password must be at least 6 characters long");
      return;
    }

    if (password !== confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await API.post("/users/reset-password", {
        email,
        token,
        newPassword: password,
      });

      toast.success(response.data?.message || "Password reset successful");
      setPassword("");
      setConfirmPassword("");

      window.setTimeout(() => {
        navigate(content.loginRoute);
      }, 900);
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to reset password");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="reset-password-page">
      <div className="reset-password-page__backdrop"></div>

      <div className="reset-password-layout">
        <div className="reset-password-hero">
          <span className="reset-password-hero__badge">{content.badge}</span>
          <h1>{content.heroTitle}</h1>
          <p>{content.heroText}</p>

          <div className="reset-password-hero__panel">
            <strong>{content.helperTitle}</strong>
            <span>{content.helperText}</span>
          </div>
        </div>

        <form className="reset-password-card" onSubmit={handleSubmit}>
          <div className="reset-password-card__header">
            <p className="reset-password-card__eyebrow">{content.eyebrow}</p>
            <h2>{content.heading}</h2>
            <span>{content.subheading}</span>
          </div>

          <label className="reset-password-card__field">
            <span>Email</span>
            <input type="email" value={email} disabled />
          </label>

          <label className="reset-password-card__field">
            <span>New Password</span>
            <input
              placeholder="Enter new password"
              type="password"
              value={password}
              disabled={isSubmitting || !hasValidResetParams}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>

          <label className="reset-password-card__field">
            <span>Confirm Password</span>
            <input
              placeholder="Re-enter new password"
              type="password"
              value={confirmPassword}
              disabled={isSubmitting || !hasValidResetParams}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
          </label>

          {!hasValidResetParams && (
            <p className="reset-password-card__notice">
              Reset token ya email URL mein missing hai. Pehle forgot password se naya link
              generate kijiye.
            </p>
          )}

          <button
            className="reset-password-card__button"
            type="submit"
            disabled={isSubmitting || !hasValidResetParams}
          >
            {isSubmitting ? "Updating..." : content.submitLabel}
          </button>

          <p className="reset-password-card__footer">
            Need a new reset link? <Link to={content.forgotRoute}>Forgot password</Link>
          </p>
        </form>
      </div>
    </section>
  );
}
