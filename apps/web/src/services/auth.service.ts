import axiosInstance from "@/helpers/api-client";
import type { ApiResponse } from "@/interfaces/api-response";
import type {
  AuthTokenResponse,
  LoginRequest,
  UserInfo,
} from "@/interfaces/auth";

export const LoginApi = (
  credentials: LoginRequest,
): Promise<ApiResponse<AuthTokenResponse>> =>
  axiosInstance.post<AuthTokenResponse>("/auth/login", credentials);

export const LoginUserInfoApi = (): Promise<ApiResponse<UserInfo>> =>
  axiosInstance.get<UserInfo>("/users/me");

export const RefreshTokenApi = (
  refreshToken: string,
): Promise<ApiResponse<AuthTokenResponse>> =>
  axiosInstance.post<AuthTokenResponse>("/auth/refresh", {
    refresh_token: refreshToken,
  });

export const LogoutApi = (refreshToken: string): Promise<ApiResponse<void>> =>
  axiosInstance.post<void>("/auth/logout", {
    refresh_token: refreshToken,
  });
