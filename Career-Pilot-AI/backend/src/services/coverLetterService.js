const SKILLS = [
    "account management", "agile", "aws", "azure", "business analysis",
    "c", "c#", "c++", "cloud computing", "communication", "css",
    "customer service", "data analysis", "data visualization", "deep learning",
    "docker", "excel", "figma", "git", "github", "google analytics",
    "html", "java", "javascript", "kubernetes", "leadership", "machine learning",
    "marketing", "mongodb", "mysql", "node.js", "operations", "postgresql",
    "power bi", "project management", "python", "react", "rest api",
    "salesforce", "seo", "sql", "typescript", "user research", "writing"
];

const SECTION_HEADINGS = /^(?:professional\s+|work\s+|relevant\s+)?(?:experience|employment(?:\s+history)?|work\s+history|projects?|selected\s+projects|personal\s+projects)\s*[:|]?$/i;
const OTHER_SECTION_HEADINGS = /^(?:technical\s+)?skills|core\s+competencies|competencies|education|academic\s+(?:background|history)|qualifications|certifications|summary|profile|contact(?:\s+information)?\s*[:|]?$/i;
const normalize = (text) => ` ${String(text || "").toLowerCase().replace(/[^a-z0-9+#.]+/g, " ").replace(/\s+/g, " ").trim()} `;

const getResumeSkills = (resumeText) => SKILLS.filter((skill) =>
    normalize(resumeText).includes(normalize(skill))
);

const getResumeEvidence = (resumeText, relevanceText) => {
    if (!resumeText) return [];

    const lines = resumeText.split(/\r?\n/).map((line) => line.replace(/^[\s•●▪*-]+/, "").trim());
    const evidenceLines = [];
    let inRelevantSection = false;

    for (const line of lines) {
        if (!line) continue;
        if (SECTION_HEADINGS.test(line)) {
            inRelevantSection = true;
            continue;
        }
        if (OTHER_SECTION_HEADINGS.test(line)) {
            inRelevantSection = false;
            continue;
        }
        if (inRelevantSection && line.length >= 25 && line.length <= 300) {
            evidenceLines.push(line);
        }
    }

    const relevanceTerms = normalize(relevanceText).trim().split(/\s+/).filter((term) => term.length > 2);
    return evidenceLines
        .map((line, index) => ({
            line,
            index,
            score: relevanceTerms.reduce((score, term) => score + (normalize(line).includes(` ${term} `) ? 1 : 0), 0)
        }))
        .sort((left, right) => right.score - left.score || left.index - right.index)
        .slice(0, 2)
        .map(({ line }) => line);
};

const cleanList = (value, maxItems = 8, maxItemLength = 180) => {
    if (typeof value !== "string") return [];
    return [...new Set(value.split(/[,;\n]/).map((item) => item.trim().slice(0, maxItemLength)).filter(Boolean))].slice(0, maxItems);
};

const generateCoverLetter = ({ company, position, jobDescription = "", relevantSkills = "", relevantExperience = "", resumeText = "" }) => {
    const targetDetails = `${position} ${jobDescription}`;
    const suppliedSkills = cleanList(relevantSkills, 8, 80);
    const resumeSkills = getResumeSkills(resumeText);
    const skills = [...new Set([...suppliedSkills, ...resumeSkills])].slice(0, 8);
    const suppliedEvidence = cleanList(relevantExperience, 3, 280);
    const resumeEvidence = getResumeEvidence(resumeText, targetDetails);
    const evidence = [...new Set([...suppliedEvidence, ...resumeEvidence])].slice(0, 3);
    const companyName = company.trim();
    const jobTitle = position.trim();
    const responsibilities = cleanList(jobDescription, 2, 180);
    const paragraphs = [
        `I am writing to apply for the ${jobTitle} position at ${companyName}. I am interested in this opportunity and would welcome the chance to contribute to the responsibilities described for the role.`
    ];

    if (skills.length) {
        paragraphs.push(`Relevant skills I can bring to this application include ${skills.join(", ")}.`);
    } else {
        paragraphs.push("My relevant skills include [add skills that are supported by your experience and relevant to this role].");
    }

    if (evidence.length) {
        paragraphs.push(`Relevant experience and project details from the information provided:\n${evidence.map((item) => `- ${item}`).join("\n")}`);
    } else {
        paragraphs.push("A relevant project or experience example is [add a specific example from your background, including results only when accurate].");
    }

    if (responsibilities.length) {
        paragraphs.push(`Based on the job description you provided, I am particularly interested in the role's focus on ${responsibilities.join(" and ")}.`);
    } else {
        paragraphs.push(`I would appreciate the opportunity to discuss how my background may relate to the ${jobTitle} role at ${companyName}.`);
    }

    paragraphs.push("Thank you for considering my application. I look forward to the opportunity to discuss my fit for the role.");

    return [
        "Dear Hiring Team,",
        "",
        ...paragraphs.flatMap((paragraph, index) => index === 0 ? [paragraph] : ["", paragraph]),
        "",
        "Sincerely,",
        "[Your Name]"
    ].join("\n");
};

module.exports = { generateCoverLetter };
