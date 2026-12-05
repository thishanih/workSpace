export interface AvatarColors {
  backgroundColor: string;
  faceColor: string;
}

export function getAvatarColors(name: string): AvatarColors {
  const normalizedName = name.trim().toLowerCase();
  let hue = 0;
  for (let index = 0; index < normalizedName.length; index += 1) {
    hue = (hue * 31 + normalizedName.charCodeAt(index)) % 360;
  }

  return {
    backgroundColor: `hsl(${hue} 65% 88%)`,
    faceColor: `hsl(${hue} 65% 58%)`,
  };
}
