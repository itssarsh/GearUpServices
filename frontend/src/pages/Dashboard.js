import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useToast } from "../components/ToastProvider";
import API from "../services/api";
import {
  clearSession,
  getDashboardRouteForRole,
  getLoginRouteForRole,
  getPortalPrefixForRole,
  getStoredUser,
  isWorkshopRole,
} from "../utils/session";
import "./Dashboard.css";

export default function Dashboard({ portalMode = "customer" }) {
  const [vehicles, setVehicles] = useState([]);
  const [serviceRecords, setServiceRecords] = useState([]);
  const [user, setUser] = useState(getStoredUser());
  const navigate = useNavigate();
  const toast = useToast();
  const fallbackRole = portalMode === "mechanic" ? "mechanic" : "customer";
  const isCustomer = user?.role === "customer";
  const isMechanic = user?.role === "mechanic" || user?.role === "admin";
  const portalPrefix = getPortalPrefixForRole(user?.role || fallbackRole);
  const loginRoute =
    user?.role ? getLoginRouteForRole(user.role) : getLoginRouteForRole(fallbackRole);
  const addVehicleRoute = `${portalPrefix}/vehicles/new`;
  const addServiceRoute = `${portalPrefix}/service-records/new`;
  const profileRoute = `${portalPrefix}/profile`;

  const totalRevenue = serviceRecords.reduce(
    (sum, record) => sum + Number(record.amount || 0),
    0
  );
  const completedJobs = serviceRecords.filter(
    (record) => record.status === "completed" || record.status === "delivered"
  ).length;
  const pendingJobs = serviceRecords.filter(
    (record) => record.status === "pending" || record.status === "in_progress"
  ).length;
  const vehicleSummaries = vehicles.map((vehicle) => {
    const relatedRecords = serviceRecords.filter(
      (record) => String(record.vehicle_id) === String(vehicle.id)
    );
    const latestRecord = relatedRecords[0];
    const completedVehicleJobs = relatedRecords.filter(
      (record) => record.status === "completed" || record.status === "delivered"
    ).length;

    return {
      ...vehicle,
      serviceCount: relatedRecords.length,
      completedJobs: completedVehicleJobs,
      lastServiceDate: latestRecord?.service_date || null,
      nextServiceDate: latestRecord?.next_service_date || null,
      latestStatus: latestRecord?.status || "not_started",
      latestServiceType: latestRecord?.service_type || "No service yet",
    };
  });

  const formatPrice = (price) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 2,
    }).format(price ?? 0);

  const formatDate = (date) => {
    if (!date) {
      return "Not set";
    }

    return new Intl.DateTimeFormat("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(date));
  };

  const formatVehicleType = (value) => {
    if (!value) {
      return "Vehicle";
    }

    return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
  };

  const formatStatus = (value) => {
    if (!value) {
      return "Not started";
    }

    return value
      .split("_")
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(" ");
  };

  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) {
      navigate(loginRoute, { replace: true });
      return;
    }

    const loadDashboard = async () => {
      try {
        const [vehiclesResponse, recordsResponse, profileResponse] =
          await Promise.all([
            API.get("/vehicles"),
            API.get("/service-records"),
            API.get("/users/me"),
          ]);

        const profile = profileResponse.data;
        const shouldUseWorkshopPortal = isWorkshopRole(profile.role);
        const isWorkshopPortal = portalMode === "mechanic";

        if (shouldUseWorkshopPortal !== isWorkshopPortal) {
          navigate(getDashboardRouteForRole(profile.role), { replace: true });
          return;
        }

        setVehicles(vehiclesResponse.data);
        setServiceRecords(recordsResponse.data);
        setUser(profile);
      } catch (error) {
        console.error(error);
        toast.error(error.response?.data?.error || "Please login again.");
        clearSession();
        navigate(loginRoute, { replace: true });
      }
    };

    loadDashboard();
  }, [loginRoute, navigate, portalMode, toast]);

  const logoutUser = async () => {
    try {
      await API.post("/users/logout");
    } catch (error) {
      console.error(error);
      toast.error(error.response?.data?.error || "Logout failed.");
    } finally {
      const nextLoginRoute = getLoginRouteForRole(user?.role);
      clearSession();
      navigate(nextLoginRoute, { replace: true });
    }
  };

  const roleLabel =
    user?.role === "mechanic"
      ? "Mechanic workspace"
      : user?.role === "admin"
        ? "Workshop admin"
        : "Customer service view";
  const heroTitle = isCustomer
    ? "Track your vehicles, service updates, and next maintenance at a glance."
    : "Manage vehicle repairs and service history in one place.";
  const heroDescription = isCustomer
    ? "Keep an eye on your registered vehicles, recent workshop activity, and upcoming service dates from one clean dashboard."
    : "Mechanics can add vehicles and save service records, while customers can review their vehicle history and upcoming service dates.";
  const heroHighlights = [
    {
      label: isCustomer ? "My vehicles" : "Registered vehicles",
      value: vehicles.length,
    },
    {
      label: isCustomer ? "Service updates" : "Pending jobs",
      value: isCustomer ? serviceRecords.length : pendingJobs,
    },
    {
      label: isCustomer ? "Next services due" : "Completed jobs",
      value: isCustomer
        ? vehicleSummaries.filter((vehicle) => vehicle.nextServiceDate).length
        : completedJobs,
    },
  ];

  return (
    <section className="dashboard-page">
      <div className="dashboard-page__backdrop"></div>

      <div className="dashboard-container">
        <header className="dashboard-hero">
          <div className="dashboard-hero__content">
            <p className="dashboard-hero__eyebrow">{roleLabel}</p>
            <h1>{heroTitle}</h1>
            <p className="dashboard-hero__description">{heroDescription}</p>

            <div className="dashboard-hero__highlights">
              {heroHighlights.map((item) => (
                <article className="dashboard-highlight" key={item.label}>
                  <span>{item.label}</span>
                  <strong>{item.value}</strong>
                </article>
              ))}
            </div>

            <div className="dashboard-hero__actions">
              <div className="dashboard-hero__buttons">
                <Link className="dashboard-hero__button" to={addVehicleRoute}>
                  Add Vehicle
                </Link>
                {user?.role !== "customer" && (
                  <Link
                    className="dashboard-hero__secondary dashboard-hero__secondary-link"
                    to={addServiceRoute}
                  >
                    Add Service
                  </Link>
                )}
                <Link
                  className="dashboard-hero__secondary dashboard-hero__secondary-link"
                  to={profileRoute}
                >
                  Profile
                </Link>
                <button
                  className="dashboard-hero__secondary"
                  type="button"
                  onClick={logoutUser}
                >
                  Logout
                </button>
              </div>
            </div>
          </div>

          <div className="dashboard-hero__panel">
            <div className="dashboard-hero__panel-label">Workshop Snapshot</div>
            <div className="dashboard-hero__stats">
              <article className="dashboard-stat">
                <span>Registered Vehicles</span>
                <strong>{vehicles.length}</strong>
              </article>

              <article className="dashboard-stat">
                <span>Total Service Value</span>
                <strong>{formatPrice(totalRevenue)}</strong>
              </article>

              <article className="dashboard-stat">
                <span>Pending Jobs</span>
                <strong>{pendingJobs}</strong>
              </article>
            </div>

            <div className="dashboard-hero__foot">
              <span>Completed or Delivered</span>
              <strong>{completedJobs}</strong>
            </div>
          </div>
        </header>

        {isCustomer && (
          <section className="dashboard-section dashboard-section--vehicles">
            <div className="dashboard-section__header">
              <div>
                <p className="dashboard-section__eyebrow">My Vehicles</p>
                <h2>Your registered vehicles</h2>
                <span>
                  Track your latest service date, current job status, and next
                  due service for each registered vehicle.
                </span>
              </div>
            </div>

            <div className="dashboard-grid">
              {vehicleSummaries.length > 0 ? (
                vehicleSummaries.map((vehicle) => (
                  <article
                    className="dashboard-card dashboard-card--vehicle"
                    key={vehicle.id}
                  >
                    <div className="dashboard-card__top">
                      <div className="dashboard-card__icon">
                        {vehicle.model?.charAt(0)?.toUpperCase() || ""}
                      </div>
                      <span className="dashboard-card__pill">
                        {formatVehicleType(vehicle.vehicle_type)}
                      </span>
                    </div>

                    <div className="dashboard-card__content">
                      <h3>
                        {vehicle.brand} {vehicle.model}
                      </h3>
                      <p>{vehicle.registration_number}</p>
                    </div>

                    <div className="dashboard-vehicle-card__stats">
                      <div className="dashboard-vehicle-card__stat">
                        <span>Last service</span>
                        <strong>{formatDate(vehicle.lastServiceDate)}</strong>
                      </div>

                      <div className="dashboard-vehicle-card__stat">
                        <span>Current status</span>
                        <strong>{formatStatus(vehicle.latestStatus)}</strong>
                      </div>
                    </div>

                    <div className="dashboard-card__meta">
                      <div>
                        <span>Service visits</span>
                        <strong>{vehicle.serviceCount}</strong>
                      </div>

                      <div>
                        <span>Last service type</span>
                        <strong>{vehicle.latestServiceType}</strong>
                      </div>
                    </div>

                    <div className="dashboard-card__footer">
                      <div>
                        <span>Next service</span>
                        <strong>{formatDate(vehicle.nextServiceDate)}</strong>
                      </div>

                      <div>
                        <span>Registered on</span>
                        <strong>{formatDate(vehicle.created_at)}</strong>
                      </div>
                    </div>
                  </article>
                ))
              ) : (
                <div className="dashboard-empty">
                  <div className="dashboard-empty__badge">
                    No vehicles registered
                  </div>
                  <h3>Add your first vehicle to start tracking service history.</h3>
                  <p>
                    Once a vehicle is registered, you will see it here with its
                    service count, latest status, and next service date.
                  </p>
                  <Link className="dashboard-empty__button" to={addVehicleRoute}>
                    Register first vehicle
                  </Link>
                </div>
              )}
            </div>
          </section>
        )}

        <section className="dashboard-section">
          <div className="dashboard-section__header">
            <div>
              <p className="dashboard-section__eyebrow">Service History</p>
              <h2>
                {isCustomer
                  ? "Recent updates for your vehicles"
                  : "Recent vehicle records"}
              </h2>
              <span>
                {isCustomer
                  ? "Review the latest service updates linked to your vehicles."
                  : "Review recent vehicle records and edit service details directly from each card."}
              </span>
            </div>
            <Link className="dashboard-section__link" to={addVehicleRoute}>
              Register Another Vehicle
            </Link>
          </div>

          <div className="dashboard-grid">
            {serviceRecords.length > 0 ? (
              serviceRecords.map((record) => (
                <article className="dashboard-card" key={record.id}>
                  <div className="dashboard-card__top">
                    <div className="dashboard-card__icon">
                      {record.model?.charAt(0)?.toUpperCase() || ""}
                    </div>
                    <span className="dashboard-card__pill">
                      {formatStatus(record.status) || "Pending"}
                    </span>
                  </div>

                  <div className="dashboard-card__content">
                    <h3>
                      {record.brand} {record.model}
                    </h3>
                    {isCustomer ? (
                      <p>
                        {record.service_type} for {record.registration_number}.
                        {record.complaint ? ` Complaint: ${record.complaint}` : ""}
                      </p>
                    ) : (
                      <p>
                        {record.service_type} for {record.registration_number}.
                        {record.complaint
                          ? ` Complaint: ${record.complaint}`
                          : " "}
                      </p>
                    )}
                  </div>

                  <div className="dashboard-card__meta">
                    {isCustomer ? (
                      <>
                        <div>
                          <span>Last service date</span>
                          <strong>{formatDate(record.service_date)}</strong>
                        </div>

                        <div>
                          <span>Current status</span>
                          <strong>{formatStatus(record.status)}</strong>
                        </div>
                      </>
                    ) : (
                      <>
                        <div>
                          <span>Owner</span>
                          <strong>{record.owner_name}</strong>
                        </div>

                        <div>
                          <span>Mechanic</span>
                          <strong>{record.mechanic_name || "Workshop entry"}</strong>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="dashboard-card__footer">
                    <div>
                      <span>Bill amount</span>
                      <strong>{formatPrice(record.amount)}</strong>
                    </div>

                    <div>
                      <span>Next service</span>
                      <strong>{formatDate(record.next_service_date)}</strong>
                    </div>
                  </div>

                  {isMechanic && (
                    <div className="dashboard-card__actions">
                      <Link
                        className="dashboard-card__edit"
                        to={`${portalPrefix}/service-records/${record.id}/edit`}
                      >
                        Edit Service
                      </Link>
                    </div>
                  )}
                </article>
              ))
            ) : (
              <div className="dashboard-empty">
                <div className="dashboard-empty__badge">No records yet</div>
                <h3>Start by adding a vehicle and then creating its first service record.</h3>
                <p>
                  The project structure is now ready with registration, service
                  history, owner details, and role-based access as the
                  foundation.
                </p>
                <Link className="dashboard-empty__button" to={addVehicleRoute}>
                  Add First Vehicle
                </Link>
              </div>
            )}
          </div>
        </section>
      </div>
    </section>
  );
}
