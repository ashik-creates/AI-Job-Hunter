console.log("[AI_SERVICE] aiService.js loaded - new architecture");

const OLLAMA_URL = "http://localhost:11434/api/chat";
const MODEL = "qwen2.5:3b";

const analyzeJobMatch = async (job, profile) => {
  const prompt = `
You are an AI job matching analyst. Analyze the job and candidate profile below.

Return ONLY valid JSON with exactly these fields:

{
  "requiredSkills": ["skill1", "skill2", ...],
  "preferredSkills": ["skill1", "skill2", ...],
  "role": "job title",
  "experienceRequirement": "years or description, or 'Not specified'"
}

Rules:
- requiredSkills: skills that are essential for the role (listed under requirements or implied as essential)
- preferredSkills: skills listed as "Plus", "Nice to have", "Would be a bonus", "Preferred", or similar wording
- If the job doesn't clearly distinguish, put commonly-essential skills in requiredSkills and nice-to-have in preferredSkills
- role: the job title/role
- experienceRequirement: exact years requirement if stated, otherwise "Not specified"
- Keep each list to max 8 items
- If a list has no clear items, use an empty array []

Job:
${JSON.stringify(job, null, 2)}

Candidate Profile:
${JSON.stringify(profile, null, 2)}
`;

  const response = await fetch(OLLAMA_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
      stream: false,
      format: "json",
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();

    throw new Error(
      `Ollama API error ${response.status}: ${errorText}`
    );
  }

  const data = await response.json();

  if (!data.message?.content) {
    throw new Error("Ollama returned an empty response");
  }

  try {
    const ollamaAnalysis = JSON.parse(data.message.content);

    const matchScore = calculateMatchScore(ollamaAnalysis, job, profile);

    const requiredSkills = ollamaAnalysis.requiredSkills || [];
    const preferredSkills = ollamaAnalysis.preferredSkills || [];
    const matchedRequired = requiredSkills.filter(skill => job.skills && job.skills.includes(skill)).length;
    const matchedPreferred = preferredSkills.filter(skill => profile.skills && profile.skills.includes(skill)).length;

    return {
      matchScore,
      aiAnalysis: {
        requiredSkills,
        preferredSkills,
        role: ollamaAnalysis.role,
        experienceRequirement: ollamaAnalysis.experienceRequirement,
        explanation: `Match analysis: ${matchedRequired} of ${requiredSkills.length} required skills matched, ${matchedPreferred} of ${preferredSkills.length} preferred skills matched. Role: ${ollamaAnalysis.role}. Experience: ${ollamaAnalysis.experienceRequirement}.`,
      },
    };
  } catch (error) {
    console.error("Raw Ollama response:", data.message.content);

    throw new Error("Ollama returned invalid JSON");
  }
};

function calculateMatchScore(analysis, job, profile) {
  const { requiredSkills, preferredSkills, role, experienceRequirement } = analysis;
  const candidateSkills = new Set(profile.skills || []);
  const candidateTitle = profile.title || "";
  const candidateExperience = profile.experience || [];
  const jobLocation = job.location || "";

  let totalScore = 0;

  // 1. Required skills (60% weight)
  if (requiredSkills.length > 0) {
    const matched = requiredSkills.filter(skill => candidateSkills.has(skill)).length;
    const ratio = matched / requiredSkills.length;
    totalScore += Math.round(ratio * 100 * 0.6);
  } else {
    totalScore += 30;
  }

  // 2. Preferred skills (15% weight)
  if (preferredSkills.length > 0) {
    const matched = preferredSkills.filter(skill => candidateSkills.has(skill)).length;
    const ratio = matched / preferredSkills.length;
    totalScore += Math.round(ratio * 100 * 0.15);
  } else {
    totalScore += 0;
  }

  // 3. Role match (10% weight)
  if (role && role !== "Not specified") {
    const roleLower = role.toLowerCase().trim();
    const titleLower = candidateTitle.toLowerCase();
    if (titleLower === roleLower || titleLower.includes(roleLower) || roleLower.split(' ').some(w => titleLower.includes(w))) {
      totalScore += 10;
    } else {
      const roleWords = roleLower.split(' ');
      const titleWords = titleLower.split(' ');
      const overlap = roleWords.filter(w => titleWords.includes(w)).length;
      const percent = roleWords.length > 0 ? overlap / roleWords.length * 100 : 0;
      totalScore += Math.round(percent * 0.1);
    }
  } else {
    totalScore += 5;
  }

  // 4. Experience match (10% weight)
  if (experienceRequirement && experienceRequirement !== "Not specified") {
    const reqYearsMatch = experienceRequirement.match(/(\d+)/);
    const requiredYears = reqYearsMatch ? parseInt(reqYearsMatch[1]) : 0;
    const candidateYears = candidateExperience.reduce((sum, exp) => sum + (exp.years || 0), 0) || 0;
    if (requiredYears === 0) {
      totalScore += 10;
    } else if (candidateYears >= requiredYears) {
      totalScore += 10;
    } else {
      const ratio = candidateYears / requiredYears;
      totalScore += Math.round(ratio * 10);
    }
  } else {
    totalScore += 5;
  }

  // 5. Location preference (5% weight)
  if (profile.preferences) {
    if (profile.preferences.remote === true) {
      totalScore += 5;
    } else if (profile.preferences.location && jobLocation) {
      if (profile.preferences.location.includes(jobLocation) || jobLocation.includes(profile.preferences.location)) {
        totalScore += 5;
      } else {
        totalScore += 2;
      }
    } else {
      totalScore += 3;
    }
  } else {
    totalScore += 5;
  }

  return Math.min(Math.max(totalScore, 0), 100);
}

module.exports = {
  analyzeJobMatch,
};