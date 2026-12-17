export const featureFlags = Object.freeze({
  FEATURE_WALLET: false,
  FEATURE_PAYMENTS: false,
  FEATURE_POINTS: false,
});

export function featureEnabled(name) {
  return featureFlags[name] === true;
}

export function requireFeature(name) {
  return (_req, res, next) => {
    if (!featureEnabled(name))
      return res.status(404).json({ error: "This feature is disabled" });
    next();
  };
}
