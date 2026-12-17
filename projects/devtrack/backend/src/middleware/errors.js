export function notFound(_req, res) {
  res.status(404).json({ error: "Route not found" });
}

export function errorHandler(err, _req, res, _next) {
  if (err?.name === "ValidationError") {
    return res.status(400).json({ error: "Validation failed", details: err.message });
  }
  if (err?.code === 11000) {
    return res.status(409).json({ error: "A record with that value already exists" });
  }
  const status = Number.isInteger(err?.status) ? err.status : 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? "Internal server error" : err.message });
}
