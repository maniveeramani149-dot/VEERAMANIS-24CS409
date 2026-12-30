
import mongoose from 'mongoose';
import Candidate from '../models/candidate.model.js';
import Poll from '../models/poll.model.js';
import Participation from '../models/participation.model.js';
import Ballot from '../models/ballot.model.js';
import { asyncHandler, errorResponse, successResponse } from '../utils/responses.js';

function validateIds(request, response, next) {
  if (!mongoose.isObjectIdOrHexString(request.params.pollId)) {
    return errorResponse(response, 400, 'Invalid poll ID.');
  }

  if (request.params.candidateId && !mongoose.isObjectIdOrHexString(request.params.candidateId)) {
    return errorResponse(response, 400, 'Invalid candidate ID.');
  }

  next();
}

async function pollHasVotes(pollId) {
  const [participation, ballot] = await Promise.all([
    Participation.exists({ pollId }),
    Ballot.exists({ pollId }),
  ]);

  return Boolean(participation || ballot);
}

async function getEditablePoll(pollId, response) {
  const poll = await Poll.findById(pollId);

  if (!poll) {
    errorResponse(response, 404, 'Poll not found.');
    return null;
  }

  if (['open', 'closed'].includes(poll.status) || await pollHasVotes(pollId)) {
    errorResponse(response, 409, 'Candidates cannot be changed after voting starts.');
    return null;
  }

  return poll;
}

export function listCandidates() {
  return asyncHandler(async (request, response) => {
    const poll = await Poll.findById(request.params.pollId);

    if (!poll) return errorResponse(response, 404, 'Poll not found.');

    const candidates = await Candidate.find({ pollId: poll._id })
      .sort({ displayOrder: 1, createdAt: 1 })
      .lean();

    return successResponse(response, 200, { candidates }, 'Candidates retrieved successfully.');
  });
}

export function getCandidate() {
  return asyncHandler(async (request, response) => {
    const candidate = await Candidate.findOne({ _id: request.params.candidateId, pollId: request.params.pollId }).lean();
    if (!candidate) return errorResponse(response, 404, 'Candidate not found.');
    return successResponse(response, 200, { candidate }, 'Candidate retrieved successfully.');
  });
}

export function createCandidate() {
  return asyncHandler(async (request, response) => {
    const unexpected = Object.keys(request.body ?? {}).filter((key) => !['name', 'description', 'displayOrder'].includes(key));
    if (unexpected.length) return errorResponse(response, 400, 'Invalid candidate fields.');
    const poll = await getEditablePoll(request.params.pollId, response);
    if (!poll) return;

    const { name, description = '', displayOrder = 0 } = request.body ?? {};

    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 150) {
      return errorResponse(response, 400, 'Candidate name must be between 2 and 150 characters.');
    }

    if (typeof description !== 'string' || description.length > 2000) {
      return errorResponse(response, 400, 'Description must be 2000 characters or fewer.');
    }

    if (!Number.isInteger(Number(displayOrder)) || Number(displayOrder) < 0) {
      return errorResponse(response, 400, 'Display order must be a non-negative integer.');
    }

    const candidate = await Candidate.create({
      pollId: poll._id,
      name: name.trim(),
      description: description.trim(),
      displayOrder: Number(displayOrder),
    });

    return successResponse(response, 201, { candidate }, 'Candidate created successfully.');
  });
}

export function updateCandidate() {
  return asyncHandler(async (request, response) => {
    const poll = await getEditablePoll(request.params.pollId, response);
    if (!poll) return;

    const unexpected = Object.keys(request.body ?? {}).filter(
      (key) => !['name', 'description', 'displayOrder'].includes(key)
    );

    if (unexpected.length) {
      return errorResponse(response, 400, 'Invalid candidate fields.');
    }
    if (Object.keys(request.body ?? {}).length === 0) return errorResponse(response, 400, 'Provide at least one candidate field to update.');

    const candidate = await Candidate.findOne({
      _id: request.params.candidateId,
      pollId: poll._id,
    });

    if (!candidate) return errorResponse(response, 404, 'Candidate not found.');

    const { name, description, displayOrder } = request.body;

    if (name !== undefined) {
      if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 150) {
        return errorResponse(response, 400, 'Candidate name must be between 2 and 150 characters.');
      }
      candidate.name = name.trim();
    }

    if (description !== undefined) {
      if (typeof description !== 'string' || description.length > 2000) {
        return errorResponse(response, 400, 'Description must be 2000 characters or fewer.');
      }
      candidate.description = description.trim();
    }

    if (displayOrder !== undefined) {
      if (!Number.isInteger(Number(displayOrder)) || Number(displayOrder) < 0) {
        return errorResponse(response, 400, 'Display order must be a non-negative integer.');
      }
      candidate.displayOrder = Number(displayOrder);
    }

    await candidate.save();

    return successResponse(response, 200, { candidate }, 'Candidate updated successfully.');
  });
}

export function deleteCandidate() {
  return asyncHandler(async (request, response) => {
    const poll = await getEditablePoll(request.params.pollId, response);
    if (!poll) return;

    const candidate = await Candidate.findOneAndDelete({
      _id: request.params.candidateId,
      pollId: poll._id,
    });

    if (!candidate) return errorResponse(response, 404, 'Candidate not found.');

    return successResponse(response, 200, null, 'Candidate deleted successfully.');
  });
}

export { validateIds };
