import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useToast } from "../components/ToastProvider";
import API from "../services/api";
import "./Signup.css";

const signupContent = {
  customer: {
    badge: "Customer Access",
    eyebrow: "Create Customer Account",
    heading: "Join as a customer",
    subheading: "Create an account to track your vehicles and service history.",
    heroTitle: "Customer accounts keep vehicle ownership and service updates in one place.",
    heroText:
      "Use the customer flow to review registered vehicles, follow upcoming service dates, and stay updated on workshop progress.",
    endpoint: "/users/signup/customer",
    submitLabel: "Create customer account",
    successMessage: "Customer account created successfully",
    loginRoute: "/",
    accessCodeRequired: false,
    stats: [
      {
        title: "Vehicle history",
        text: "See service records linked to your own vehicles.",
      },
      {
        title: "Service reminders",
        text: "Track pending and upcoming maintenance work.",
      },
    ],
  },
  mechanic: {
    badge: "Workshop Access",
    eyebrow: "Create Mechanic Account",
    heading: "Set up mechanic access",
    subheading: "Create a mechanic account with the workshop access code.",
    heroTitle: "Mechanic accounts are separated from customer signup for safer access control.",
    heroText:
      "This flow is meant for workshop staff. The backend verifies a mechanic access code before creating the account.",
    endpoint: "/users/signup/mechanic",
    submitLabel: "Create mechanic account",
    successMessage: "Mechanic account created successfully",
    loginRoute: "/workshop/login",
    accessCodeRequired: true,
    stats: [
      {
        title: "Workshop actions",
        text: "Add vehicles, service records, and update repair progress.",
      },
      {
        title: "Protected role",
        text: "Mechanic signup requires the workshop access code.",
      },
    ],
  },
};

function Signup({ signupMode }) {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    password: "",
    mechanicAccessCode: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();
  const content = signupContent[signupMode || "customer"];

  const validations = async (event) => {
    event.preventDefault();

    if (
      form.name.trim() === "" ||
      form.email.trim() === "" ||
      form.phone.trim() === "" ||
      form.address.trim() === "" ||
      form.password.trim() === ""
    ) {
      toast.error("All fields are required");
      return;
    }

    if (!/^\d{10}$/.test(form.phone)) {
      toast.error("Phone number must be 10 digits");
      return;
    }

    if (form.password.length < 6) {
      toast.error("Password must be at least 6 characters long");
      return;
    }

    if (content.accessCodeRequired && form.mechanicAccessCode.trim() === "") {
      toast.error("Mechanic access code is required");
      return;
    }

    handleSignup();
  };

  const handleSignup = async () => {
    setIsSubmitting(true);

    try {
      const payload = {
        name: form.name,
        email: form.email,
        phone: form.phone,
        address: form.address,
        password: form.password,
      };

      if (content.accessCodeRequired) {
        payload.mechanicAccessCode = form.mechanicAccessCode;
      }

      await API.post(content.endpoint, payload);
      toast.success(content.successMessage);
      window.setTimeout(() => {
        navigate(content.loginRoute);
      }, 900);
    } catch (error) {
      toast.error(error.response?.data?.error || "Signup failed");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="signup-page">
      <div className="signup-page__backdrop"></div>

      <div className="signup-layout">
        <form className="signup-card" onSubmit={validations}>
          <div className="signup-card__header">
            <p className="signup-card__eyebrow">{content.eyebrow}</p>
            <h2>{content.heading}</h2>
            <span>{content.subheading}</span>
          </div>

          <label className="signup-card__field">
            <span>Name</span>
            <input
              placeholder="Enter your full name"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
            />
          </label>

          <label className="signup-card__field">
            <span>Email</span>
            <input
              placeholder="Enter your email"
              type="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
            />
          </label>

          <label className="signup-card__field">
            <span>Address</span>
            <input
              placeholder="Enter your address"
              value={form.address}
              onChange={(event) => setForm({ ...form, address: event.target.value })}
            />
          </label>

          <label className="signup-card__field">
            <span>Phone Number</span>
            <input
              placeholder="Enter your phone number"
              type="tel"
              maxLength={10}
              value={form.phone}
              onChange={(event) => setForm({ ...form, phone: event.target.value })}
            />
          </label>

          <label className="signup-card__field">
            <span>Password</span>
            <input
              placeholder="Create a password"
              type="password"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
            />
          </label>

          {content.accessCodeRequired && (
            <label className="signup-card__field">
              <span>Mechanic Access Code</span>
              <input
                placeholder="Enter workshop access code"
                type="password"
                value={form.mechanicAccessCode}
                onChange={(event) =>
                  setForm({ ...form, mechanicAccessCode: event.target.value })
                }
              />
            </label>
          )}

          <button className="signup-card__button" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Creating account..." : content.submitLabel}
          </button>

          <p className="signup-card__footer">
            Already have access? <Link to={content.loginRoute}>Login here</Link>
          </p>
        </form>

        <div className="signup-hero">
          <span className="signup-hero__badge">{content.badge}</span>
          <h1>{content.heroTitle}</h1>
          <p>{content.heroText}</p>

          <div className="signup-hero__stats">
            {content.stats.map((item) => (
              <div className="signup-hero__stat" key={item.title}>
                <strong>{item.title}</strong>
                <span>{item.text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default Signup;
