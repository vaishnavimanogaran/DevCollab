import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { searchWorkspace } from '../services/search.service.js';

export const search = asyncHandler(async (req, res) => {
  const results = await searchWorkspace(
    req.workspace,
    req.user._id,
    req.workspaceRole,
    req.query.q,
  );
  sendSuccess(res, results);
});
