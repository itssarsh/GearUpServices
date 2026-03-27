import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import API from "../services/api";
import { useToast } from "../components/ToastProvider";
import {
  getDashboardRouteForRole,
  getLoginRouteForRole,
  getStoredUser,
} from "../utils/session";
import "./AddProduct.css";

export default function AddServiceRecord({ portalMode = "customer" }) {
  const [vehicles, setVehicles] = useState([]);
  const [form, setForm] = useState({
    vehicleId: "",
    serviceType: "",
    complaint: "",
    workSummary: "",
    status: "pending",
    amount: "",
    kmReading: "",
    serviceDate: "",
    nextServiceDate: "",
  });
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingRecord, setIsLoadingRecord] = useState(false);
  const navigate = useNavigate();
  const { recordId } = useParams();
  const isEditing = Boolean(recordId);
  const user = getStoredUser();
  const toast = useToast();
  const fallbackRole = portalMode === "mechanic" ? "mechanic" : "customer";
  const dashboardRoute = getDashboardRouteForRole(user?.role || fallbackRole);
  const loginRoute = getLoginRouteForRole(user?.role || fallbackRole);
  const formatStatus = (value) => {
    if (!value) {
      return "Not set";
    }

    return value
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };
  const isBillingRequired =
    form.status === "completed" || form.status === "delivered";

  const selectedVehicle =
    vehicles.find((vehicle) => String(vehicle.id) === form.vehicleId) || null;
  const requiredFieldTarget = isBillingRequired ? 7 : 3;
  const serviceFieldsCompleted = [
    form.vehicleId,
    form.serviceType,
    form.status,
    ...(isBillingRequired
      ? [form.amount, form.kmReading, form.serviceDate, form.nextServiceDate]
      : []),
  ].filter((value) => String(value).trim()).length;

  useEffect(() => {
    if (user?.role === "customer") {
      navigate(dashboardRoute);
      return;
    }

    const loadForm = async () => {
      setIsLoadingRecord(isEditing);

      try {
        const requests = [API.get("/vehicles")];

        if (isEditing) {
          requests.push(API.get(`/service-records/${recordId}`));
        }

        const [vehiclesResponse, recordResponse] = await Promise.all(requests);

        setVehicles(vehiclesResponse.data);

        if (recordResponse) {
          const record = recordResponse.data;

          setForm({
            vehicleId: String(record.vehicle_id ?? ""),
            serviceType: record.service_type ?? "",
            complaint: record.complaint ?? "",
            workSummary: record.work_summary ?? "",
            status: record.status ?? "pending",
            amount:
              record.amount !== null && record.amount !== undefined
                ? String(record.amount)
                : "",
            kmReading:
              record.km_reading !== null && record.km_reading !== undefined
                ? String(record.km_reading)
                : "",
            serviceDate: record.service_date
              ? String(record.service_date).slice(0, 10)
              : "",
            nextServiceDate: record.next_service_date
              ? String(record.next_service_date).slice(0, 10)
              : "",
          });
        }
      } catch (error) {
        console.error(error);
        toast.error(
          error.response?.data?.error ||
            (isEditing
              ? "Failed to load service record"
              : "Failed to load vehicles")
        );

        if (isEditing) {
          navigate(dashboardRoute);
        }
      } finally {
        setIsLoadingRecord(false);
      }
    };

    loadForm();
  }, [dashboardRoute, isEditing, navigate, recordId, toast, user?.role]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previousForm) => ({ ...previousForm, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.vehicleId || !form.serviceType.trim() || !form.status.trim()) {
      toast.error("Vehicle, service type, and status are required.");
      return;
    }

    if (
      isBillingRequired &&
      (!String(form.amount).trim() ||
        !String(form.kmReading).trim() ||
        !form.serviceDate ||
        !form.nextServiceDate)
    ) {
      toast.error(
        "For completed or delivered records, bill amount, KM reading, service date, and next service date are required."
      );
      return;
    }

    setIsSaving(true);

    try {
      const payload = {
        ...form,
        vehicleId: Number(form.vehicleId),
        amount: form.amount ? Number(form.amount) : 0,
        kmReading: form.kmReading ? Number(form.kmReading) : null,
      };

      if (isEditing) {
        await API.put(`/service-records/${recordId}`, payload);
      } else {
        await API.post("/service-records", payload);
      }

      toast.success(
        isEditing
          ? "Service record updated successfully"
          : "Service record saved successfully"
      );
      navigate(dashboardRoute);
    } catch (error) {
      if (error.response?.status === 401 || error.response?.status === 403) {
        toast.info(error.response?.data?.error || "Please login again.");
        navigate(loginRoute);
        return;
      }

      toast.error(
        error.response?.data?.error ||
          (isEditing
            ? "Failed to update service record"
            : "Failed to save service record")
      );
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
            <span className="add-product-hero__badge">
              {isEditing ? "Service Update" : "Service Entry"}
            </span>
          </div>

          <div className="add-product-hero__heading">
            <h1>{isEditing ? "Edit service record" : "Add a service record"}</h1>
            <p>
              {isEditing
                ? "Update service details, billing, and next due schedule from one clean screen."
                : "Capture billing, scheduling, and optional complaint details in one clean entry."}
            </p>
          </div>

          <div className="add-product-hero__meta">
            <article className="add-product-hero__meta-card add-product-hero__meta-card--wide">
              <span>Current service context</span>
              <strong>
                {selectedVehicle
                  ? `${selectedVehicle.registration_number} · ${selectedVehicle.brand} ${selectedVehicle.model}`
                  : "Select a vehicle to see live context"}
              </strong>
            </article>
            <article className="add-product-hero__meta-card">
              <span>Vehicles available</span>
              <strong>{vehicles.length}</strong>
            </article>
            <article className="add-product-hero__meta-card">
              <span>Core fields</span>
              <strong>{serviceFieldsCompleted}/{requiredFieldTarget} ready</strong>
            </article>
            <article className="add-product-hero__meta-card">
              <span>Status</span>
              <strong>{formatStatus(form.status)}</strong>
            </article>
            <article className="add-product-hero__meta-card">
              <span>Bill estimate</span>
              <strong>{form.amount ? `Rs. ${form.amount}` : "Not added"}</strong>
            </article>
          </div>

          <div className="add-product-hero__highlights">
            <div>
              <strong>Service flow</strong>
              <span>
                Completed and delivered records need billing and schedule details.
              </span>
            </div>
            <div>
              <strong>Customer view</strong>
              <span>Next service</span>
              <strong>{form.nextServiceDate || "Not scheduled"}</strong>
            </div>
          </div>
        </div>

        <form className="add-product-card" onSubmit={handleSubmit}>
          <div className="add-product-card__header">
            <p className="add-product-card__eyebrow">
              {isEditing ? "Edit Service Record" : "New Service Record"}
            </p>
            <h2>{isEditing ? "Update service entry" : "Add service entry"}</h2>
            <span>
              {isEditing
                ? "Review the current record and update its service details."
                : "Select a vehicle and store its service details."}
            </span>
          </div>

          <div className="add-product-card__section">
            <div className="add-product-card__grid">
              <label className="add-product-card__field add-product-card__field--span-2">
                <span>Select Vehicle</span>
                <select
                  name="vehicleId"
                  value={form.vehicleId}
                  onChange={handleChange}
                  required
                >
                  <option value="">Choose a vehicle</option>
                  {vehicles.map((vehicle) => (
                    <option key={vehicle.id} value={vehicle.id}>
                      {vehicle.registration_number} - {vehicle.brand} {vehicle.model}
                    </option>
                  ))}
                </select>
              </label>

              <label className="add-product-card__field">
                <span>Service Type</span>
                <input
                  name="serviceType"
                  placeholder="General service / Engine repair / Oil change"
                  value={form.serviceType}
                  onChange={handleChange}
                  required
                />
              </label>

              <label className="add-product-card__field">
                <span>Status</span>
                <select
                  name="status"
                  value={form.status}
                  onChange={handleChange}
                  required
                >
                  <option value="pending">Pending</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="delivered">Delivered</option>
                </select>
              </label>

              <label className="add-product-card__field add-product-card__field--span-2">
                <div className="add-product-card__field-label">
                  <span className="add-product-card__field-label-title">
                    Complaint
                  </span>
                  <span className="add-product-card__field-badge">Optional</span>
                </div>
                <textarea
                  name="complaint"
                  placeholder="What issue did the customer report?"
                  rows="4"
                  value={form.complaint}
                  onChange={handleChange}
                />
              </label>

              <label className="add-product-card__field add-product-card__field--span-2">
                <div className="add-product-card__field-label">
                  <span className="add-product-card__field-label-title">
                    Work Summary
                  </span>
                  <span className="add-product-card__field-badge">Optional</span>
                </div>
                <textarea
                  name="workSummary"
                  placeholder="What work was completed?"
                  rows="4"
                  value={form.workSummary}
                  onChange={handleChange}
                />
              </label>
            </div>
          </div>

          <div className="add-product-card__section">
            <div className="add-product-card__section-head">
              <div>
                <h3>Billing and schedule</h3>
                <p>
                  {isBillingRequired
                    ? "Billing and schedule are required for completed and delivered jobs."
                    : "Billing and schedule stay optional until the job is completed or delivered."}
                </p>
              </div>
              <span className="add-product-card__section-tag">
                {isBillingRequired ? "Required" : "Optional"}
              </span>
            </div>

            <div className="add-product-card__grid">
              <label className="add-product-card__field">
                <span>Bill Amount</span>
                <input
                  min="0"
                  name="amount"
                  placeholder="2500"
                  step="0.01"
                  type="number"
                  value={form.amount}
                  onChange={handleChange}
                  required={isBillingRequired}
                />
              </label>

              <label className="add-product-card__field">
                <span>KM Reading</span>
                <input
                  min="0"
                  name="kmReading"
                  placeholder="45210"
                  type="number"
                  value={form.kmReading}
                  onChange={handleChange}
                  required={isBillingRequired}
                />
              </label>

              <label className="add-product-card__field">
                <span>Service Date</span>
                <input
                  name="serviceDate"
                  type="date"
                  value={form.serviceDate}
                  onChange={handleChange}
                  required={isBillingRequired}
                />
              </label>

              <label className="add-product-card__field">
                <span>Next Service Date</span>
                <input
                  name="nextServiceDate"
                  type="date"
                  value={form.nextServiceDate}
                  onChange={handleChange}
                  required={isBillingRequired}
                />
              </label>
            </div>
          </div>

          <div className="add-product-card__footer-block">
            <button
              className="add-product-card__button"
              disabled={isSaving || isLoadingRecord}
              type="submit"
            >
              {isLoadingRecord ? (
                "Loading service record..."
              ) : isSaving ? (
                <span className="add-product-card__button-content">
                  <span className="add-product-card__button-spinner" aria-hidden="true"></span>
                  {isEditing ? "Updating service record..." : "Saving service record..."}
                </span>
              ) : (
                (isEditing ? "Update Service Record" : "Save Service Record")
              )}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
