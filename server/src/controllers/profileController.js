const profileService = require("../services/profileService");

const saveProfile = async (req, res) => {
  try {
    const profile = await profileService.createOrUpdateProfile(req.body);

    res.status(200).json({
      success: true,
      data: profile,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      success: false,
      message: "Failed to save profile",
    });
  }
};

const getProfile = async (req, res) => {
  try {
    const profile = await profileService.getProfile();

    res.status(200).json({
      success: true,
      data: profile,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch profile",
    });
  }
};

module.exports = {
  saveProfile,
  getProfile,
};