import axiosInstance from "@/helpers/api-client";
import type { ApiResponse } from "@/interfaces/api-response";

export interface WorkspaceUser {
  id: string;
  name: string;
}

export const GetWorkspaceUsersApi = (): Promise<ApiResponse<WorkspaceUser[]>> =>
  axiosInstance.get<WorkspaceUser[]>("/users");
