export function notFoundHandler(request, response) {
  response.status(404).json({ error: `Route not found: ${request.method} ${request.path}` });
}

export function errorHandler(error, _request, response, _next) {
  let status = error.status ?? error.statusCode ?? 500;
  let message = status < 500 ? error.message : 'Internal server error';
  if (error?.name === 'ValidationError') {
    status = 400;
    message = { message: 'Validation failed.', fields: Object.fromEntries(Object.entries(error.errors).map(([field, detail]) => [field, detail.message])) };
  } else if (error?.name === 'CastError') {
    status = 400;
    message = `Invalid ${error.path} value.`;
  } else if (error?.code === 11000) {
    status = 409;
    message = 'A record with these values already exists.';
  } else if (error?.name === 'MongoServerSelectionError' || error?.name === 'MongooseServerSelectionError') {
    status = 503;
    message = 'Database unavailable.';
  }
  // Avoid logging request data or database errors, which can contain credentials.
  if (status >= 500) console.error(`Request failed (${error.name ?? 'Error'}).`);
  response.status(status).json({ success: false, error: message });
}
