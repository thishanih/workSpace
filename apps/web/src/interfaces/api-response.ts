import type { AxiosResponse } from "axios";

export type ApiResponse<T> = AxiosResponse<T>;

export interface ApiErrorResponse {
  detail?: string | { msg?: string }[];
}
