/** Rough delivery window from the PIN code's first digit (its postal region). We ship from Hyderabad. */
export function deliveryEstimate(pincode: string): { minDays: number; maxDays: number } | null {
  if (!/^[1-9]\d{5}$/.test(pincode)) return null;
  const region = Number(pincode[0]);
  if (region === 5) return { minDays: 2, maxDays: 3 };
  if (region === 6 || region === 4) return { minDays: 3, maxDays: 5 };
  if (region === 7) return { minDays: 5, maxDays: 8 }; // East and Northeast
  return { minDays: 4, maxDays: 6 };
}

