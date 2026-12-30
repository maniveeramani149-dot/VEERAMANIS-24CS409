import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getApiErrorMessage,
  getApiFieldErrors,
  validateCandidate,
  validateCredentials,
  validatePoll,
  validateRegistration,
} from '../src/utils/formValidation.js';

test('registration validation reports required name, email, password, and confirmation fields', () => {
  assert.deepEqual(validateRegistration({ name: '', email: '', password: '', confirmPassword: '' }), {
    name: 'Name must be between 2 and 100 characters.',
    email: 'Enter a valid email address.',
    password: 'Password is required.',
  });
  assert.equal(validateRegistration({ name: 'Voter Name', email: 'voter@example.test', password: 'pw', confirmPassword: 'other' }).confirmPassword, 'Passwords do not match.');
  assert.deepEqual(validateRegistration({ name: 'Voter Name', email: 'voter@example.test', password: 'pw', confirmPassword: 'pw' }), {});
});

test('email and password rules match the server format and bcrypt byte limit', () => {
  assert.equal(validateCredentials({ email: 'bad-email', password: '' }).email, 'Enter a valid email address.');
  assert.equal(validateCredentials({ email: 'valid@example.test', password: 'x'.repeat(72) }).password, undefined);
  assert.match(validateCredentials({ email: 'valid@example.test', password: 'é'.repeat(37) }).password, /72 UTF-8 bytes/);
});

test('poll validation rejects missing title and invalid or reversed dates', () => {
  const errors = validatePoll({ title: '', description: '', category: 'School', startsAt: 'not-a-date', endsAt: '2027-01-01T10:00' });
  assert.ok(errors.title);
  assert.ok(errors.startsAt);
  assert.equal(validatePoll({ title: 'Valid title', description: '', category: 'School', startsAt: '2027-01-02T10:00', endsAt: '2027-01-01T10:00' }).endsAt, 'End date must be later than start date.');
});

test('candidate validation requires a name and detects case-insensitive duplicate names in a poll', () => {
  const existing = [{ _id: 'candidate-1', name: 'Candidate One' }];
  assert.ok(validateCandidate({ name: '', description: '' }).name);
  assert.match(validateCandidate({ name: ' candidate one ', description: '' }, existing).name, /already in the selected poll/);
  assert.equal(validateCandidate({ name: 'Candidate One', description: '' }, existing, 'candidate-1').name, undefined);
});

test('API failures are translated into safe, user-facing messages', () => {
  assert.equal(getApiErrorMessage({ response: { status: 400 }, backendMessage: 'Validation failed.' }), 'Validation failed.');
  assert.match(getApiErrorMessage({ response: { status: 401 } }), /session has expired/);
  assert.match(getApiErrorMessage({ response: { status: 403 } }), /does not have permission/);
  assert.match(getApiErrorMessage({ response: { status: 404 } }), /could not be found/);
  assert.equal(getApiErrorMessage({ response: { status: 409 }, backendMessage: 'An account with this email already exists.' }), 'An account with this email already exists.');
  assert.match(getApiErrorMessage({ response: { status: 503 } }), /temporarily unavailable/);
  assert.match(getApiErrorMessage({ response: { status: 500 } }), /try again later/);
  assert.match(getApiErrorMessage({ code: 'ERR_NETWORK' }), /Could not connect/);
  assert.match(getApiErrorMessage({ code: 'ECONNABORTED' }), /too long to respond/);
  assert.deepEqual(getApiFieldErrors({ fieldErrors: { title: 'Title is required.' } }), { title: 'Title is required.' });
});
