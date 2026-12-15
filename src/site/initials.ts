/** Up to two uppercase initials from the author name, e.g. "Aziz Rahimov" → "AR". */
export function initialsOf(name: string): string {
  const words = name.split(/\s+/).filter(Boolean);
  const letters = words
    .map((w) => /\p{L}/u.exec(w)?.[0] ?? "")
    .filter(Boolean)
    .slice(0, 2);
  return (letters.join("") || "B").toLocaleUpperCase("uz");
}
