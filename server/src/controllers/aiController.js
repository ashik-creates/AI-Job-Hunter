const { ObjectId } = require("mongodb");
const { getDB } = require("../config/db");
const { analyzeJobMatch } = require("../services/aiService");

const analyzeJob = async (req, res) => {
  try {
    const { id } = req.params;

    if (!ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid job ID",
      });
    }

    const db = getDB();

    const job = await db.collection("jobs").findOne({
      _id: new ObjectId(id),
    });

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found",
      });
    }

    const profile = await db.collection("profiles").findOne({
      type: "default",
    });

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Profile not found",
      });
    }

    console.log("Analyzing job with Ollama...");

    const analysis = await analyzeJobMatch(job, profile);

    console.log("AI analysis:", analysis);

    await db.collection("jobs").updateOne(
      {
        _id: new ObjectId(id),
      },
      {
        $set: {
          matchScore: analysis.matchScore,
          aiAnalysis: analysis,
          updatedAt: new Date(),
        },
      }
    );

    res.status(200).json({
      success: true,
      message: "Job analyzed successfully",
      data: {
        jobId: id,
        analysis,
      },
    });
  } catch (error) {
    console.error("AI analysis error:", error);

    res.status(500).json({
      success: false,
      message: "AI analysis failed",
      error: error.message,
    });
  }
};

module.exports = {
  analyzeJob,
};
