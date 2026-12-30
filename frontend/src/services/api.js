
import axios from "axios";

const api = axios.create({
  baseURL: "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 15000,
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    console.error(
      "API Error:",
      error.response?.data || error.message
    );

    return Promise.reject(error);
  }
);

export const getData = (response) => {
  return response?.data?.data ?? response?.data;
};

export const getErrorMessage = (error) => {
  return (
    error.response?.data?.message ||
    error.message ||
    "Something went wrong"
  );
};

export const patientAPI = {
  getAll: () => api.get("/patients"),
  getById: (id) => api.get(`/patients/${id}`),
  create: (data) => api.post("/patients", data),
  update: (id, data) => api.put(`/patients/${id}`, data),
  delete: (id) => api.delete(`/patients/${id}`),
};

export const testAPI = {
  getAll: () => api.get("/tests"),
  getById: (id) => api.get(`/tests/${id}`),
  create: (data) => api.post("/tests", data),
  update: (id, data) => api.put(`/tests/${id}`, data),
  delete: (id) => api.delete(`/tests/${id}`),
};

export const appointmentAPI = {
  getAll: (params) => api.get("/appointments", { params }),
  getById: (id) => api.get(`/appointments/${id}`),
  create: (data) => api.post("/appointments", data),
  update: (id, data) => api.put(`/appointments/${id}`, data),
  delete: (id) => api.delete(`/appointments/${id}`),
};

export const sampleAPI = {
  getAll: (params) => api.get("/samples", { params }),
  getById: (id) => api.get(`/samples/${id}`),
  create: (data) => api.post("/samples", data),
  update: (id, data) => api.put(`/samples/${id}`, data),
  delete: (id) => api.delete(`/samples/${id}`),
};

export const testResultAPI = {
  getAll: (params) => api.get("/test-results", { params }),
  getById: (id) => api.get(`/test-results/${id}`),
  getReport: (id) => api.get(`/test-results/${id}/report`),
  getPatientHistory: (patientId) => api.get(`/test-results/history/${patientId}`),
  create: (data) => api.post("/test-results", data),
  update: (id, data) => api.put(`/test-results/${id}`, data),
  approve: (id) => api.post(`/test-results/${id}/approve`),
  delete: (id) => api.delete(`/test-results/${id}`),
};

export const billingAPI = {
  getAll: (params) => api.get("/billing", { params }),
  getById: (id) => api.get(`/billing/${id}`),
  create: (data) => api.post("/billing", data),
  update: (id, data) => api.put(`/billing/${id}`, data),
  delete: (id) => api.delete(`/billing/${id}`),
  getPayments: (id) => api.get(`/billing/${id}/payments`),
  recordPayment: (id, data) => api.post(`/billing/${id}/payments`, data),
  refundPayment: (paymentId, data = {}) => api.post(`/billing/payments/${paymentId}/refund`, data),
};

export default api;
