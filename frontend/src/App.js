import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Signup from "./pages/Signup";
import Dashboard from "./pages/Dashboard";
import AddVehicle from "./pages/AddVehicle";
import AddServiceRecord from "./pages/AddServiceRecord";
import Profile from "./pages/Profile";
import { LoadingProvider } from "./components/LoadingProvider";
import { ToastProvider } from "./components/ToastProvider";
import "./App.css";

function App() {
  return (
    <div className="app-shell">
      <LoadingProvider>
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<Login portalMode="customer" />} />
              <Route path="/workshop/login" element={<Login portalMode="mechanic" />} />
              <Route
                path="/forgot-password"
                element={<ForgotPassword portalMode="customer" />}
              />
              <Route
                path="/workshop/forgot-password"
                element={<ForgotPassword portalMode="mechanic" />}
              />
              <Route
                path="/reset-password"
                element={<ResetPassword portalMode="customer" />}
              />
              <Route
                path="/workshop/reset-password"
                element={<ResetPassword portalMode="mechanic" />}
              />
              <Route path="/signup" element={<Signup signupMode="customer" />} />
              <Route path="/signup/customer" element={<Signup signupMode="customer" />} />
              <Route path="/workshop/signup" element={<Signup signupMode="mechanic" />} />
              <Route path="/dashboard" element={<Dashboard portalMode="customer" />} />
              <Route
                path="/workshop/dashboard"
                element={<Dashboard portalMode="mechanic" />}
              />
              <Route path="/vehicles/new" element={<AddVehicle portalMode="customer" />} />
              <Route
                path="/workshop/vehicles/new"
                element={<AddVehicle portalMode="mechanic" />}
              />
              <Route
                path="/service-records/new"
                element={<AddServiceRecord portalMode="customer" />}
              />
              <Route
                path="/workshop/service-records/new"
                element={<AddServiceRecord portalMode="mechanic" />}
              />
              <Route
                path="/service-records/:recordId/edit"
                element={<AddServiceRecord portalMode="customer" />}
              />
              <Route
                path="/workshop/service-records/:recordId/edit"
                element={<AddServiceRecord portalMode="mechanic" />}
              />
              <Route path="/profile" element={<Profile portalMode="customer" />} />
              <Route path="/workshop/profile" element={<Profile portalMode="mechanic" />} />
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </LoadingProvider>
    </div>
  );
}

export default App;
