let dismissed = false;

export function quizPromptDismissed() {
  return dismissed;
}

export function dismissQuizPrompt() {
  dismissed = true;
}
