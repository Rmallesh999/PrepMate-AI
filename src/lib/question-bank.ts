/**
 * Authored practice question bank used by Interview Practice.
 * These are written for PrepMate AI — no fabricated external source is claimed.
 * When an AI provider is configured the assistant can also generate additional
 * follow-up questions (clearly labelled as AI-generated).
 */

export type BankQuestion = { d: "Easy" | "Medium" | "Hard"; q: string };

const TECHNICAL: Record<string, BankQuestion[]> = {
  "C++": [
    { d: "Easy", q: "Explain the difference between a pointer and a reference in C++." },
    { d: "Easy", q: "What is the use of the `const` keyword? Where would you apply it in a function signature?" },
    { d: "Medium", q: "How does RAII work in C++ and why does it matter for resource management?" },
    { d: "Medium", q: "Explain move semantics: what are rvalue references and `std::move` actually doing?" },
    { d: "Hard", q: "How would you explain the rule of five, and what happens if you only define a destructor?" },
  ],
  Python: [
    { d: "Easy", q: "What is the difference between a list and a tuple in Python?" },
    { d: "Medium", q: "Explain list comprehensions and when a generator expression is the better choice." },
    { d: "Medium", q: "How do `*args` and `**kwargs` work, and where have you used them?" },
    { d: "Hard", q: "Explain Python's GIL: what it blocks, what it does not block, and its practical consequences." },
  ],
  JavaScript: [
    { d: "Easy", q: "Explain the difference between `==` and `===`." },
    { d: "Medium", q: "Walk me through the event loop. Where do microtasks run relative to rendering?" },
    { d: "Medium", q: "What is a closure? Give a real use case, not a toy example." },
    { d: "Hard", q: "How does `this` binding work, and how do arrow functions change it?" },
  ],
  TypeScript: [
    { d: "Easy", q: "What problem do interfaces solve that `type` aliases do not, and vice versa?" },
    { d: "Medium", q: "Explain generics with a practical example from your own code." },
    { d: "Medium", q: "What are discriminated unions and how do they make state modelling safer?" },
    { d: "Hard", q: "Explain conditional types and the `infer` keyword with an example." },
  ],
  React: [
    { d: "Easy", q: "What is the difference between props and state?" },
    { d: "Medium", q: "Explain the useEffect dependency array and how you avoid unnecessary effects." },
    { d: "Medium", q: "When would you reach for `useMemo`, `useCallback` and `memo` — and when would you not?" },
    { d: "Hard", q: "How would you diagnose and fix a re-render loop in a component tree?" },
  ],
  SQL: [
    { d: "Easy", q: "Write a query that returns the second highest salary from an `employees` table." },
    { d: "Medium", q: "Explain INNER, LEFT and FULL joins with a concrete example." },
    { d: "Medium", q: "What is the difference between `WHERE` and `HAVING`?" },
    { d: "Hard", q: "Explain window functions and solve a running-total problem with `SUM() OVER (...)`." },
  ],
  DBMS: [
    { d: "Easy", q: "What is normalization and why do we do it?" },
    { d: "Medium", q: "Explain ACID properties with a transaction example." },
    { d: "Medium", q: "How do B-tree indexes speed up a query, and when do they not help?" },
    { d: "Hard", q: "Compare the isolation levels and describe the anomalies each one permits." },
  ],
  DSA: [
    { d: "Easy", q: "Given an array, find two numbers that sum to a target. Compare brute force and hashing." },
    { d: "Medium", q: "Explain the two-pointer and sliding-window patterns with one problem each." },
    { d: "Medium", q: "How do you detect a cycle in a linked list, and what is the space complexity of each approach?" },
    { d: "Hard", q: "Walk through a dynamic programming problem: state definition, transition, base cases, optimisation." },
  ],
  "Operating Systems": [
    { d: "Easy", q: "What is the difference between a process and a thread?" },
    { d: "Medium", q: "Explain context switching and what makes it expensive." },
    { d: "Medium", q: "What is a deadlock? List the four Coffman conditions." },
    { d: "Hard", q: "Explain how paging works and how a page fault is handled." },
  ],
  "Computer Networks": [
    { d: "Easy", q: "What happens when you type a URL into a browser, up to the first byte arriving?" },
    { d: "Medium", q: "Explain the TCP three-way handshake and how reliable delivery works." },
    { d: "Medium", q: "What is the difference between HTTP/1.1, HTTP/2 and HTTP/3 at a high level?" },
    { d: "Hard", q: "How does HTTPS use TLS to provide confidentiality and integrity?" },
  ],
  OOP: [
    { d: "Easy", q: "What are the four pillars of OOP? Give one example for each." },
    { d: "Medium", q: "Explain inheritance vs composition, and when you would choose composition." },
    { d: "Medium", q: "What is polymorphism, and how does an override differ from an overload?" },
    { d: "Hard", q: "Explain the Liskov Substitution Principle with a violation you have seen." },
  ],
  "Generative AI": [
    { d: "Easy", q: "What is a token and why does context length matter?" },
    { d: "Medium", q: "Explain embeddings and how similarity search works." },
    { d: "Medium", q: "What is RAG and when is it better than fine-tuning?" },
    { d: "Hard", q: "How would you evaluate a RAG pipeline end to end?" },
  ],
  "AI Engineering": [
    { d: "Easy", q: "What is the difference between a model and a prompt template in a production system?" },
    { d: "Medium", q: "How do you force reliable structured output from an LLM?" },
    { d: "Medium", q: "Describe your approach to guardrails and prompt-injection defence." },
    { d: "Hard", q: "How would you design an evaluation harness for an LLM feature before shipping it?" },
  ],
};

const NON_TECHNICAL: Record<string, BankQuestion[]> = {
  "HR Interview": [
    { d: "Easy", q: "Tell me about yourself in two minutes." },
    { d: "Medium", q: "Why should we hire you for this role over other candidates?" },
    { d: "Medium", q: "Where do you see yourself in three years?" },
    { d: "Hard", q: "You disagree with your team lead on an approach. What do you do?" },
  ],
  Communication: [
    { d: "Easy", q: "Explain a technical concept you know to someone non-technical." },
    { d: "Medium", q: "Describe a difficult situation and how you kept the conversation productive." },
    { d: "Hard", q: "How would you present a project update that contains bad news?" },
  ],
  Behavioral: [
    { d: "Easy", q: "Tell me about a time you failed and what you changed afterwards." },
    { d: "Medium", q: "Describe a time you had to learn something quickly under a deadline." },
    { d: "Medium", q: "Give an example of working with a difficult teammate." },
    { d: "Hard", q: "Tell me about a time you took ownership beyond your assigned work." },
  ],
  "Self Introduction": [
    { d: "Easy", q: "Give your 60-second self-introduction tailored to a frontend developer role." },
    { d: "Medium", q: "How would you introduce yourself differently for an AI/ML developer role?" },
    { d: "Hard", q: "Introduce yourself in 90 seconds and connect every line to the job description." },
  ],
  "Strengths and Weaknesses": [
    { d: "Easy", q: "What are your two greatest strengths, with evidence?" },
    { d: "Medium", q: "What is a genuine weakness you are actively working on?" },
    { d: "Hard", q: "How do you know a weakness has actually improved?" },
  ],
  "Career Goals": [
    { d: "Easy", q: "Why frontend development as your primary target role?" },
    { d: "Medium", q: "How does an AI/ML secondary goal fit with your frontend ambitions?" },
    { d: "Hard", q: "What does your first year in the role look like if you join us?" },
  ],
};

export const QUESTION_TOPICS = {
  technical: Object.keys(TECHNICAL),
  hr: Object.keys(NON_TECHNICAL),
} as const;

/** Deterministic pick so revisiting a session does not reshuffle questions. */
export function pickQuestion(
  category: "technical" | "hr",
  topic: string,
  difficulty: string,
  index: number,
): BankQuestion | null {
  const source = category === "hr" ? NON_TECHNICAL : TECHNICAL;
  const list = source[topic] ?? source[Object.keys(source)[0]] ?? [];
  if (!list.length) return null;
  const preferred = list.filter((q) => q.d === difficulty);
  const pool = preferred.length ? preferred : list;
  return pool[index % pool.length];
}

export function questionCount(category: "technical" | "hr", topic: string): number {
  const source = category === "hr" ? NON_TECHNICAL : TECHNICAL;
  return (source[topic] ?? []).length;
}
