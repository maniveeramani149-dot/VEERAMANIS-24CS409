import mongoose from 'mongoose';
import Poll from '../models/poll.model.js';
import Candidate from '../models/candidate.model.js';
import Participation from '../models/participation.model.js';
import Ballot from '../models/ballot.model.js';
import { asyncHandler, errorResponse, successResponse } from '../utils/responses.js';
import { publishPollEvent } from '../realtime/socketServer.js';

const fields = ['title', 'description', 'category', 'startsAt', 'endsAt'];

function validatePoll(body = {}) {
  const errors = {};
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const category = typeof body.category === 'string' ? body.category.trim() : '';
  const startsAt = typeof body.startsAt === 'string' || body.startsAt instanceof Date ? new Date(body.startsAt) : null;
  const endsAt = typeof body.endsAt === 'string' || body.endsAt instanceof Date ? new Date(body.endsAt) : null;
  if (title.length < 3 || title.length > 200) errors.title = 'Title must be between 3 and 200 characters.';
  if (description.length > 5000) errors.description = 'Description must be 5000 characters or fewer.';
  if (category.length < 2 || category.length > 100) errors.category = 'Category must be between 2 and 100 characters.';
  if (!startsAt || Number.isNaN(startsAt.getTime())) errors.startsAt = 'Enter a valid start date and time.';
  if (!endsAt || Number.isNaN(endsAt.getTime())) errors.endsAt = 'Enter a valid end date and time.';
  if (startsAt && endsAt && !Number.isNaN(startsAt.getTime()) && !Number.isNaN(endsAt.getTime()) && endsAt <= startsAt) errors.endsAt = 'End date must be later than start date.';
  return { errors, values: { title, description, category, startsAt, endsAt } };
}

function lifecycleStatus(poll, now = new Date()) {
  if (now < poll.startsAt) return 'upcoming';
  if (now <= poll.endsAt) return 'active';
  return 'completed';
}

function serializePoll(poll) {
  const plain = poll.toObject ? poll.toObject() : poll;
  return { ...plain, lifecycleStatus: lifecycleStatus(plain) };
}

function findPoll(request, response, next) {
  if (!mongoose.isObjectIdOrHexString(request.params.id)) return errorResponse(response, 400, 'Invalid poll ID.');
  next();
}

export function createPoll() {
  return asyncHandler(async (request, response) => {
    const unexpectedFields = Object.keys(request.body ?? {}).filter((field) => !fields.includes(field));
    if (unexpectedFields.length) return errorResponse(response, 400, 'Only poll title, description, category and dates may be supplied.');
    const { errors, values } = validatePoll(request.body);
    if (Object.keys(errors).length) return errorResponse(response, 400, { message: 'Validation failed.', fields: errors });
    const poll = await Poll.create({ ...values, status: 'draft', createdBy: request.user.id });
    publishPollEvent(request.app.get('io'), 'poll:created', poll);
    return successResponse(response, 201, { poll: serializePoll(poll) }, 'Poll created successfully.');
  });
}

export function listPolls() {
  return asyncHandler(async (_request, response) => {
    const polls = await Poll.find().sort({ createdAt: -1 }).lean();
    return successResponse(response, 200, { polls: polls.map(serializePoll) }, 'Polls retrieved successfully.');
  });
}

export function getPoll() {
  return asyncHandler(async (request, response) => {
    const poll = await Poll.findById(request.params.id).lean();
    if (!poll) return errorResponse(response, 404, 'Poll not found.');
    return successResponse(response, 200, { poll: serializePoll(poll) }, 'Poll retrieved successfully.');
  });
}

export function updatePoll({ partial = false } = {}) {
  return asyncHandler(async (request, response) => {
    const unexpectedFields = Object.keys(request.body ?? {}).filter((field) => !fields.includes(field));
    if (unexpectedFields.length) return errorResponse(response, 400, 'Only poll title, description, category and dates may be changed.');
    if (partial && Object.keys(request.body ?? {}).length === 0) return errorResponse(response, 400, 'Provide at least one poll field to update.');
    const poll = await Poll.findById(request.params.id);
    if (!poll) return errorResponse(response, 404, 'Poll not found.');
    const { errors, values } = validatePoll(partial ? { ...poll.toObject(), ...request.body } : request.body);
    if (Object.keys(errors).length) return errorResponse(response, 400, { message: 'Validation failed.', fields: errors });
    const candidateExists = await Candidate.exists({ pollId: poll._id });
    const participationExists = await Participation.exists({ pollId: poll._id });
    const ballotExists = await Ballot.exists({ pollId: poll._id });
    if (candidateExists || participationExists || ballotExists) {
      const changedPoll = values.title !== poll.title
        || values.description !== (poll.description || '')
        || values.category !== (poll.category || '')
        || values.startsAt.getTime() !== poll.startsAt.getTime()
        || values.endsAt.getTime() !== poll.endsAt.getTime();
      if (changedPoll) return errorResponse(response, 409, 'This poll has linked election records. Its details cannot be changed.');
    }
    Object.assign(poll, values);
    await poll.save();
    publishPollEvent(request.app.get('io'), 'poll:updated', poll);
    return successResponse(response, 200, { poll: serializePoll(poll) }, 'Poll updated successfully.');
  });
}

export function deletePoll() {
  return asyncHandler(async (request, response) => {
    const poll = await Poll.findById(request.params.id);
    if (!poll) return errorResponse(response, 404, 'Poll not found.');
    const [candidateExists, participationExists, ballotExists] = await Promise.all([
      Candidate.exists({ pollId: poll._id }), Participation.exists({ pollId: poll._id }), Ballot.exists({ pollId: poll._id }),
    ]);
    if (candidateExists || participationExists || ballotExists) return errorResponse(response, 409, 'This poll has linked election records and cannot be deleted.');
    await poll.deleteOne();
    publishPollEvent(request.app.get('io'), 'poll:deleted', poll._id);
    return successResponse(response, 200, null, 'Poll deleted successfully.');
  });
}

export { findPoll };
