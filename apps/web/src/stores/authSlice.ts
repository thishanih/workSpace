import { deleteCookie, getCookie } from "@/helpers/cookies";
import { LoginUserInfoApi, LogoutApi } from "@/services/auth.service";
import type { UserInfo } from "@/interfaces/auth";
import { TokenType } from "@/reusable/enum";
import toast from "react-hot-toast";
import type { StateCreator } from "zustand";

export interface AuthSlice {
  userInfo: UserInfo | null;
  isLoading: boolean;
  error: string | null;
  setUserInfo: (userInfo?: UserInfo) => Promise<void>;
  retryUserInfo: () => Promise<void>;
  clearUserInfo: () => void;
  signOut: () => Promise<void>;
}

export const createAuthSlice: StateCreator<AuthSlice> = (set, get) => ({
  userInfo: null,
  isLoading: false,
  error: null,
  setUserInfo: async (userInfo) => {
    if (userInfo) {
      set({ userInfo, isLoading: false, error: null });
      return;
    }

    set({ isLoading: true, error: null });
    try {
      const { data } = await LoginUserInfoApi();
      set({ userInfo: data, isLoading: false, error: null });
    } catch {
      const message = "Unable to load user information.";
      set({ isLoading: false, error: message });
      toast.error(message);
    }
  },
  retryUserInfo: async () => {
    await get().setUserInfo();
  },
  clearUserInfo: () => {
    deleteCookie(TokenType.ACCESS_TOKEN);
    deleteCookie(TokenType.REFRESH_TOKEN);
    set({ userInfo: null, isLoading: false, error: null });
  },
  signOut: async () => {
    const refreshToken = getCookie(TokenType.REFRESH_TOKEN);
    try {
      if (refreshToken) {
        await LogoutApi(refreshToken);
      }
    } finally {
      get().clearUserInfo();
    }
  },
});
