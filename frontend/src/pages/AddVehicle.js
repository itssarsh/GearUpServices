import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../services/api";
import { useToast } from "../components/ToastProvider";
import {
  getDashboardRouteForRole,
  getLoginRouteForRole,
  getStoredUser,
} from "../utils/session";
import "./AddProduct.css";

export default function AddVehicle({ portalMode = "customer" }) {
  const [form, setForm] = useState({
    registrationNumber: "",
    vehicleType: "Car",
    brand: "",
    model: "",
    manufactureYear: "",
    ownerName: "",
    ownerPhone: "",
    notes: "",
  });
  const [isSaving, setIsSaving] = useState(false);
  const navigate = useNavigate();
  const user = getStoredUser();
  const toast = useToast();
  const fallbackRole = portalMode === "mechanic" ? "mechanic" : "customer";
  const ownerDetailsRequired = user?.role !== "customer";
  const dashboardRoute = getDashboardRouteForRole(user?.role || fallbackRole);
  const loginRoute = getLoginRouteForRole(user?.role || fallbackRole);
  const basicFieldsCompleted = [
    form.registrationNumber,
    form.brand,
    form.model,
  ].filter((value) => value.trim()).length;
  const ownerFieldsCompleted = [form.ownerName, form.ownerPhone].filter((value) =>
    value.trim()
  ).length;

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previousForm) => ({ ...previousForm, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (
      !form.registrationNumber.trim() ||
      !form.brand.trim() ||
      !form.model.trim()
    ) {
      toast.error("Vehicle registration, brand, and model are required.");
      return;
    }

    if (
      ownerDetailsRequired &&
      (!form.ownerName.trim() || !form.ownerPhone.trim())
    ) {
      toast.error("Owner name and phone are required for mechanic entry.");
      return;
    }

    setIsSaving(true);

    try {
      await API.post("/vehicles", {
        ...form,
        manufactureYear: form.manufactureYear
          ? Number(form.manufactureYear)
          : null,
      });

      toast.success("Vehicle saved successfully");
      navigate(dashboardRoute);
    } catch (error) {
      if (error.response?.status === 401 || error.response?.status === 403) {
        toast.info(error.response?.data?.error || "Please login again.");
        navigate(loginRoute);
        return;
      }

      toast.error(error.response?.data?.error || "Failed to save vehicle");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="add-product-page">
      <div className="add-product-page__backdrop"></div>

      <div className="add-product-layout">
        <div className="add-product-hero">
          <div className="add-product-hero__top">
            <Link className="add-product-hero__back" to={dashboardRoute}>
              Back to dashboard
            </Link>
            <span className="add-product-hero__badge">Vehicle Entry</span>
          </div>

          <div className="add-product-hero__heading">
            <h1>Add a vehicle</h1>
            <p>
              Save vehicle details once, then use the same record for future
              service history.
            </p>
          </div>

          <div className="add-product-hero__meta">
            <article className="add-product-hero__meta-card add-product-hero__meta-card--wide">
              <span>Current registration</span>
              <strong>
                {form.registrationNumber.trim() || "Registration not added yet"}
              </strong>
            </article>
            <article className="add-product-hero__meta-card">
              <span>Progress</span>
              <strong>{basicFieldsCompleted}/3 filled</strong>
            </article>
            <article className="add-product-hero__meta-card">
              <span>Owner details</span>
              <strong>
                {ownerDetailsRequired
                  ? `${ownerFieldsCompleted}/2 ready`
                  : "Auto from profile"}
              </strong>
            </article>
            <article className="add-product-hero__meta-card">
              <span>Vehicle type</span>
              <strong>{form.vehicleType || "Not selected"}</strong>
            </article>
            <article className="add-product-hero__meta-card">
              <span>Entry mode</span>
              <strong>
                {ownerDetailsRequired
                  ? "Workshop-assisted entry"
                  : "Customer self entry"}
              </strong>
            </article>
          </div>
        </div>

        <form className="add-product-card" onSubmit={handleSubmit}>
          <div className="add-product-card__header">
            <p className="add-product-card__eyebrow">New Vehicle</p>
            <h2>Add vehicle</h2>
            <span>
              Save the basic details now. Service records can be created for
              this vehicle afterward.
            </span>
          </div>

          <div className="add-product-card__section">
            <div className="add-product-card__section-head">
              <div>
                <h3>Vehicle basics</h3>
                <p>
                  Add the core details first so this record is easy to search
                  and reuse later.
                </p>
              </div>
              <span className="add-product-card__section-tag">Required</span>
            </div>

            <div className="add-product-card__grid">
              <label className="add-product-card__field">
                <span>Registration Number</span>
                <input
                  name="registrationNumber"
                  placeholder="GJ01AB1234"
                  value={form.registrationNumber}
                  onChange={handleChange}
                />
              </label>

              <label className="add-product-card__field">
                <span>Vehicle Type</span>
                <select
                  name="vehicleType"
                  value={form.vehicleType}
                  onChange={handleChange}
                >
                  <option value="Car">Car</option>
                  <option value="Tractor">Tractor</option>
                  <option value="Bike">Bike</option>
                  <option value="Truck">Truck</option>
                  <option value="Other">Other</option>
                </select>
              </label>

              <label className="add-product-card__field">
                <span>Brand</span>
                <input
                  name="brand"
                  placeholder="Mahindra / Tata / Maruti"
                  value={form.brand}
                  onChange={handleChange}
                />
              </label>

              <label className="add-product-card__field">
                <span>Model</span>
                <input
                  name="model"
                  placeholder="Bolero / 575 DI / Swift"
                  value={form.model}
                  onChange={handleChange}
                />
              </label>

              <label className="add-product-card__field">
                <span>Manufacture Year</span>
                <input
                  name="manufactureYear"
                  placeholder="2022"
                  type="number"
                  value={form.manufactureYear}
                  onChange={handleChange}
                />
              </label>
            </div>
          </div>

          {ownerDetailsRequired && (
            <div className="add-product-card__section">
            <div className="add-product-card__section-head">
              <div>
                <h3>Owner details</h3>
                <p>
                  Workshop entries should include the customer contact so
                    future service history stays linked correctly.
                  </p>
                </div>
                <span className="add-product-card__section-tag">For mechanics</span>
              </div>

              <div className="add-product-card__grid">
                <label className="add-product-card__field">
                  <span>Owner Name</span>
                  <input
                    name="ownerName"
                    placeholder="Customer full name"
                    value={form.ownerName}
                    onChange={handleChange}
                  />
                </label>

                <label className="add-product-card__field">
                  <span>Owner Phone</span>
                  <input
                    name="ownerPhone"
                    placeholder="10 digit number"
                    maxLength={10}
                    value={form.ownerPhone}
                    onChange={handleChange}
                  />
                </label>
              </div>
            </div>
          )}

          <div className="add-product-card__section">
            <div className="add-product-card__section-head">
              <div>
                <h3>Additional note</h3>
                <p>
                  Capture quick workshop notes like color, variant, or an
                  already-known issue.
                </p>
              </div>
              <span className="add-product-card__section-tag">Optional</span>
            </div>

            <div className="add-product-card__grid">
              <label className="add-product-card__field add-product-card__field--span-2">
                <span>Notes</span>
                <textarea
                  name="notes"
                  placeholder="Optional notes like color, variant, existing issue, etc."
                  rows="4"
                  value={form.notes}
                  onChange={handleChange}
                />
              </label>
            </div>
          </div>

          <div className="add-product-card__footer-block">
            <button className="add-product-card__button" disabled={isSaving} type="submit">
              {isSaving ? "Saving..." : "Save Vehicle"}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
