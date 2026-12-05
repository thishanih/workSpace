import { useQuery } from "@tanstack/react-query";
import { GetWorkspaceUsersApi } from "@/services/users.service";

export const WORKSPACE_USERS_QUERY_KEY = ["workspace-users"] as const;

export function useWorkspaceUsers(enabled: boolean) {
  return useQuery({
    queryKey: WORKSPACE_USERS_QUERY_KEY,
    queryFn: async () => (await GetWorkspaceUsersApi()).data,
    enabled,
  });
}
