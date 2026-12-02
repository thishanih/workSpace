import { create } from "zustand";
import { createAuthSlice, type AuthSlice } from "./authSlice";

export type AppStore = AuthSlice;

export const useAppStore = create<AppStore>()((...args) => ({
  ...createAuthSlice(...args),
}));
