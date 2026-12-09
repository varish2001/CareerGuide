const SKILLS = [
    "account management", "agile", "aws", "azure", "business analysis",
    "c", "c#", "c++", "cloud computing", "communication", "css",
    "customer service", "data analysis", "data visualization", "deep learning",
    "docker", "excel", "figma", "git", "github", "google analytics",
    "html", "java", "javascript", "kubernetes", "leadership", "machine learning",
    "marketing", "mongodb", "mysql", "node.js", "operations", "postgresql",
    "power bi", "project management", "python", "react", "rest api",
    "salesforce", "seo", "sql", "typescript", "user research", "writing"
].map((skill) => skill.trim());

const SECTION_PATTERNS = [
    { name: "Skills", pattern: /^(technical\s+)?skills|^core\s+competencies|^competencies$/ },
    { name: "Education", pattern: /^education|^academic\s+(background|history)|^qualifications$/ },
    { name: "Projects", pattern: /^projects?$|^selected\s+projects|^personal\s+projects$/ },
    { name: "Experience", pattern: /^(?:(?:professional|work|relevant)\s+)?experience|^work\s+history|^employment(\s+history)?$/ }
];

const STOP_WORDS = new Set([
    "about", "across", "also", "and", "are", "for", "from", "have", "into",
    "including", "looking", "more", "our", "role", "skills", "that", "their",
    "this", "with", "will", "you", "your", "years", "year", "experience",
    "responsibilities", "responsibility", "required", "requirements", "preferred",
    "candidate", "team", "teams", "work", "working", "ability", "strong",
    "knowledge", "excellent", "related", "position", "job"
].map((word) => word.trim()));

const normalize = (text) => ` ${String(text || "").toLowerCase().replace(/[^a-z0-9+#.]+/g, " ").replace(/\s+/g, " ").trim()} `;

const containsTerm = (text, term) => normalize(text).includes(normalize(term));

const detectSections = (resumeText) => {
    const lines = resumeText.split(/\r?\n/).map((line) => line.trim().toLowerCase());
    const sections = [];
    const hasContact = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i.test(resumeText) ||
        /(?:\+?\d[\d().\s-]{7,}\d)/.test(resumeText) ||
        /linkedin\.com|github\.com/i.test(resumeText);

    if (hasContact) sections.push("Contact information");

    for (const { name, pattern } of SECTION_PATTERNS) {
        if (lines.some((line) => pattern.test(line.replace(/[:|]/g, "").trim()))) {
            sections.push(name);
        }
    }

    return sections;
};

const extractKeywords = (jobDescription) => {
    if (!jobDescription) return [];

    const keywords = SKILLS.filter((skill) => containsTerm(jobDescription, skill));
    const tokens = String(jobDescription).toLowerCase().match(/[a-z][a-z0-9+#.]{2,}/g) || [];

    for (const token of tokens) {
        if (!STOP_WORDS.has(token) && !keywords.some((keyword) => normalize(keyword).trim() === normalize(token).trim())) {
            keywords.push(token);
        }
        if (keywords.length >= 25) break;
    }

    return [...new Set(keywords)].slice(0, 25);
};

const scoreResume = (resumeText, sections, skills) => {
    const wordCount = resumeText.match(/\b[\w+#.-]+\b/g)?.length || 0;
    const quantifiedLines = resumeText.split(/\r?\n/).filter((line) =>
        /(?:\b\d+(?:\.\d+)?\s?%|\b[$€£]\s?\d|\b\d+\s?(?:users?|customers?|clients?|projects?|hours?|weeks?|months?|years?|people|employees|million|thousand)\b|\b(?:increased|reduced|improved|grew|saved|generated|delivered)\b.{0,50}\b\d+)/i.test(line)
    ).length;

    const criterionScores = [
        {
            criterion: "Common sections",
            points: sections.length * 8,
            maxPoints: 40,
            rationale: `${sections.length} of 5 sections detected; each detected section contributes 8 points`
        },
        {
            criterion: "Recognized skills",
            points: skills.length >= 6 ? 20 : skills.length >= 3 ? 14 : skills.length >= 1 ? 7 : 0,
            maxPoints: 20,
            rationale: `${skills.length} recognized skills; points are 0 for none, 7 for 1-2, 14 for 3-5, and 20 for 6 or more`
        },
        {
            criterion: "Evidence of measurable impact",
            points: quantifiedLines >= 3 ? 20 : quantifiedLines >= 1 ? 10 : 0,
            maxPoints: 20,
            rationale: `${quantifiedLines} lines with recognized outcomes; points are 0 for none, 10 for 1-2, and 20 for 3 or more`
        },
        {
            criterion: "Resume text length",
            points: wordCount >= 500 ? 20 : wordCount >= 250 ? 15 : wordCount >= 100 ? 8 : 0,
            maxPoints: 20,
            rationale: `${wordCount} words; points are 0 below 100, 8 for 100-249, 15 for 250-499, and 20 for 500 or more`
        }
    ];

    return {
        score: criterionScores.reduce((total, criterion) => total + criterion.points, 0),
        scoreCriteria: criterionScores
    };
};

const analyzeResumeText = (resumeText, jobDescription = "") => {
    const sectionsDetected = detectSections(resumeText);
    const resumeSkills = SKILLS.filter((skill) => containsTerm(resumeText, skill));
    const keywords = extractKeywords(jobDescription);
    const matchedKeywords = keywords.filter((keyword) => containsTerm(resumeText, keyword));
    const missingKeywords = keywords.filter((keyword) => !matchedKeywords.includes(keyword));
    const { score, scoreCriteria } = scoreResume(resumeText, sectionsDetected, resumeSkills);
    const strengths = [];
    const weaknesses = [];
    const suggestions = [];

    if (sectionsDetected.includes("Experience")) strengths.push("A recognizable experience section was detected.");
    if (sectionsDetected.includes("Projects")) strengths.push("A recognizable projects section was detected.");
    if (resumeSkills.length) strengths.push(`Recognized skills include ${resumeSkills.slice(0, 8).join(", ")}.`);
    if (matchedKeywords.length) strengths.push(`The resume includes ${matchedKeywords.length} of ${keywords.length} extracted job-description terms.`);

    for (const section of ["Contact information", "Skills", "Education", "Projects", "Experience"]) {
        if (!sectionsDetected.includes(section)) {
            weaknesses.push(`A ${section.toLowerCase()} section or details were not detected.`);
            suggestions.push(`Add a clearly labeled ${section.toLowerCase()} section if it is relevant to your background.`);
        }
    }

    if (!scoreCriteria[2].points) {
        weaknesses.push("No clearly quantified outcomes were detected.");
        suggestions.push("Where accurate, add measurable results to experience or project bullets (such as scale, time saved, or percentage change).");
    }
    if (missingKeywords.length) {
        suggestions.push(`If accurate for your experience, reflect relevant job-description terms in context: ${missingKeywords.slice(0, 10).join(", ")}.`);
    }
    if (scoreCriteria[3].points < 15) {
        suggestions.push("Check that the extracted resume text includes enough detail; text extraction and formatting may affect this heuristic.");
    }

    return {
        score,
        summary: `This rule-based review detected ${sectionsDetected.length} of 5 common sections and ${resumeSkills.length} recognized skills.${jobDescription ? ` It found ${matchedKeywords.length} of ${keywords.length} extracted job-description terms in the resume.` : ""}`,
        strengths,
        weaknesses,
        suggestions: [...new Set(suggestions)],
        sectionsDetected,
        resumeSkills,
        matchedSkills: matchedKeywords.filter((keyword) => resumeSkills.includes(keyword)),
        matchedKeywords,
        missingKeywords,
        scoreCriteria,
        methodology: "Heuristic review of extracted text only; section and skill detection may miss alternate wording or formats. This is not a validated ATS score or a guarantee of ATS compatibility."
    };
};

module.exports = { analyzeResumeText };
