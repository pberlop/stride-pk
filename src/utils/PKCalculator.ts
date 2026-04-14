export interface PKParameters {
  CL: number; // Clearance (L/day)
  Vc: number; // Central volume (L)
  Vp: number; // Peripheral volume (L)
  Q: number;  // Intercompartmental clearance (L/day)
}

export interface Dose {
  time: number; // Time in days
  amount: number; // Amount in mg
}

export const DURVALUMAB_PARAMS: PKParameters = {
  CL: 0.285,
  Vc: 3.45,
  Vp: 2.2,
  Q: 0.5,
};

export const TREMELIMUMAB_PARAMS: PKParameters = {
  CL: 0.264,
  Vc: 3.6,
  Vp: 2.5,
  Q: 0.6,
};

/**
 * Calculates the concentration in the central compartment at time t for a set of doses.
 * Uses the superposition principle for multiple doses.
 */
export function calculateConcentration(t: number, doses: Dose[], params: PKParameters): number {
  if (t < 0) return 0;
  
  const { CL, Vc, Vp, Q } = params;
  
  const k10 = CL / Vc;
  const k12 = Q / Vc;
  const k21 = Q / Vp;
  
  const a_plus_b = k10 + k12 + k21;
  const a_times_b = k10 * k21;
  
  // Quadratic formula to find roots alpha and beta
  // x^2 - (a+b)x + ab = 0
  const discriminant = Math.sqrt(a_plus_b * a_plus_b - 4 * a_times_b);
  const alpha = (a_plus_b + discriminant) / 2;
  const beta = (a_plus_b - discriminant) / 2;
  
  let totalConcentration = 0;
  
  for (const dose of doses) {
    const timeSinceDose = t - dose.time;
    if (timeSinceDose >= 0) {
      const A = (dose.amount / Vc) * (k21 - alpha) / (beta - alpha);
      const B = (dose.amount / Vc) * (k21 - beta) / (alpha - beta);
      totalConcentration += A * Math.exp(-alpha * timeSinceDose) + B * Math.exp(-beta * timeSinceDose);
    }
  }
  
  return Math.max(0, totalConcentration);
}
