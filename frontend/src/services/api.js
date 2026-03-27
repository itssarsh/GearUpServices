import axios from "axios";
import { startGlobalLoading, stopGlobalLoading } from "../utils/loadingBridge";

const API = axios.create({
  baseURL: "http://localhost:5000/api",
});

// Attach the stored token to every request automatically.
API.interceptors.request.use((req) => {
  if (!req.skipGlobalLoader) {
    startGlobalLoading();
  }

  const token = localStorage.getItem("token");
  if (token) {
    req.headers.Authorization = `Bearer ${token}`;
  }

  return req;
}, (error) => {
  stopGlobalLoading();
  return Promise.reject(error);
});

API.interceptors.response.use((response) => {
  if (!response.config?.skipGlobalLoader) {
    stopGlobalLoading();
  }

  return response;
}, (error) => {
  if (!error.config?.skipGlobalLoader) {
    stopGlobalLoading();
  }

  return Promise.reject(error);
});

export default API;
