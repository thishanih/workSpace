import Cookies from "js-cookie";
import { TokenType } from "@/reusable/enum";

const cookieOptions = {
  path: "/",
  sameSite: "lax" as const,
  secure: import.meta.env.PROD,
};

export function setCookie(name: TokenType, value: string): void {
  Cookies.set(name, value, cookieOptions);
}

export function getCookie(name: TokenType): string | undefined {
  return Cookies.get(name);
}

export function deleteCookie(name: TokenType): void {
  Cookies.remove(name, { path: cookieOptions.path });
}
