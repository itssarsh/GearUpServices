import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useToast } from "../components/ToastProvider";
import API from "../services/api";
import {
  getDashboardRouteForRole,
  getStoredUser,
  isWorkshopRole,
  storeSession,
} from "../utils/session";
import "./Login.css";

const loginContent = {
  customer: {
    badge: "Customer Service Access",
    eyebrow: "Customer Login",
    heading: "Sign in",
    subheading: "Enter your credentials to open your vehicle service workspace.",
    heroTitle: "Track service history for your vehicles in one app.",
    heroText:
      "Customer accounts can monitor vehicle records, recent service updates, and upcoming maintenance dates from one place.",
    signupLink: "/signup",
    signupLabel: "Need an account?",
    signupAction: "Create",
    forgotPasswordLink: "/forgot-password",
    footerNote: "Workshop staff use a separate workshop portal.",
  },
  mechanic: {
    badge: "Workshop Staff Access",
    eyebrow: "Mechanic Login",
    heading: "Enter workshop portal",
    subheading: "Use your workshop account credentials to continue.",
    heroTitle: "Manage workshop jobs, vehicles, and service records from the staff portal.",
    heroText:
      "Mechanic and admin accounts use the workshop portal for job tracking, service updates, and vehicle management.",
    signupLink: "/workshop/signup",
    signupLabel: "Need an account?",
    signupAction: "Create",
    forgotPasswordLink: "/workshop/forgot-password",
    footerNote: "Customer accounts continue from the customer portal.",
  },
};

export default function Login({ portalMode = "customer" }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();
  const toast = useToast();
  const content = loginContent[portalMode];

  useEffect(() => {
    const token = localStorage.getItem("token");
    const user = getStoredUser();

    if (token && user?.role) {
      navigate(getDashboardRouteForRole(user.role), { replace: true });
    }
  }, [navigate]);

  const validations = async (event) => {
    event.preventDefault();

    if (email.trim() === "" || password.trim() === "") {
      toast.error("All fields are required");
      return;
    }

    handleLogin();
  };

  const handleLogin = async () => {
    try {
      const response = await API.post("/users/login", {
        email,
        password,
      });

      const belongsToWorkshopPortal = isWorkshopRole(response.data.user.role);
      const isWorkshopPortal = portalMode === "mechanic";

      if (belongsToWorkshopPortal !== isWorkshopPortal) {
        toast.error(
          isWorkshopPortal
            ? "Customer accounts must login from the customer portal"
            : "Workshop accounts must login from the workshop portal"
        );
        return;
      }

      storeSession(response.data.token, response.data.user);
      toast.success("Login successful");
      navigate(getDashboardRouteForRole(response.data.user.role));
    } catch (error) {
      toast.error(error.response?.data?.error || "Login failed");
    }
  };

  return (
    <section className="login-page">
      <div className="login-page__backdrop"></div>
      <div className="login-layout">
        <div className="login-hero">
          <span className="login-hero__badge">{content.badge}</span>
          <h1>{content.heroTitle}</h1>
          <p>{content.heroText}</p>

          <div className="login-hero__highlights">
            <div className="login-hero__item">
              <strong>Vehicle-based records</strong>
              <span>Every entry stays linked to a specific vehicle history.</span>
            </div>
            <div className="login-hero__item">
              <strong>Role-based access</strong>
              <span>
                {portalMode === "mechanic"
                  ? "Workshop staff get access to job and service workflows."
                  : "Customer accounts stay focused on their own service updates."}
              </span>
            </div>
          </div>
        </div>

        <form className="login-card" onSubmit={validations}>
          <div className="login-card__header">
            <p className="login-card__eyebrow">{content.eyebrow}</p>
            <h2>{content.heading}</h2>
            <span>{content.subheading}</span>
          </div>

          <label className="login-card__field">
            <span>Email</span>
            <input
              placeholder="Enter your email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>

          <label className="login-card__field">
            <span>Password</span>
            <input
              placeholder="Enter your password"
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>

          <div className="login-card__meta">
            <Link className="login-card__forgot-link" to={content.forgotPasswordLink}>
              Forgot password?
            </Link>
          </div>

          <button className="login-card__button" type="submit">
            {portalMode === "mechanic" ? "Login" : "Login"}
          </button>

          <p className="login-card__footer">
            {content.signupLabel} <Link to={content.signupLink}>{content.signupAction}</Link>
          </p>
        </form>
      </div>
    </section>
  );
}
