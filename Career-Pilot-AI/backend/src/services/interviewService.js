const VALID_QUESTION_COUNT = [5, 10, 15];
const VALID_EXPERIENCE_LEVELS = ["Fresher", "Entry-level", "Intermediate"];
const VALID_INTERVIEW_TYPES = ["Technical", "HR/Behavioral", "Mixed"];
const VALID_DIFFICULTIES = ["Easy", "Medium", "Hard"];

const questionBank = [
  {
    category: "JavaScript",
    skills: ["JavaScript", "async programming"],
    question: "Explain the difference between var, let, and const, including scope and reassignment.",
    relevance: "These declarations affect how variables behave in everyday JavaScript.",
    answerStructure: "Compare scope, redeclaration, reassignment, and initialization.",
    explanation: "Self-check: explain block scope and identify which declarations can be reassigned."
  },
  {
    category: "JavaScript",
    skills: ["JavaScript", "closures"],
    question: "What is a closure in JavaScript? Give a practical example of when one is useful.",
    relevance: "Closures are a core language behavior used in callbacks and encapsulation.",
    answerStructure: "Define lexical scope, explain retained variables, then give an example.",
    explanation: "Self-check: distinguish a closure from simply calling a nested function."
  },
  {
    category: "JavaScript",
    skills: ["JavaScript", "event loop"],
    question: "Describe how the JavaScript event loop coordinates synchronous code, microtasks, and tasks.",
    relevance: "Understanding execution order helps debug asynchronous applications.",
    answerStructure: "Describe the call stack, queues, and a simple promise or timer example.",
    explanation: "Self-check: explain the ordering you expect and why."
  },
  {
    category: "JavaScript",
    skills: ["JavaScript", "promises", "async programming"],
    question: "How do async/await and Promises work together, and how do you handle a rejected operation?",
    relevance: "Asynchronous operations are common in web applications.",
    answerStructure: "Explain Promise states, await behavior, and error handling.",
    explanation: "Self-check: include what happens on success and failure."
  },
  {
    category: "JavaScript",
    skills: ["JavaScript", "types"],
    question: "How do JavaScript's strict equality and coercive equality differ?",
    relevance: "Type coercion can create subtle conditional bugs.",
    answerStructure: "Explain conversion behavior and show a safe comparison example.",
    explanation: "Self-check: use examples to show when the comparisons differ."
  },
  {
    category: "React",
    skills: ["React", "components", "props", "state"],
    question: "Explain the difference between props and state in a React component.",
    relevance: "Props and state define how React components receive and manage data.",
    answerStructure: "Define each, describe who controls it, and give a component example.",
    explanation: "Self-check: clarify data flow and when a component should update state."
  },
  {
    category: "React",
    skills: ["React", "hooks", "useEffect"],
    question: "When should you use an effect in React, and how do dependencies and cleanup work?",
    relevance: "Effects coordinate components with external systems and subscriptions.",
    answerStructure: "Describe the purpose, dependencies, cleanup, and a suitable example.",
    explanation: "Self-check: avoid describing effects as a general tool for derived state."
  },
  {
    category: "React",
    skills: ["React", "rendering", "keys"],
    question: "Why do list items need stable keys in React, and what can go wrong with array indexes?",
    relevance: "Keys help React match items across list updates.",
    answerStructure: "Explain reconciliation and provide an example involving reordered items.",
    explanation: "Self-check: identify cases where an index is or is not stable."
  },
  {
    category: "React",
    skills: ["React", "state", "rendering"],
    question: "How would you avoid stale state when a state update depends on its previous value?",
    relevance: "State updates may be batched and asynchronous from the component's perspective.",
    answerStructure: "Explain functional updates and illustrate with a counter or queued updates.",
    explanation: "Self-check: compare a captured value with an updater function."
  },
  {
    category: "React",
    skills: ["React", "forms", "controlled components"],
    question: "What is a controlled form input in React, and when might you use an uncontrolled input?",
    relevance: "Forms are a common source of UI and validation state.",
    answerStructure: "Compare value ownership, change handling, and a practical use case.",
    explanation: "Self-check: describe how the current value is read and updated."
  },
  {
    category: "Node.js and Express",
    skills: ["Node.js", "event loop", "asynchronous I/O"],
    question: "How does Node.js handle many I/O operations without creating one JavaScript thread per request?",
    relevance: "This is important for understanding Node.js server behavior.",
    answerStructure: "Explain the event loop, non-blocking I/O, and when CPU-bound work is a concern.",
    explanation: "Self-check: do not imply CPU-heavy JavaScript automatically runs in parallel."
  },
  {
    category: "Node.js and Express",
    skills: ["Express", "middleware", "HTTP"],
    question: "What is Express middleware, and how does request processing move through a middleware chain?",
    relevance: "Middleware is central to Express routing, authentication, and error handling.",
    answerStructure: "Explain the request/response/next flow and give a typical ordering example.",
    explanation: "Self-check: explain how errors reach error-handling middleware."
  },
  {
    category: "Node.js and Express",
    skills: ["Express", "error handling", "API design"],
    question: "How would you structure error handling for an asynchronous Express route?",
    relevance: "Consistent error handling improves API reliability and debugging.",
    answerStructure: "Describe propagation, centralized handling, safe client messages, and logging.",
    explanation: "Self-check: separate internal diagnostics from information returned to clients."
  },
  {
    category: "Node.js and Express",
    skills: ["Node.js", "security", "configuration"],
    question: "How should a Node.js application validate configuration and handle secrets?",
    relevance: "Configuration mistakes can cause outages or expose credentials.",
    answerStructure: "Cover startup validation, environment configuration, and secret handling.",
    explanation: "Self-check: mention avoiding secrets in source control and logs."
  },
  {
    category: "Node.js and Express",
    skills: ["Node.js", "performance", "streams"],
    question: "When would you use streams in Node.js rather than loading all data into memory?",
    relevance: "Streams can help process large payloads with bounded memory usage.",
    answerStructure: "Explain chunked processing, backpressure, and a suitable use case.",
    explanation: "Self-check: describe how you would handle stream errors."
  },
  {
    category: "MongoDB",
    skills: ["MongoDB", "Mongoose", "schema design"],
    question: "How do you decide whether related data belongs embedded in a MongoDB document or in a separate collection?",
    relevance: "Document structure affects query patterns, consistency, and growth.",
    answerStructure: "Discuss access patterns, cardinality, document growth, and consistency.",
    explanation: "Self-check: tie the choice to expected reads and updates."
  },
  {
    category: "MongoDB",
    skills: ["MongoDB", "indexes", "performance"],
    question: "What is a MongoDB index, and what are the trade-offs of adding one?",
    relevance: "Indexes influence query performance and write/storage costs.",
    answerStructure: "Explain lookup benefits, write overhead, and how query patterns guide indexes.",
    explanation: "Self-check: mention measuring queries rather than indexing every field."
  },
  {
    category: "MongoDB",
    skills: ["MongoDB", "Mongoose", "validation"],
    question: "How do Mongoose schema validation and MongoDB database constraints differ?",
    relevance: "Understanding validation layers helps protect persisted data.",
    answerStructure: "Compare application-level schema rules with database-enforced guarantees.",
    explanation: "Self-check: explain what happens if data is written outside the Mongoose application."
  },
  {
    category: "MongoDB",
    skills: ["MongoDB", "aggregation", "data modeling"],
    question: "Describe a MongoDB aggregation pipeline and a problem it can solve.",
    relevance: "Aggregation supports transformations and grouped analysis near the data.",
    answerStructure: "Describe stages and walk through a small filtering/grouping example.",
    explanation: "Self-check: explain how stage order affects results and work performed."
  },
  {
    category: "MongoDB",
    skills: ["MongoDB", "transactions", "consistency"],
    question: "When might a MongoDB transaction be appropriate, and what alternatives could simplify the design?",
    relevance: "Transactions help with multi-document atomicity but add operational cost.",
    answerStructure: "Describe a consistency requirement, transaction scope, and simpler alternatives.",
    explanation: "Self-check: avoid using a transaction when a single-document update suffices."
  },
  {
    category: "REST APIs and Authentication",
    skills: ["REST", "HTTP", "API design"],
    question: "How do you choose appropriate HTTP methods and status codes for a resource API?",
    relevance: "Consistent HTTP semantics make APIs predictable to clients.",
    answerStructure: "Compare read/create/replace-or-update/delete operations and common responses.",
    explanation: "Self-check: distinguish client errors, missing resources, and server failures."
  },
  {
    category: "REST APIs and Authentication",
    skills: ["JWT", "authentication", "authorization"],
    question: "What is the difference between authentication and authorization in a JWT-protected API?",
    relevance: "A valid identity token alone does not establish access to every resource.",
    answerStructure: "Define identity and permission checks, then describe an ownership check.",
    explanation: "Self-check: explain how a route prevents access to another user's record."
  },
  {
    category: "REST APIs and Authentication",
    skills: ["JWT", "security", "tokens"],
    question: "What should an API consider when issuing and validating JWTs?",
    relevance: "Token validation and lifecycle decisions affect application security.",
    answerStructure: "Discuss signature, expiry, claims, secret management, and revocation trade-offs.",
    explanation: "Self-check: do not treat a decoded but unverified token as trusted."
  },
  {
    category: "REST APIs and Authentication",
    skills: ["API security", "validation", "authorization"],
    question: "How would you prevent a client from changing protected fields when updating a record?",
    relevance: "Blindly forwarding request bodies can expose ownership or internal fields.",
    answerStructure: "Describe allowlisted input, validation, and owner-scoped database updates.",
    explanation: "Self-check: include both authorization and field-level validation."
  },
  {
    category: "REST APIs and Authentication",
    skills: ["REST", "pagination", "API design"],
    question: "How would you design pagination and filtering for an endpoint that returns a growing collection?",
    relevance: "Pagination limits response sizes and supports scalable interfaces.",
    answerStructure: "Compare pagination approaches and cover validation and stable ordering.",
    explanation: "Self-check: consider how new records affect page consistency."
  },
  {
    category: "General Software Engineering",
    skills: ["testing", "debugging", "reliability"],
    question: "Describe how you would investigate a bug that occurs intermittently in production.",
    relevance: "Structured investigation helps reduce risk when a failure is not easily reproduced.",
    answerStructure: "Cover evidence gathering, reproduction, hypotheses, safe fixes, and verification.",
    explanation: "Self-check: explain what you would measure and how you would avoid exposing sensitive data."
  },
  {
    category: "General Software Engineering",
    skills: ["testing", "unit testing", "integration testing"],
    question: "How do unit, integration, and end-to-end tests differ, and how do you choose what to test?",
    relevance: "A balanced test strategy provides useful confidence at different layers.",
    answerStructure: "Define each level and give an example of a behavior tested at each.",
    explanation: "Self-check: mention trade-offs in speed, isolation, and realism."
  },
  {
    category: "General Software Engineering",
    skills: ["code review", "maintainability", "collaboration"],
    question: "What do you look for when reviewing a change that touches an existing feature?",
    relevance: "Reviewing behavior and regressions helps keep changes safe.",
    answerStructure: "Discuss requirements, edge cases, security, tests, and scope.",
    explanation: "Self-check: balance correctness and maintainability with the size of the change."
  },
  {
    category: "General Software Engineering",
    skills: ["debugging", "problem solving", "communication"],
    question: "Tell me about a technical problem you solved. How did you determine the root cause?",
    relevance: "A structured example demonstrates technical reasoning and communication.",
    answerStructure: "Use a concise situation, investigation, action, and verified outcome structure.",
    explanation: "Self-check: clearly separate what you personally did from team contributions."
  },
  {
    category: "Behavioral",
    skills: ["communication", "collaboration", "conflict resolution"],
    question: "Describe a time you disagreed with a teammate about an implementation. How did you handle it?",
    relevance: "Collaboration includes resolving technical disagreement constructively.",
    answerStructure: "Describe context, perspectives, evidence, resolution, and reflection.",
    explanation: "Self-check: focus on respectful communication and the decision process."
  },
  {
    category: "Behavioral",
    skills: ["ownership", "planning", "communication"],
    question: "Tell me about a time priorities changed while you were working on a task. How did you respond?",
    relevance: "Changing priorities are common in project work.",
    answerStructure: "Explain the change, how you clarified trade-offs, what you communicated, and the outcome.",
    explanation: "Self-check: mention how you made progress and communicated risks."
  },
  {
    category: "Behavioral",
    skills: ["learning", "reflection", "resilience"],
    question: "Describe a mistake or unsuccessful approach and what you learned from it.",
    relevance: "Reflection can show accountability and learning.",
    answerStructure: "State the situation, your responsibility, corrective action, and learning.",
    explanation: "Self-check: be specific, avoid blaming others, and explain what changed afterward."
  },
  {
    category: "Behavioral",
    skills: ["teamwork", "communication", "collaboration"],
    question: "How do you explain a technical trade-off to someone without a technical background?",
    relevance: "Software work often requires communication across roles.",
    answerStructure: "Describe the audience, options, impact, recommendation, and how you checked understanding.",
    explanation: "Self-check: avoid unexplained jargon and connect choices to user or business impact."
  },
  {
    category: "Behavioral",
    skills: ["prioritization", "time management", "ownership"],
    question: "How do you prioritize work when several tasks have similar deadlines?",
    relevance: "Prioritization helps teams manage dependencies and delivery risks.",
    answerStructure: "Explain how you assess impact, urgency, dependencies, and communicate trade-offs.",
    explanation: "Self-check: describe a concrete method rather than claiming to multitask everything."
  },
  {
    category: "Behavioral",
    skills: ["communication", "adaptability", "collaboration"],
    question: "Tell me about a time you had to learn an unfamiliar tool or concept to complete a task.",
    relevance: "Learning new tools and concepts is common in changing technical work.",
    answerStructure: "Describe the need, your learning approach, how you applied it, and what you learned.",
    explanation: "Self-check: use a real example and explain how you checked your understanding."
  },
  {
    category: "Behavioral",
    skills: ["ownership", "problem solving", "communication"],
    question: "Describe a time you noticed a problem before it became a larger issue.",
    relevance: "Early problem identification can reduce delivery and reliability risks.",
    answerStructure: "Explain the signal, your investigation, the action you took, and the result.",
    explanation: "Self-check: distinguish what you observed from what you inferred."
  },
  {
    category: "Behavioral",
    skills: ["teamwork", "mentoring", "communication"],
    question: "How have you helped a teammate who was blocked or unfamiliar with a task?",
    relevance: "Supporting teammates contributes to shared delivery and knowledge.",
    answerStructure: "Describe the blocker, how you understood it, the support offered, and the outcome.",
    explanation: "Self-check: show collaboration without overstating another person's results."
  },
  {
    category: "Behavioral",
    skills: ["feedback", "learning", "communication"],
    question: "Tell me about feedback that changed how you approach your work.",
    relevance: "Responding constructively to feedback supports continuous improvement.",
    answerStructure: "Explain the feedback, how you considered it, what changed, and what happened next.",
    explanation: "Self-check: focus on a specific behavior you changed."
  },
  {
    category: "Behavioral",
    skills: ["planning", "ownership", "risk management"],
    question: "Describe a time you had to deliver work with incomplete information.",
    relevance: "Projects often begin before every detail is known.",
    answerStructure: "Describe the uncertainty, assumptions checked, decisions made, and communication.",
    explanation: "Self-check: mention how you managed risks and revisited assumptions."
  },
  {
    category: "Behavioral",
    skills: ["customer focus", "communication", "problem solving"],
    question: "Tell me about a time you used feedback from a user or stakeholder to improve work.",
    relevance: "User and stakeholder feedback can help teams focus on real needs.",
    answerStructure: "Describe the feedback, how you clarified it, the change made, and the result.",
    explanation: "Self-check: do not claim impact you cannot support with evidence."
  },
  {
    category: "Behavioral",
    skills: ["ownership", "reliability", "communication"],
    question: "What would you do if you realized you might miss a commitment?",
    relevance: "Early communication can help a team respond to delivery risks.",
    answerStructure: "Explain how you assess the cause, communicate, propose options, and follow through.",
    explanation: "Self-check: include realistic next steps rather than waiting until the deadline."
  },
  {
    category: "Behavioral",
    skills: ["teamwork", "communication", "adaptability"],
    question: "Describe a time you adjusted your communication style for a different audience.",
    relevance: "Different audiences may need different levels of detail or terminology.",
    answerStructure: "Describe the audience, how you adapted, and how you checked for understanding.",
    explanation: "Self-check: explain the adjustment and its effect without relying on jargon."
  },
  {
    category: "Behavioral",
    skills: ["resilience", "problem solving", "reflection"],
    question: "Tell me about a challenging goal you pursued over time. How did you maintain progress?",
    relevance: "Longer tasks require planning, feedback, and adjustment.",
    answerStructure: "Describe the goal, milestones, obstacles, adjustments, and final learning.",
    explanation: "Self-check: describe specific actions and avoid unsupported claims."
  },
  {
    category: "Behavioral",
    skills: ["decision making", "communication", "accountability"],
    question: "Describe a difficult decision you made with competing trade-offs.",
    relevance: "Engineering and project decisions often involve constraints and trade-offs.",
    answerStructure: "Explain the options, criteria, decision, communication, and what you learned.",
    explanation: "Self-check: show how you considered affected people or systems."
  }
];

const createQuestionId = () => `q-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
const normalize = (value) => String(value || "").toLowerCase();
const normalizeTermText = (value) => ` ${String(value || "").toLowerCase().replace(/[^a-z0-9+#.]+/g, " ").replace(/\s+/g, " ").trim()} `;
const containsTerm = (text, term) => normalizeTermText(text).includes(normalizeTermText(term));

const validateSetup = ({ role, experienceLevel, interviewType, difficulty, questionCount }) => {
  if (typeof role !== "string" || !role.trim() || role.length > 120) {
    throw new Error("Target role is required and must be 120 characters or fewer.");
  }
  if (!VALID_EXPERIENCE_LEVELS.includes(experienceLevel)) throw new Error("Experience level is invalid.");
  if (!VALID_INTERVIEW_TYPES.includes(interviewType)) throw new Error("Interview type is invalid.");
  if (!VALID_DIFFICULTIES.includes(difficulty)) throw new Error("Difficulty is invalid.");
  if (!VALID_QUESTION_COUNT.includes(Number(questionCount))) throw new Error("Question count must be 5, 10, or 15.");
};

const getQuestionCategorySet = (interviewType) => {
  const isBehavioral = (question) => question.category === "Behavioral";
  if (interviewType === "HR/Behavioral") return (question) => isBehavioral(question);
  if (interviewType === "Technical") return (question) => !isBehavioral(question);
  return () => true;
};

const rankQuestion = (question, context) => {
  const searchable = normalize(`${context.role} ${context.jobDescription} ${context.resumeText}`);
  const skillMatches = question.skills.reduce((total, skill) => total + (containsTerm(searchable, skill) ? 1 : 0), 0);
  const roleWords = normalize(context.role).split(/[^a-z0-9+#]+/).filter((word) => word.length > 3);
  const roleMatches = roleWords.reduce((total, word) => total + (normalize(question.question).includes(word) ? 1 : 0), 0);
  return skillMatches + roleMatches;
};

const getQuestionCountForDifficulty = (difficulty) => difficulty === "Easy" ? 0 : difficulty === "Medium" ? 1 : 2;

const generateInterviewQuestions = async (context) => {
  validateSetup(context);
  const count = Number(context.questionCount);
  const categoryMatches = getQuestionCategorySet(context.interviewType);
  const eligible = questionBank.filter(categoryMatches);
  const ranked = eligible
    .map((question, index) => ({ question, index, relevance: rankQuestion(question, context) }))
    .sort((left, right) => right.relevance - left.relevance || left.index - right.index);
  const selected = [];
  const usedCategories = new Set();

  for (const item of ranked) {
    if (selected.length >= count) break;
    if (usedCategories.has(item.question.category) && count > eligible.length / 2) continue;
    selected.push(item.question);
    usedCategories.add(item.question.category);
  }
  for (const { question } of ranked) {
    if (selected.length >= count) break;
    if (!selected.includes(question)) selected.push(question);
  }

  return selected.map((question) => ({
    questionId: createQuestionId(),
    question: question.question,
    category: question.category,
    difficulty: context.difficulty,
    relevance: question.relevance,
    skills: question.skills,
    answerStructure: question.answerStructure,
    explanation: question.explanation
  }));
};

const evaluateInterviewSession = async ({ questions, answerMap = {} }) => {
  if (!Array.isArray(questions) || questions.length === 0) {
    throw new Error("This interview session has no questions to review.");
  }

  const answered = [];
  const perQuestionFeedback = questions.map((question) => {
    const answer = typeof answerMap[question.questionId] === "string"
      ? answerMap[question.questionId].trim()
      : "";
    if (!answer) {
      return {
        questionId: question.questionId,
        score: null,
        feedback: "Unanswered. No score was assigned; use the self-review checklist before continuing.",
        strengths: [],
        improvementAreas: ["Write an answer before requesting feedback."]
      };
    }

    const words = answer.match(/\b[\w+#.-]+\b/g) || [];
    const terms = (question.skills || []).filter((skill) => containsTerm(answer, skill));
    const structureSignals = ["because", "for example", "result", "learned", "first", "then", "finally", "trade-off", "tradeoff", "impact"]
      .filter((signal) => normalize(answer).includes(signal));
    const completenessPoints = words.length >= 100 ? 40 : words.length >= 50 ? 30 : words.length >= 20 ? 20 : 10;
    const relevancePoints = question.skills?.length
      ? Math.round(30 * Math.min(terms.length / Math.min(question.skills.length, 2), 1))
      : 15;
    const structurePoints = Math.round(30 * Math.min(structureSignals.length / 3, 1));
    const score = Math.min(100, completenessPoints + relevancePoints + structurePoints);
    const strengths = [];
    const improvementAreas = [];

    if (words.length >= 50) strengths.push("The answer contains enough detail for this basic length heuristic.");
    if (terms.length) strengths.push(`The answer mentions relevant terms: ${terms.join(", ")}.`);
    if (structureSignals.length >= 2) strengths.push("The answer includes some explanation or sequencing signals.");
    if (words.length < 50) improvementAreas.push("Add context and a concrete example; this rubric rewards answers with at least 50 words.");
    if (!terms.length) improvementAreas.push(`Connect the answer to relevant terms or concepts where appropriate: ${(question.skills || []).join(", ") || "the question topic"}.`);
    if (structureSignals.length < 2) improvementAreas.push("Explain your reasoning, specific actions, and outcome or takeaway.");
    if (/tell me about|describe a time|mistake|disagree|priorit/i.test(question.question)) {
      improvementAreas.push("For a behavioral response, consider Situation, Task, Action, and Result (STAR), using only a true example.");
    }

    const result = {
      questionId: question.questionId,
      score,
      feedback: `Heuristic rubric: ${completenessPoints}/40 for answer length, ${relevancePoints}/30 for question-related terms, and ${structurePoints}/30 for explanation structure. This does not determine technical correctness.`,
      strengths,
      improvementAreas: improvementAreas.length ? improvementAreas : ["Use the self-review checklist to verify accuracy, clarity, and completeness."]
    };
    answered.push({ answer, score, result });
    return result;
  });

  if (!answered.length) throw new Error("Answer at least one question before requesting feedback.");

  const overallScore = Math.round(answered.reduce((total, item) => total + item.score, 0) / answered.length);
  const unansweredCount = questions.length - answered.length;
  const strengths = [];
  if (answered.some(({ answer }) => answer.match(/\b[\w+#.-]+\b/g)?.length >= 50)) {
    strengths.push("At least one answer included detail beyond a brief response.");
  }
  if (answered.some(({ result }) => result.strengths.some((item) => item.startsWith("The answer mentions")))) {
    strengths.push("At least one answer used terms associated with its question topic.");
  }

  return {
    overallScore,
    summary: `Heuristic rubric feedback is based on ${answered.length} answered question${answered.length === 1 ? "" : "s"}; ${unansweredCount} question${unansweredCount === 1 ? " remains" : "s remain"} unanswered and were excluded from the average. This does not assess factual or technical correctness.`,
    strengths,
    improvementAreas: [
      "Automated keyword and structure checks are approximate; review the answer outline and confirm technical details independently.",
      ...(unansweredCount ? [`Complete the ${unansweredCount} unanswered question${unansweredCount === 1 ? "" : "s"} when ready.`] : [])
    ],
    recommendations: [
      "Self-review: did I answer every part of the question directly?",
      "Self-review: are my technical claims accurate, and can I support them with a clear example?",
      "Self-review: did I explain my reasoning, actions, and result or takeaway?",
      "For behavioral questions, use a truthful STAR example and distinguish your contribution from the team's."
    ],
    perQuestionFeedback
  };
};

module.exports = {
  createQuestionId,
  generateInterviewQuestions,
  evaluateInterviewSession,
  VALID_QUESTION_COUNT,
  VALID_EXPERIENCE_LEVELS,
  VALID_INTERVIEW_TYPES,
  VALID_DIFFICULTIES
};
