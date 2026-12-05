import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { BoopFace, BoopFaceSkin } from "boopface";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "cn";

export type BoopFaceView = "2d" | "3d";
export type BoopFaceMotion = "auto" | "reduce" | "full";

export interface BoopFaceAvatarProps {
  name: string;
  view: BoopFaceView;
  size: number;
  className?: string;
  color?: string;
  motion?: BoopFaceMotion;
  style?: CSSProperties;
}

// Preferred avatar skins for specific users.
const PREFERRED_AVATAR_SKINS: Readonly<Record<string, BoopFaceSkin>> = {
  thishan: "601",
};

let boopFaceLoadPromise: Promise<readonly BoopFaceSkin[] | null> | undefined;

function loadBoopFace() {
  boopFaceLoadPromise ??= import("boopface")
    .then(({ SKIN_NAMES }) => SKIN_NAMES)
    .catch((error: unknown) => {
      console.error("Unable to load the BoopFace avatar.", error);
      return null;
    });

  return boopFaceLoadPromise;
}

function getSkinForName(name: string, skins: readonly BoopFaceSkin[]) {
  const normalizedName = name.trim().toLowerCase();
  const preferredSkin = PREFERRED_AVATAR_SKINS[normalizedName];
  if (preferredSkin && skins.includes(preferredSkin)) {
    return preferredSkin;
  }

  let hash = 2166136261;
  for (let index = 0; index < normalizedName.length; index += 1) {
    hash = Math.imul(hash ^ normalizedName.charCodeAt(index), 16777619);
  }

  return skins[(hash >>> 0) % skins.length];
}

function getInitials(name: string) {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "?"
  );
}

export default function BoopFaceAvatar({
  name,
  view,
  size,
  className,
  color,
  motion,
  style,
}: BoopFaceAvatarProps) {
  const faceRef = useRef<BoopFace>(null);
  const [boopFaceReady, setBoopFaceReady] = useState(false);
  const [availableSkins, setAvailableSkins] = useState<readonly BoopFaceSkin[]>(
    [],
  );

  useEffect(() => {
    let isMounted = true;
    void loadBoopFace().then((skins) => {
      if (isMounted && skins) {
        setAvailableSkins(skins);
        setBoopFaceReady(true);
      }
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
      const face = faceRef.current;
      if (!face) {
        return;
      }

      face.setView(view);
      if (view === "3d") {
        face.setHeadRoundness(85);
      }
    });

    return () => cancelAnimationFrame(frame);
  }, [boopFaceReady, view]);

  const skin = availableSkins.length
    ? getSkinForName(name, availableSkins)
    : undefined;

  return (
    <Avatar
      aria-label={name}
      className={cn(
        "border border-white/70 shadow-md backdrop-blur-md",
        className,
      )}
      role="img"
      style={style}
      title={name}
    >
      <AvatarFallback
        aria-hidden="true"
        className="text-xs font-semibold text-muted-foreground"
      >
        {boopFaceReady ? (
          <boop-face
            ref={faceRef}
            antenna-drag="false"
            auto-sleep={view === "3d" ? "0" : undefined}
            aria-hidden="true"
            press-squeeze="false"
            size={String(size)}
            color={skin ? undefined : color}
            skin={skin}
            motion={motion}
          />
        ) : (
          getInitials(name)
        )}
      </AvatarFallback>
    </Avatar>
  );
}
