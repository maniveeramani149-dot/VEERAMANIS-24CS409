import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import User from '../models/user.model.js';
import Poll from '../models/poll.model.js';
import Candidate from '../models/candidate.model.js';
import { createApp } from '../app.js';
import { signAuthToken } from '../utils/auth.js';
import { assertTestDatabaseUri } from './integration-safety.js';

const testUri = process.env.MONGODB_TEST_URI;
const config = {
  port: 0,
  corsOrigin: 'http://localhost:5173',
  jwtSecret: 'poll-api-integration-secret-long-enough',
  jwtExpiresIn: '1h',
  jwtCookieMaxAgeMs: 60 * 60 * 1000,
  cookieSameSite: 'lax',
  cookieSecure: false,
};

const pollPayload = (title = 'Integration poll') => ({
  title,
  description: 'Created by the isolated REST API integration test.',
  category: 'Testing',
  startsAt: '2030-01-01T10:00:00.000Z',
  endsAt: '2030-01-02T10:00:00.000Z',
});

test('poll and candidate REST APIs persist records and enforce access', { skip: testUri ? false : 'Set server/.env.test to the dedicated votepulse_test database.' }, async (context) => {
  assertTestDatabaseUri(testUri);
  const app = createApp(config);
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  const createdUserIds = [];
  const createdPollIds = [];
  const createdCandidateIds = [];
  context.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    assertTestDatabaseUri(testUri);
    if (createdCandidateIds.length) await Candidate.deleteMany({ _id: { $in: createdCandidateIds } });
    if (createdPollIds.length) await Poll.deleteMany({ _id: { $in: createdPollIds } });
    if (createdUserIds.length) await User.deleteMany({ _id: { $in: createdUserIds } });
    await mongoose.disconnect();
  });

  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const disconnectedHealth = await fetch(`${baseUrl}/api/health/database`);
  assert.equal(disconnectedHealth.status, 503);
  const disconnectedPollRequest = await fetch(`${baseUrl}/api/polls`);
  assert.equal(disconnectedPollRequest.status, 503);

  await mongoose.connect(testUri, { serverSelectionTimeoutMS: 5000 });
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const admin = await User.create({ name: 'API Test Admin', email: `admin-${suffix}@example.test`, passwordHash: 'test-hash-not-used-by-bearer-auth-123456', role: 'admin' });
  const voter = await User.create({ name: 'API Test Voter', email: `voter-${suffix}@example.test`, passwordHash: 'test-hash-not-used-by-bearer-auth-123456', role: 'voter' });
  createdUserIds.push(admin._id, voter._id);
  const adminToken = signAuthToken(admin, config);
  const voterToken = signAuthToken(voter, config);
  const send = async (path, { method = 'GET', body, token } = {}) => {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    return { response, body: await response.json() };
  };

  await context.test('poll create, list, get, full update, partial update, and delete use MongoDB', async () => {
    const denied = await send('/api/polls', { method: 'POST', body: pollPayload(), token: voterToken });
    assert.equal(denied.response.status, 403);
    const unauthenticated = await send('/api/polls');
    assert.equal(unauthenticated.response.status, 401);

    const invalid = await send('/api/polls', { method: 'POST', body: { ...pollPayload(), endsAt: 'not-a-date' }, token: adminToken });
    assert.equal(invalid.response.status, 400);

    const created = await send('/api/polls', { method: 'POST', body: pollPayload(), token: adminToken });
    assert.equal(created.response.status, 201);
    const poll = created.body.data.poll;
    createdPollIds.push(poll._id);
    assert.equal((await Poll.findById(poll._id)).title, poll.title);

    const list = await send('/api/polls', { token: voterToken });
    assert.equal(list.response.status, 200);
    assert.ok(list.body.data.polls.some((entry) => entry._id === poll._id));
    const detail = await send(`/api/polls/${poll._id}`, { token: voterToken });
    assert.equal(detail.response.status, 200);
    assert.equal(detail.body.data.poll._id, poll._id);
    assert.equal((await send('/api/polls/not-an-object-id', { token: voterToken })).response.status, 400);

    const updated = await send(`/api/polls/${poll._id}`, { method: 'PUT', body: { ...pollPayload('Updated integration poll'), description: 'Updated by PUT.' }, token: adminToken });
    assert.equal(updated.response.status, 200);
    assert.equal(updated.body.data.poll.title, 'Updated integration poll');
    const patched = await send(`/api/polls/${poll._id}`, { method: 'PATCH', body: { description: 'Updated by PATCH.' }, token: adminToken });
    assert.equal(patched.response.status, 200);
    assert.equal(patched.body.data.poll.description, 'Updated by PATCH.');

    const deleted = await send(`/api/polls/${poll._id}`, { method: 'DELETE', token: adminToken });
    assert.equal(deleted.response.status, 200);
    assert.equal(await Poll.exists({ _id: poll._id }), null);
    createdPollIds.splice(createdPollIds.indexOf(poll._id), 1);
  });

  await context.test('nested candidate create, list, get by ID, update, and delete are poll scoped', async () => {
    const createdPoll = await send('/api/polls', { method: 'POST', body: pollPayload('Candidate API poll'), token: adminToken });
    assert.equal(createdPoll.response.status, 201);
    const poll = createdPoll.body.data.poll;
    createdPollIds.push(poll._id);

    const denied = await send(`/api/polls/${poll._id}/candidates`, { method: 'POST', body: { name: 'Denied candidate' }, token: voterToken });
    assert.equal(denied.response.status, 403);
    const invalid = await send(`/api/polls/${poll._id}/candidates`, { method: 'POST', body: { name: 'x' }, token: adminToken });
    assert.equal(invalid.response.status, 400);
    assert.equal((await send('/api/polls/not-an-object-id/candidates', { token: voterToken })).response.status, 400);

    const created = await send(`/api/polls/${poll._id}/candidates`, { method: 'POST', body: { name: 'Candidate One', description: 'Initial profile', displayOrder: 1 }, token: adminToken });
    assert.equal(created.response.status, 201);
    const candidate = created.body.data.candidate;
    createdCandidateIds.push(candidate._id);
    assert.equal((await Candidate.findById(candidate._id)).pollId.toString(), poll._id);

    const list = await send(`/api/polls/${poll._id}/candidates`, { token: voterToken });
    assert.equal(list.response.status, 200);
    assert.ok(list.body.data.candidates.some((entry) => entry._id === candidate._id));
    const detail = await send(`/api/polls/${poll._id}/candidates/${candidate._id}`, { token: voterToken });
    assert.equal(detail.response.status, 200);
    assert.equal(detail.body.data.candidate._id, candidate._id);
    assert.equal((await send(`/api/polls/${poll._id}/candidates/not-an-object-id`, { token: voterToken })).response.status, 400);

    const updated = await send(`/api/polls/${poll._id}/candidates/${candidate._id}`, { method: 'PUT', body: { name: 'Candidate Updated', description: 'Updated profile', displayOrder: 2 }, token: adminToken });
    assert.equal(updated.response.status, 200);
    assert.equal(updated.body.data.candidate.name, 'Candidate Updated');
    const patched = await send(`/api/polls/${poll._id}/candidates/${candidate._id}`, { method: 'PATCH', body: { description: 'PATCH profile' }, token: adminToken });
    assert.equal(patched.response.status, 200);
    assert.equal(patched.body.data.candidate.description, 'PATCH profile');

    const deleted = await send(`/api/polls/${poll._id}/candidates/${candidate._id}`, { method: 'DELETE', token: adminToken });
    assert.equal(deleted.response.status, 200);
    assert.equal(await Candidate.exists({ _id: candidate._id }), null);
    createdCandidateIds.splice(createdCandidateIds.indexOf(candidate._id), 1);
  });
});
