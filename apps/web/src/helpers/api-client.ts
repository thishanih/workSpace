/**
 * Axios Instance Configuration
 *
 * This module creates and configures a centralized Axios instance for API communication
 * with automatic token management and refresh capabilities.
 *
 * Features:
 * - Automatic JWT token injection in request headers
 * - Token refresh on 401 unauthorized responses
 * - Cookie-based token storage and management
 * - Automatic logout on token refresh failure
 */

import axios from "axios";
import type {
  AxiosError,
  AxiosInstance,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from "axios";
import { deleteCookie, getCookie, setCookie } from "@/helpers/cookies";
import { TokenType } from "@/reusable/enum";

import { RefreshTokenApi } from "@/services/auth.service";

type RetryableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
};

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL;

if (!apiBaseUrl) {
  throw new Error("VITE_API_BASE_URL must be configured for API requests.");
}

// Token refresh state management
let isRefreshing = false;
let failedRequestsQueue: Array<(token: string) => void> = [];

const axiosInstance: AxiosInstance = axios.create({
  baseURL: apiBaseUrl,
  headers: {
    "Content-Type": "application/json", // Default content type for JSON APIs
  },
});

axiosInstance.interceptors.request.use(
  async (config) => {
    const accessToken = getCookie(TokenType.ACCESS_TOKEN);
    if (accessToken) {
      config.headers["Authorization"] = `Bearer ${accessToken}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);

axiosInstance.interceptors.response.use(
  async (response: AxiosResponse) => {
    return response;
  },
  async (error: unknown) => {
    if (!axios.isAxiosError(error)) {
      return Promise.reject(error);
    }

    const err: AxiosError = error;
    const originalConfig: RetryableRequestConfig | undefined = err.config;
    const isAuthenticationRequest =
      originalConfig?.url?.includes("/auth/login") ||
      originalConfig?.url?.includes("/auth/refresh");

    // Check if error is due to authentication and not already retried
    if (
      originalConfig &&
      !isAuthenticationRequest &&
      (err.response?.status === 401 || err.response?.status === 403) &&
      !originalConfig._retry
    ) {
      // If already refreshing, queue this request
      if (isRefreshing) {
        return new Promise((resolve) => {
          failedRequestsQueue.push((token: string) => {
            originalConfig.headers["Authorization"] = `Bearer ${token}`;
            resolve(axiosInstance(originalConfig));
          });
        });
      }

      originalConfig._retry = true;
      isRefreshing = true;

      try {
        const refreshToken = getCookie(TokenType.REFRESH_TOKEN);

        if (!refreshToken) {
          throw new Error("No refresh token available");
        }

        // Refresh the token using the API
        const res = await RefreshTokenApi(refreshToken);
        const newAccessToken = res.data.access_token;

        if (!newAccessToken) {
          throw new Error(
            "Refresh response did not include a new access token",
          );
        }

        // Update the access token in cookies
        setCookie(TokenType.ACCESS_TOKEN, newAccessToken);
        setCookie(TokenType.REFRESH_TOKEN, res.data.refresh_token);

        const accessToken = newAccessToken;

        // Update the authorization header for the original request
        originalConfig.headers.Authorization = `Bearer ${accessToken}`;

        // Process all queued requests with the new token
        failedRequestsQueue.forEach((callback) => callback(accessToken));
        failedRequestsQueue = [];

        return axiosInstance(originalConfig);
      } catch (_error: unknown) {
        // Clear queue on refresh failure
        failedRequestsQueue = [];

        // Clear tokens and redirect to login
        deleteCookie(TokenType.ACCESS_TOKEN);
        deleteCookie(TokenType.REFRESH_TOKEN);
        window.location.href = "/login";

        return Promise.reject(_error);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(err);
  },
);
export default axiosInstance;
