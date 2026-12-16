/** Edad cumplida en la fecha local. El servidor vuelve a validar la misma regla. */
export function ageInYears(birthDate: string, today = new Date()): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthDate.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const born = new Date(year, month - 1, day);
  if (born.getFullYear() !== year || born.getMonth() !== month - 1 || born.getDate() !== day) return null;
  let age = today.getFullYear() - year;
  const todayKey = (today.getMonth() + 1) * 100 + today.getDate();
  const birthKey = month * 100 + day;
  if (todayKey < birthKey) age -= 1;
  return age;
}

export function registrationAgeError(birthDate: string, today = new Date()): string {
  if (!birthDate.trim()) return "La fecha de nacimiento es obligatoria.";
  const age = ageInYears(birthDate, today);
  if (age == null || age > 110) return "La fecha de nacimiento no es válida.";
  if (age < 0) return "La fecha de nacimiento no puede ser futura.";
  if (age < 18) return "El titular debe tener al menos 18 años.";
  return "";
}
