const { ObjectId } = require("mongodb");
const { getDB } = require("../config/db");

const getJobsCollection = () => {
  return getDB().collection("jobs");
};

const createJob = async (jobData) => {
  const job = {
    title: jobData.title,
    company: jobData.company,
    location: jobData.location || "Not specified",
    jobType: jobData.jobType || "Not specified",
    description: jobData.description,
    requirements: jobData.requirements || [],
    skills: jobData.skills || [],
    salary: jobData.salary || null,
    source: jobData.source || "Manual",
    sourceUrl: jobData.sourceUrl || null,

    // We'll use this later for AI
    matchScore: null,
    aiAnalysis: null,

    status: "saved",

    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const result = await getJobsCollection().insertOne(job);

  return {
    ...job,
    _id: result.insertedId,
  };
};

const getAllJobs = async () => {
  return await getJobsCollection()
    .find({})
    .sort({ createdAt: -1 })
    .toArray();
};

const getJobById = async (id) => {
  if (!ObjectId.isValid(id)) {
    return null;
  }

  return await getJobsCollection().findOne({
    _id: new ObjectId(id),
  });
};

module.exports = {
  createJob,
  getAllJobs,
  getJobById,
};