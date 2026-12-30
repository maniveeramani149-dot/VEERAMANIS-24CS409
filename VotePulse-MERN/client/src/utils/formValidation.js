const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateName(name) {
  const value = typeof name === 'string' ? name.trim() : '';
  if (value.length < 2 || value.length > 100 || /[\u0000-\u001f\u007f]/.test(value)) {
    return 'Name must be between 2 and 100 characters.';
  }
  return '';
}

export function validateEmail(email) {
  const value = typeof email === 'string' ? email.trim() : '';
  return value.length <= 254 && EMAIL_PATTERN.test(value) ? '' : 'Enter a valid email address.';
}

export function validatePassword(password) {
  if (typeof password !== 'string' || password.length === 0) return 'Password is required.';
  if (new TextEncoder().encode(password).length > 72) return 'Password must be no more than 72 UTF-8 bytes.';
  return '';
}

export function validateRegistration(values) {
  const errors = {};
  const nameError = validateName(values.name);
  const emailError = validateEmail(values.email);
  const passwordError = validatePassword(values.password);
  if (nameError) errors.name = nameError;
  if (emailError) errors.email = emailError;
  if (passwordError) errors.password = passwordError;
  if (values.confirmPassword !== values.password) errors.confirmPassword = 'Passwords do not match.';
  return errors;
}

export function validateCredentials({ email, password }) {
  const errors = {};
  const emailError = validateEmail(email);
  const passwordError = validatePassword(password);
  if (emailError) errors.email = emailError;
  if (passwordError) errors.password = passwordError;
  return errors;
}

export function validatePoll(values) {
  const errors = {};
  const title = typeof values.title === 'string' ? values.title.trim() : '';
  const description = typeof values.description === 'string' ? values.description : '';
  const category = typeof values.category === 'string' ? values.category.trim() : '';
  const start = values.startsAt ? new Date(values.startsAt) : null;
  const end = values.endsAt ? new Date(values.endsAt) : null;
  if (title.length < 3 || title.length > 200) errors.title = 'Title must be between 3 and 200 characters.';
  if (description.length > 5000) errors.description = 'Description must be 5000 characters or fewer.';
  if (category.length < 2 || category.length > 100) errors.category = 'Category must be between 2 and 100 characters.';
  if (!start || Number.isNaN(start.getTime())) errors.startsAt = 'Enter a valid start date and time.';
  if (!end || Number.isNaN(end.getTime())) errors.endsAt = 'Enter a valid end date and time.';
  else if (start && !Number.isNaN(start.getTime()) && end <= start) errors.endsAt = 'End date must be later than start date.';
  return errors;
}

export function validateCandidate(values, existing = [], editingId = '') {
  const errors = {};
  const name = typeof values.name === 'string' ? values.name.trim() : '';
  const description = typeof values.description === 'string' ? values.description : '';
  if (name.length < 2 || name.length > 150) errors.name = 'Candidate name must be between 2 and 150 characters.';
  if (description.length > 2000) errors.description = 'Description must be 2000 characters or fewer.';
  if (existing.some((candidate) => candidate._id !== editingId && candidate.name.trim().toLocaleLowerCase() === name.toLocaleLowerCase())) {
    errors.name = 'A candidate with this name is already in the selected poll.';
  }
  return errors;
}

export function getApiErrorMessage(error, fallback = 'The request could not be completed. Please try again.') {
  const status = error?.response?.status;
  if (!status) return error?.code === 'ECONNABORTED'
    ? 'VotePulse took too long to respond. Please try again.'
    : 'Could not connect to VotePulse. Check your connection and try again.';
  if (status === 400) return error.backendMessage || 'Please check the highlighted fields and try again.';
  if (status === 401) return 'Email or password is incorrect, or your session has expired.';
  if (status === 403) return 'Your account does not have permission to do that.';
  if (status === 404) return 'The requested VotePulse record could not be found.';
  if (status === 409) return error.backendMessage || 'This information conflicts with an existing record.';
  if (status === 503) return 'VotePulse is temporarily unavailable. Please try again later.';
  if (status >= 500) return 'VotePulse could not complete the request right now. Please try again later.';
  return error.backendMessage || fallback;
}

export function getApiFieldErrors(error) {
  return error?.fieldErrors && typeof error.fieldErrors === 'object' ? error.fieldErrors : {};
}
