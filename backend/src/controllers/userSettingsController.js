import { UserSettings } from "../models/index.js";
import { ApiError } from "../utils/apiError.js";
import { ApiResponse } from "../utils/apiResponse.js";

/**
 * @description Retrieves settings preferences and notifications setup for current user.
 * @route GET /api/v1/settings
 * @access Private
 */
export const getUserSettings = async (req, res, next) => {
  try {
    const [settings, created] = await UserSettings.findOrCreate({
      where: { user_id: req.user.id },
    });

    return res
      .status(200)
      .json(new ApiResponse(200, settings, "User settings retrieved successfully."));
  } catch (error) {
    next(error);
  }
};

/**
 * @description Updates preferences or alerts configurations for current user.
 * @route PUT /api/v1/settings
 * @access Private
 */
export const updateUserSettings = async (req, res, next) => {
  try {
    const { preferences, alerts } = req.body;

    const settings = await UserSettings.findOne({
      where: { user_id: req.user.id },
    });

    if (!settings) {
      throw new ApiError(404, "User settings profile not found.");
    }

    if (preferences) {
      settings.preferences = { ...settings.preferences, ...preferences };
    }

    if (alerts) {
      settings.alerts = { ...settings.alerts, ...alerts };
    }

    await settings.save();

    return res
      .status(200)
      .json(new ApiResponse(200, settings, "User settings updated successfully."));
  } catch (error) {
    next(error);
  }
};
