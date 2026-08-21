const { getDB } = require("../config/db");

const getCollection = () => getDB().collection("profiles");

const createOrUpdateProfile = async (data) => {
  await getCollection().updateOne(
    { type: "default" },
    {
      $set: {
        type: "default",
        name: data.name,
        title: data.title,
        skills: data.skills || [],
        experience: data.experience || [],
        projects: data.projects || [],
        preferences: data.preferences || {},
        resumeSummary: data.resumeSummary || "",
        updatedAt: new Date(),
      },
      $setOnInsert: {
        createdAt: new Date(),
      },
    },
    { upsert: true }
  );

  return await getCollection().findOne({ type: "default" });
};

const getProfile = async () => {
  return await getCollection().findOne({ type: "default" });
};

module.exports = {
  createOrUpdateProfile,
  getProfile,
};