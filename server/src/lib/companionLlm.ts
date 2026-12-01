import { readEnv, type ServerEnv } from '../env';
import { HttpError } from './errors';

export type ChatTurn = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

export type CompanionCompletion = {
  complete(messages: ChatTurn[]): Promise<string>;
};

let completionOverride: CompanionCompletion | undefined;

export function setCompanionCompletionForTests(next: CompanionCompletion | undefined) {
  completionOverride = next;
}

export function companionLlmReady(env: ServerEnv = readEnv()) {
  return Boolean(env.companionLlmApiKey && env.companionLlmBaseUrl && env.companionLlmModel);
}

export function companionCompletion(env: ServerEnv = readEnv()): CompanionCompletion | null {
  if (!companionLlmReady(env)) return null;
  if (completionOverride) return completionOverride;
  return openAiCompatibleCompletion(env);
}

function completionsUrl(baseUrl: string) {
  const trimmed = baseUrl.replace(/\/$/, '');
  if (trimmed.endsWith('/chat/completions')) return trimmed;
  return `${trimmed}/chat/completions`;
}

function openAiCompatibleCompletion(env: ServerEnv): CompanionCompletion {
  return {
    async complete(messages) {
      let response: Response;
      try {
        response = await fetch(completionsUrl(env.companionLlmBaseUrl), {
          method: 'POST',
          headers: {
            authorization: `Bearer ${env.companionLlmApiKey}`,
            'content-type': 'application/json',
            accept: 'application/json',
          },
          body: JSON.stringify({
            model: env.companionLlmModel,
            messages,
            response_format: { type: 'json_object' },
          }),
          signal: AbortSignal.timeout(15_000),
        });
      } catch {
        throw new HttpError(502, 'companion_unavailable', 'The companion model did not answer.');
      }
      if (!response.ok) {
        throw new HttpError(502, 'companion_unavailable', 'The companion model did not answer.');
      }
      const payload = (await response.json().catch(() => null)) as {
        choices?: Array<{ message?: { content?: unknown } }>;
      } | null;
      const content = payload?.choices?.[0]?.message?.content;
      if (typeof content !== 'string' || !content.trim()) {
        throw new HttpError(502, 'companion_unavailable', 'The companion model did not answer.');
      }
      return content;
    },
  };
}
