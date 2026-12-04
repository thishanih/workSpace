import { useEffect } from "react";
import { Outlet, useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import { Button } from "@/components/ui/button";
import { getCookie } from "@/helpers/cookies";
import { TokenType } from "@/reusable/enum";
import { useAppStore } from "@/stores";

const isTokenExpired = (token: string) => {
  try {
    const { exp } = jwtDecode<{ exp?: number }>(token);
    return typeof exp !== "number" || exp <= Date.now() / 1000;
  } catch {
    return true;
  }
};

const ProtectRoute = () => {
  const navigator = useNavigate();
  const userInfoState = useAppStore((state) => state.userInfo);
  const setUserInfo = useAppStore((state) => state.setUserInfo);
  const retryUserInfo = useAppStore((state) => state.retryUserInfo);
  const clearUserInfo = useAppStore((state) => state.clearUserInfo);
  const isLoading = useAppStore((state) => state.isLoading);
  const error = useAppStore((state) => state.error);

  useEffect(() => {
    const refreshToken = getCookie(TokenType.REFRESH_TOKEN);
    if (!refreshToken || isTokenExpired(refreshToken)) {
      clearUserInfo();
      navigator("/login");
      return;
    }

    if (!userInfoState && !isLoading && !error) {
      setUserInfo();
    }
  }, [clearUserInfo, error, isLoading, navigator, setUserInfo, userInfoState]);
  // Render nested routes
  if (error) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center gap-4">
        <p className="text-secondary-text text-base font-medium">{error}</p>
        <Button
          className="text-sm text-primary underline"
          onClick={retryUserInfo}
          size="sm"
          variant="ghost"
        >
          Retry
        </Button>
      </div>
    );
  }

  return userInfoState?.id ? (
    <Outlet />
  ) : (
    <div className="flex h-screen w-screen flex-col items-center justify-center">
      <div className="bg-congress-blue-100 flex h-32 w-32 flex-col items-center justify-center rounded-full backdrop-blur-lg"></div>

      <p className="text-secondary-text mt-4 text-base font-medium">
        Loading data for your organization.
      </p>
    </div>
  );
};

export default ProtectRoute;
