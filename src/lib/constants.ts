export const DSA_TOPICS = [
  "Arrays",
  "Strings",
  "Hashing",
  "Sorting",
  "Searching",
  "Binary Search",
  "Two Pointers",
  "Sliding Window",
  "Recursion",
  "Backtracking",
  "Linked Lists",
  "Stacks",
  "Queues",
  "Trees",
  "Graphs",
  "Dynamic Programming",
  "Greedy",
  "Mathematics",
  "Bit Manipulation",
] as const;

export const PLATFORMS = [
  "LeetCode",
  "CodeChef",
  "HackerRank",
  "GeeksforGeeks",
  "Codeforces",
  "Other",
] as const;

export const DIFFICULTIES = ["Easy", "Medium", "Hard"] as const;
export const DSA_STATUSES = ["Attempted", "Solved", "Review"] as const;
export const PRIORITIES = ["Low", "Medium", "High", "Critical"] as const;
export const TASK_CATEGORIES = [
  "Study",
  "Practice",
  "Revision",
  "Mock",
  "Project",
  "Application",
] as const;

export const TASK_SUBJECTS = [
  "C++",
  "Python",
  "JavaScript",
  "TypeScript",
  "React",
  "SQL",
  "DBMS",
  "DSA",
  "Operating Systems",
  "Computer Networks",
  "OOP",
  "Generative AI",
  "AI Engineering",
  "HR Preparation",
  "Aptitude",
  "General",
] as const;

export const RESOURCE_CATEGORIES = [
  "Programming",
  "DSA",
  "Frontend",
  "Backend",
  "Databases",
  "Computer Science",
  "AI and ML",
  "Interview Preparation",
] as const;

export const PROFICIENCY_LEVELS = ["Beginner", "Intermediate", "Advanced"] as const;

export const INTERVIEW_TECHNICAL = [
  "C++",
  "Python",
  "JavaScript",
  "TypeScript",
  "React",
  "SQL",
  "DBMS",
  "DSA",
  "Operating Systems",
  "Computer Networks",
  "OOP",
  "Generative AI",
  "AI Engineering",
] as const;

export const INTERVIEW_NON_TECHNICAL = [
  "HR Interview",
  "Communication",
  "Behavioral",
  "Self Introduction",
  "Strengths and Weaknesses",
  "Career Goals",
] as const;

export const TEACHING_MODES = [
  { id: "beginner", label: "Beginner explanation", hint: "Plain language, no jargon" },
  { id: "step", label: "Step-by-step", hint: "Broken into ordered steps" },
  { id: "interview", label: "Interview answer", hint: "Concise, spoken-style reply" },
  { id: "code", label: "Code explanation", hint: "Walk through the code line by line" },
  { id: "debug", label: "Debugging help", hint: "Find and fix the bug" },
  { id: "practice", label: "Practice questions", hint: "Generate questions to attempt" },
  { id: "revision", label: "Concept revision", hint: "Rapid recap of the essentials" },
] as const;

export type TeachingModeId = (typeof TEACHING_MODES)[number]["id"];

export const TARGET_ROLES = [
  "Frontend Developer",
  "AI/ML Developer",
  "Full Stack Developer",
  "Backend Developer",
  "Data Analyst",
  "Quality Engineer",
];

/** Confirmed personal learning profile — used to seed every new account. */
export const DEFAULT_SKILLS: Array<{
  name: string;
  category: string;
  goal: string;
}> = [
  { name: "C++", category: "Programming", goal: "Arrays, strings, hashing, binary search, recursion, trees, graphs and dynamic programming" },
  { name: "Python", category: "Programming", goal: "Core Python, OOP, file handling, APIs, automation and AI development" },
  { name: "JavaScript", category: "Frontend", goal: "Fundamentals, ES6+, closures, promises, async/await, DOM and the event loop" },
  { name: "TypeScript", category: "Frontend", goal: "Types, interfaces, generics, advanced types and React with TypeScript" },
  { name: "React.js", category: "Frontend", goal: "Components, props, state, hooks, routing, context, API integration and performance" },
  { name: "SQL", category: "Databases", goal: "Queries, joins, constraints, keys, indexes, window functions and optimisation" },
  { name: "DBMS", category: "Databases", goal: "Normalisation, transactions, indexing strategies and query optimisation" },
  { name: "Generative AI", category: "AI and ML", goal: "LLM fundamentals, prompting, few-shot examples, embeddings, vector databases and RAG" },
  { name: "AI Engineering", category: "AI and ML", goal: "API integration, model selection, workflows, structured outputs, evaluation and security" },
];

export const MOTIVATIONAL_LINES = [
  "Small reps, repeated daily, beat occasional marathons.",
  "One problem solved properly is worth three skimmed.",
  "Consistency is the feature you are shipping today.",
  "Write the explanation down — that is when it becomes yours.",
  "A slow session still counts as a session.",
  "Interviews reward the concepts you can teach, not the ones you read.",
  "Protect the streak, then improve the plan.",
  "Show up for the boring middle part — that is where progress lives.",
];
