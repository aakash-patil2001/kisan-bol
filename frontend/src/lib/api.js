import axios from "axios";

// Empty/missing REACT_APP_BACKEND_URL => same-origin "/api" (Docker: nginx proxies /api to the backend).
export const api = axios.create({ baseURL: `${process.env.REACT_APP_BACKEND_URL || ""}/api` });
