import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { BoopFace } from "boopface";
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

let boopFaceLoadPromise: Promise<boolean> | undefined;

function loadBoopFace() {
  boopFaceLoadPromise ??= import("boopface")
    .then(() => true)
    .catch((error: unknown) => {
      console.error("Unable to load the BoopFace avatar.", error);
      return false;
    });

  return boopFaceLoadPromise;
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

  useEffect(() => {
    let isMounted = true;
    void loadBoopFace().then((loaded) => {
      if (isMounted) {
        setBoopFaceReady(loaded);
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
            color={color}
            skin={color ? undefined : "405"}
            motion={motion}
          />
        ) : (
          getInitials(name)
        )}
      </AvatarFallback>
    </Avatar>
  );
}
