export function notFoundHandler(request, response) {
  response.status(404).json({ error: `Route not found: ${request.method} ${request.path}` });
}

export function errorHandler(error, _request, response, _next) {
  // Avoid logging request data or database errors, which can contain credentials.
  if ((error.status ?? 500) >= 500) console.error(`Request failed (${error.name ?? 'Error'}).`);
  response.status(error.status ?? 500).json({
    error: error.status && error.status < 500 ? error.message : 'Internal server error',
  });
}
