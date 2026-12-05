export interface AvatarColors {
  backgroundColor: string;
  faceColor: string;
}

const AVATAR_HUES = [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330];

export function getAvatarColors(name: string): AvatarColors {
  const normalizedName = name.trim().toLowerCase();

  let hueIndex = 0;
  for (let index = 0; index < normalizedName.length; index += 1) {
    hueIndex =
      (hueIndex * 31 + normalizedName.charCodeAt(index)) % AVATAR_HUES.length;
  }
  const hue = AVATAR_HUES[hueIndex];

  return {
    backgroundColor: `hsl(${hue} 65% 88% / 72%)`,
    faceColor: `hsl(${hue} 65% 58%)`,
  };
}
