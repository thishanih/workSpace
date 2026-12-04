import { format } from "date-fns";
import { ChevronDown, LogOut } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import type { BoopFace } from "boopface";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAppStore } from "@/stores";

function getGreeting(hour: number) {
  if (hour < 12) {
    return "Good morning";
  }
  if (hour < 17) {
    return "Good afternoon";
  }
  return "Good evening";
}

export default function HeaderBar() {
  const navigate = useNavigate();
  const userInfo = useAppStore((state) => state.userInfo);
  const signOut = useAppStore((state) => state.signOut);
  const name = userInfo?.name.trim() || "there";
  const avatarRef = useRef<BoopFace>(null);
  const [boopFaceReady, setBoopFaceReady] = useState(false);
  const date = new Date();

  useEffect(() => {
    let isMounted = true;
    import("boopface")
      .then(() => {
        if (isMounted) {
          setBoopFaceReady(true);
        }
      })
      .catch((error: unknown) => {
        console.error("Unable to load the BoopFace avatar.", error);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    if (!boopFaceReady) {
      return;
    }

    const frame = requestAnimationFrame(() => {
      avatarRef.current?.setView("3d").setHeadRoundness(85);
    });

    return () => cancelAnimationFrame(frame);
  }, [boopFaceReady]);

  const handleSignOut = () => {
    signOut();
    navigate("/login", { replace: true });
  };

  return (
    <header className="bg-card">
      <div className="mx-auto flex min-h-16 w-full max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold sm:text-base">
            {getGreeting(date.getHours())}, {name}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
            {format(date, "EEEE, MMMM d, yyyy")}
          </p>
        </div>

        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={`Open account menu for ${name}`}
            className="inline-flex min-w-0 shrink-0 items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Avatar className="size-12">
              <AvatarFallback
                aria-hidden="true"
                className="text-sm font-semibold text-muted-foreground"
              >
                {boopFaceReady ? (
                  <boop-face
                    ref={avatarRef}
                    antenna-drag="false"
                    auto-sleep="0"
                    press-squeeze="false"
                    size="48"
                    skin="405"
                  />
                ) : (
                  name.charAt(0).toUpperCase()
                )}
              </AvatarFallback>
            </Avatar>
            <span className="hidden max-w-36 truncate sm:block">{name}</span>
            <ChevronDown
              aria-hidden="true"
              className="size-4 text-muted-foreground"
            />
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <div className="px-2 py-1.5">
              <p className="truncate text-sm font-medium">{name}</p>
              {userInfo?.email && (
                <p className="max-w-56 truncate text-xs text-muted-foreground">
                  {userInfo.email}
                </p>
              )}
            </div>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleSignOut}>
              <LogOut aria-hidden="true" className="size-4" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
