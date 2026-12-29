// All lengths are centimetres. This compares geometry, not operational safety.
export function compareAisle(input) {
  const { plannedCm, observedCm, bodyCm, marginCm, uncertaintyCm } = input ?? {};
  const nonnegative = n => Number.isFinite(n) && n >= 0;
  const requiredCm = nonnegative(bodyCm) && bodyCm > 0 && nonnegative(marginCm)
    ? bodyCm + 2 * marginCm
    : null;
  const unknown = {
    state: "unknown",
    requiredCm: Number.isFinite(requiredCm) ? requiredCm : null,
    lowerCm: null, upperCm: null, shortfallCm: null, differenceCm: null,
  };
  if (unknown.requiredCm === null || !nonnegative(plannedCm) ||
      !nonnegative(observedCm) || !nonnegative(uncertaintyCm)) return unknown;

  const lowerCm = observedCm - uncertaintyCm;
  const upperCm = observedCm + uncertaintyCm;
  const shortfallCm = Math.max(0, requiredCm - lowerCm);
  if (!Number.isFinite(upperCm) || !Number.isFinite(shortfallCm)) return unknown;
  const state = lowerCm >= requiredCm ? "fits"
    : upperCm < requiredCm ? "blocked" : "uncertain";
  return { state, requiredCm, lowerCm, upperCm, shortfallCm,
    differenceCm: plannedCm - observedCm };
}
