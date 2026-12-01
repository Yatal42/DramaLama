import type { CompanionFacts, CompanionProvider, CompanionRequest } from '@/lib/companion';

function aboutAccount(text: string) {
  return /coin|locked|paywall|vip|refund|unlock|purchase|wallet|point|skin|customer id/i.test(text);
}

function asText(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

export function createHttpCompanionProvider(
  url: string,
  auth: { bearer?: string; session?: () => Promise<string | null> } = {},
): CompanionProvider {
  return {
    async reply(input) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 20000);
      try {
        const headers: Record<string, string> = { 'Content-Type': 'application/json', Accept: 'application/json' };
        const bearer = auth.bearer?.trim();
        if (bearer) headers.Authorization = `Bearer ${bearer}`;
        else if (auth.session) {
          const token = await auth.session();
          if (token) headers.Authorization = `Bearer ${token}`;
        }
        const facts: CompanionFacts | undefined = aboutAccount(input.userText) ? input.facts : undefined;
        const response = await fetch(url, {
          method: 'POST',
          headers,
          signal: controller.signal,
          body: JSON.stringify(requestBody(input, facts)),
        });
        if (!response.ok) throw new Error('companion request failed');
        const body = (await response.json()) as { text?: unknown; seriesIds?: unknown };
        const text = asText(body.text);
        if (!text) throw new Error('empty companion reply');
        const seriesIds = Array.isArray(body.seriesIds)
          ? body.seriesIds.filter((id): id is string => typeof id === 'string' && id.length > 0).slice(0, 3)
          : undefined;
        return { text, seriesIds };
      } finally {
        clearTimeout(timer);
      }
    },
  };
}

function requestBody(input: CompanionRequest, facts: CompanionFacts | undefined) {
  return {
    memory: input.memory,
    facts,
    messages: input.history.slice(-24).map((item) => ({ role: item.role, text: item.text })),
  };
}
