import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import User from '../models/user.model.js';
import Poll from '../models/poll.model.js';
import Candidate from '../models/candidate.model.js';
import { createApp } from '../app.js';
import { hashPassword } from '../utils/password.js';
import { assertTestDatabaseUri } from './integration-safety.js';

const testUri = process.env.MONGODB_TEST_URI;
const secret = 'fullstack-integration-secret-long-enough';
const config = {
  port: 0,
  corsOrigin: 'http://127.0.0.1:5173',
  jwtSecret: secret,
  jwtExpiresIn: '15m',
  jwtCookieMaxAgeMs: 15 * 60 * 1000,
  cookieSameSite: 'lax',
  cookieSecure: false,
};

test('full-stack auth, poll, candidate, persistence, and logout workflow', { skip: testUri ? false : 'Set server/.env.test to the dedicated votepulse_test database.' }, async (context) => {
  assertTestDatabaseUri(testUri);
  await mongoose.connect(testUri, { serverSelectionTimeoutMS: 5000 });
  const createdUsers = [];
  const createdPolls = [];
  const createdCandidates = [];
  const app = createApp(config);
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  context.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    assertTestDatabaseUri(testUri);
    if (createdCandidates.length) await Candidate.deleteMany({ _id: { $in: createdCandidates } });
    if (createdPolls.length) await Poll.deleteMany({ _id: { $in: createdPolls } });
    if (createdUsers.length) await User.deleteMany({ _id: { $in: createdUsers } });
    await mongoose.disconnect();
  });

  const base = `http://127.0.0.1:${server.address().port}`;
  const origin = 'http://127.0.0.1:5173';
  const cookieFrom = (response) => response.headers.get('set-cookie')?.split(';', 1)[0];
  const send = async (path, { method = 'GET', body, cookie } = {}) => {
    const response = await fetch(`${base}${path}`, {
      method,
      headers: {
        origin,
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        ...(cookie ? { cookie } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    return { response, body: await response.json() };
  };
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const email = `fullstack-voter-${suffix}@example.test`;
  const password = 'fullstack-voter-password-123';

  const registered = await send('/api/auth/register', {
    method: 'POST',
    body: { name: 'Full Stack Voter', email, password, confirmPassword: password },
  });
  assert.equal(registered.response.status, 201);
  assert.equal(registered.body.data.user.role, 'voter');
  assert.equal(registered.response.headers.get('access-control-allow-origin'), origin);
  assert.equal(registered.response.headers.get('access-control-allow-credentials'), 'true');
  const voterCookie = cookieFrom(registered.response);
  const voter = await User.findOne({ email });
  assert.ok(voter);
  createdUsers.push(voter._id);

  const voterLogin = await send('/api/auth/login', { method: 'POST', body: { email, password } });
  assert.equal(voterLogin.response.status, 200);
  const voterSession = cookieFrom(voterLogin.response);
  const currentUser = await send('/api/auth/me', { cookie: voterSession });
  assert.equal(currentUser.response.status, 200);
  assert.equal(currentUser.body.data.user.id, voter.id);
  const accessiblePolls = await send('/api/polls', { cookie: voterSession });
  assert.equal(accessiblePolls.response.status, 200);

  const adminPassword = 'fullstack-admin-password-123';
  const admin = await User.create({
    name: 'Full Stack Admin',
    email: `fullstack-admin-${suffix}@example.test`,
    passwordHash: await hashPassword(adminPassword),
    role: 'admin',
  });
  createdUsers.push(admin._id);
  const adminLogin = await send('/api/auth/login', {
    method: 'POST',
    body: { email: admin.email, password: adminPassword },
  });
  assert.equal(adminLogin.response.status, 200);
  assert.equal(adminLogin.body.data.user.role, 'admin');
  const adminCookie = cookieFrom(adminLogin.response);

  const pollPayload = {
    title: 'Full Stack Workflow Poll',
    description: 'A temporary poll used only by the isolated integration suite.',
    category: 'Integration',
    startsAt: '2030-01-01T10:00:00.000Z',
    endsAt: '2030-01-02T10:00:00.000Z',
  };
  const pollCreated = await send('/api/polls', { method: 'POST', cookie: adminCookie, body: pollPayload });
  assert.equal(pollCreated.response.status, 201);
  const poll = pollCreated.body.data.poll;
  createdPolls.push(poll._id);
  assert.equal((await Poll.findById(poll._id)).title, poll.title);

  const pollList = await send('/api/polls', { cookie: voterSession });
  assert.ok(pollList.body.data.polls.some((entry) => entry._id === poll._id));
  const pollDetail = await send(`/api/polls/${poll._id}`, { cookie: voterSession });
  assert.equal(pollDetail.body.data.poll._id, poll._id);

  const editedPoll = await send(`/api/polls/${poll._id}`, {
    method: 'PUT', cookie: adminCookie,
    body: { ...pollPayload, title: 'Edited Full Stack Poll', description: 'Poll edit persisted before candidates were attached.' },
  });
  assert.equal(editedPoll.response.status, 200);
  assert.equal((await Poll.findById(poll._id)).title, 'Edited Full Stack Poll');

  const candidateCreated = await send(`/api/polls/${poll._id}/candidates`, {
    method: 'POST', cookie: adminCookie,
    body: { name: 'Workflow Candidate', description: 'Initial candidate details', displayOrder: 0 },
  });
  assert.equal(candidateCreated.response.status, 201);
  const candidate = candidateCreated.body.data.candidate;
  createdCandidates.push(candidate._id);
  assert.equal((await Candidate.findById(candidate._id)).pollId.toString(), poll._id);

  const candidateList = await send(`/api/polls/${poll._id}/candidates`, { cookie: voterSession });
  assert.ok(candidateList.body.data.candidates.some((entry) => entry._id === candidate._id));
  const candidateDetail = await send(`/api/polls/${poll._id}/candidates/${candidate._id}`, { cookie: voterSession });
  assert.equal(candidateDetail.body.data.candidate._id, candidate._id);

  const candidateUpdate = await send(`/api/polls/${poll._id}/candidates/${candidate._id}`, {
    method: 'PATCH', cookie: adminCookie,
    body: { name: 'Updated Workflow Candidate', description: 'Candidate update persisted.' },
  });
  assert.equal(candidateUpdate.response.status, 200);
  assert.equal((await Candidate.findById(candidate._id)).name, 'Updated Workflow Candidate');

  const candidateDelete = await send(`/api/polls/${poll._id}/candidates/${candidate._id}`, { method: 'DELETE', cookie: adminCookie });
  assert.equal(candidateDelete.response.status, 200);
  assert.equal(await Candidate.exists({ _id: candidate._id }), null);
  createdCandidates.splice(createdCandidates.indexOf(candidate._id), 1);

  const pollDelete = await send(`/api/polls/${poll._id}`, { method: 'DELETE', cookie: adminCookie });
  assert.equal(pollDelete.response.status, 200);
  assert.equal(await Poll.exists({ _id: poll._id }), null);
  createdPolls.splice(createdPolls.indexOf(poll._id), 1);

  const loggedOut = await send('/api/auth/logout', { method: 'POST', cookie: voterSession });
  assert.equal(loggedOut.response.status, 200);
  assert.match(loggedOut.response.headers.get('set-cookie') ?? '', /Expires=Thu, 01 Jan 1970/i);
  const deniedAfterLogout = await send('/api/polls');
  assert.equal(deniedAfterLogout.response.status, 401);
});
