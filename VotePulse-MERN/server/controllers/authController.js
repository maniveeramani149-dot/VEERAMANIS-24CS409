
import User from '../models/user.model.js';
import mongoose from 'mongoose';
import {
  DUMMY_PASSWORD_HASH,
  hashPassword,
  verifyPassword,
} from '../utils/password.js';

import {
  AUTH_COOKIE_NAME,
  createAuthCookieOptions,
  createClearCookieOptions,
  signAuthToken,
  toPublicUser,
} from '../utils/auth.js';

import {
  asyncHandler,
  errorResponse,
  successResponse,
} from '../utils/responses.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateCredentials(body, { registration = false } = {}) {
  const errors = {};

  const name =
    typeof body.name === 'string' ? body.name.trim() : '';

  const email =
    typeof body.email === 'string'
      ? body.email.trim().toLowerCase()
      : '';

  const password =
    typeof body.password === 'string' ? body.password : '';

  // Validate name during registration.
  if (
    registration &&
    (
      name.length < 2 ||
      name.length > 100 ||
      /[\u0000-\u001f\u007f]/.test(name)
    )
  ) {
    errors.name = 'Name must be between 2 and 100 characters.';
  }

  // Validate email.
  if (
    !email ||
    email.length > 254 ||
    !EMAIL_PATTERN.test(email)
  ) {
    errors.email = 'Enter a valid email address.';
  }

  // Password validation:
  // No minimum character requirement.
  // Password must not be empty.
  // Maximum 72 UTF-8 bytes for bcrypt compatibility.
  const passwordBytes = Buffer.byteLength(password, 'utf8');

  if (registration && (!password || passwordBytes > 72)) {
    errors.password =
      'Password is required and must not exceed 72 UTF-8 bytes.';
  }

  if (!registration && (!password || passwordBytes > 72)) {
    errors.password = 'Enter a valid password.';
  }

  // Confirm password during registration.
  if (registration && body.confirmPassword !== password) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  // Users cannot select their own role.
  if (registration && body.role !== undefined) {
    errors.role = 'Role cannot be set during public registration.';
  }

  return { errors, name, email, password };
}

// REGISTER
export function register(config) {
  return asyncHandler(async (request, response) => {
    const { errors, name, email, password } =
      validateCredentials(request.body ?? {}, {
        registration: true,
      });

    if (Object.keys(errors).length) {
      return errorResponse(response, 400, {
        message: 'Validation failed.',
        fields: errors,
      });
    }

    if (mongoose.connection.readyState !== 1) {
      return errorResponse(response, 503, 'MongoDB is not connected.');
    }

    const existing = await User.exists({ email });

    if (existing) {
      return errorResponse(
        response,
        409,
        'An account with this email already exists.'
      );
    }

    const passwordHash = await hashPassword(password);

    let user;

    try {
      user = await User.create({
        name,
        email,
        passwordHash,
        role: 'voter',
      });
    } catch (error) {
      if (error?.code === 11000) {
        return errorResponse(
          response,
          409,
          'An account with this email already exists.'
        );
      }

      throw error;
    }

    const token = signAuthToken(user, config);

    response.cookie(
      AUTH_COOKIE_NAME,
      token,
      createAuthCookieOptions(config)
    );

    return successResponse(
      response,
      201,
      { user: toPublicUser(user) },
      'Registration successful.'
    );
  });
}

// LOGIN
export function login(config) {
  return asyncHandler(async (request, response) => {
    const { errors, email, password } =
      validateCredentials(request.body ?? {});

    if (Object.keys(errors).length) {
      return errorResponse(
        response,
        400,
        'Invalid email or password.'
      );
    }

    if (mongoose.connection.readyState !== 1) {
      return errorResponse(response, 503, 'MongoDB is not connected.');
    }

    const user = await User.findOne({ email })
      .select('+passwordHash');

    const passwordMatches = await verifyPassword(
      password,
      user?.passwordHash ?? DUMMY_PASSWORD_HASH
    );

    if (!user || !passwordMatches || !user.isActive) {
      return errorResponse(
        response,
        401,
        'Invalid email or password.'
      );
    }

    const token = signAuthToken(user, config);

    response.cookie(
      AUTH_COOKIE_NAME,
      token,
      createAuthCookieOptions(config)
    );

    return successResponse(
      response,
      200,
      { user: toPublicUser(user) },
      'Login successful.'
    );
  });
}

// CHECK AUTHENTICATED USER
export function me(request, response) {
  return successResponse(
    response,
    200,
    { user: request.user },
    'Authenticated user.'
  );
}

// LOGOUT
export function logout(config) {
  return (_request, response) => {
    response.clearCookie(
      AUTH_COOKIE_NAME,
      createClearCookieOptions(config)
    );

    return successResponse(
      response,
      200,
      null,
      'Logout successful.'
    );
  };
}
