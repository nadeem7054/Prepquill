// src/data/prepQuestions.ts
// Placeholder data – expand to 50 questions per role/level as needed.
export const PREP_QUESTIONS = {
  "Frontend Developer": {
    "Fresher": [
      { question: "What is React?", answer: "React is a JavaScript library for building user interfaces..." },
      { question: "Explain the virtual DOM.", answer: "The virtual DOM is a lightweight in‑memory representation of the actual DOM..." },
      { question: "What are hooks?", answer: "Hooks let you use state and other React features without writing a class..." },
    ],
    "Junior (1-3 yrs)": [
      { question: "Explain the difference between state and props.", answer: "State is internal and mutable, props are external and immutable..." },
      { question: "What is a higher‑order component?", answer: "A function that takes a component and returns a new component..." },
    ],
  },
  "Backend Developer": {
    "Fresher": [
      { question: "What is REST?", answer: "REST is an architectural style for designing networked applications..." },
      { question: "Explain HTTP status codes 200, 404, 500.", answer: "200 OK – success, 404 Not Found – resource missing, 500 Internal Server Error – server failure..." },
    ],
  },
  // Add more roles and levels as needed, up to 50 entries each.
};
