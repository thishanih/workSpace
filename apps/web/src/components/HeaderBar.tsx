import { format } from "date-fns";
import { ChevronDown, LogOut } from "lucide-react";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import BoopFaceAvatar from "@/components/BoopFaceAvatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getAvatarColors } from "@/helpers/avatar-colors";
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
  const avatarColors = getAvatarColors(name);
  const date = new Date();

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch {
      toast.error(
        "Could not revoke your session. You were signed out locally.",
      );
    } finally {
      navigate("/login", { replace: true });
    }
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
            <BoopFaceAvatar
              className="size-12"
              color={avatarColors.faceColor}
              name={name}
              size={48}
              style={{ backgroundColor: avatarColors.backgroundColor }}
              view="3d"
            />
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
