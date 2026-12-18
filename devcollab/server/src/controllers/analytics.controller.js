import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { getWorkspaceAnalytics } from '../services/analytics.service.js';

export const overview = asyncHandler(async (req, res) => {
  const analytics = await getWorkspaceAnalytics(req.workspace);
  sendSuccess(res, { analytics });
});
