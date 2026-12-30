export function successResponse(response, status, data, message) {
  return response.status(status).json({ success: true, message, data });
}

export function errorResponse(response, status, error) {
  return response.status(status).json({ success: false, error });
}

export function asyncHandler(handler) {
  return (request, response, next) => Promise.resolve(handler(request, response, next)).catch(next);
}

