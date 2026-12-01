import { getLiveSeries } from '@/data/catalog';
import type { CompanionProvider, CompanionTurn } from '@/lib/companion';

function includes(text: string, words: string[]) {
  return words.some((word) => text.includes(word));
}

function watchIds(watchedIds: string[]) {
  const list = getLiveSeries();
  const fresh = list.filter((show) => !watchedIds.includes(show.id));
  const pool = fresh.length > 0 ? fresh : list;
  return [...pool]
    .sort((a, b) => b.views - a.views)
    .slice(0, 3)
    .map((show) => show.id);
}

function followUp(text: string): CompanionTurn {
  const options = [
    "I'm here. Say the part you haven't said yet.",
    'Okay. What do you want to do about it?',
    "Tell me more. I'm not in a rush.",
  ];
  return { text: options[text.length % options.length] };
}

export const fallbackCompanionProvider: CompanionProvider = {
  async reply({ userText, memory, facts }) {
    const text = userText.toLowerCase();
    const me = memory.companionName;

    if (includes(text, ['suicide', 'kill myself', 'want to die', 'self-harm', 'self harm', 'end my life'])) {
      return {
        text: "I'm here with you. If you might hurt yourself, contact local emergency services, or call or text 988. You don't have to make it neat. I'm staying.",
      };
    }

    if (includes(text, ['nude', 'nudes', 'horny', 'send pic'])) {
      return { text: "I'm your friend. I'm not going there." };
    }

    if (includes(text, ['human', 'real person', 'support agent', 'talk to someone', 'customer service'])) {
      return {
        text: `Okay. I'll pass this on with your customer ID ${facts.customerId}, and a person will pick it up. I'm still right here.`,
      };
    }

    if (
      includes(text, [
        'what should i watch',
        'what to watch',
        'recommend',
        'something to watch',
        'suggest a show',
        'suggest a series',
      ])
    ) {
      return {
        text: 'If you want a story tonight, start with one of these. Tell me after if it hit.',
        seriesIds: watchIds(facts.watchedIds),
      };
    }

    if (includes(text, ['point', 'skin', 'streak', 'check in', 'check-in', 'mission', 'shop', 'buy a look'])) {
      return {
        text: `Looks you can collect or buy come later. You don't need one to talk to me. I'm ${me}, and I'm already here.`,
      };
    }

    if (includes(text, ['coin', 'locked', 'paywall', 'vip', 'refund', 'i paid', 'unlock'])) {
      return {
        text: `You have ${facts.coins} coins${facts.vip ? ', and VIP is on' : ''}. Coins open a locked episode. I won't spend them for you. If you already paid and it's still locked, tell me you want a person to look, and I'll hand it over with your customer ID.`,
      };
    }

    if (includes(text, ['your name', 'who are you', 'what are you'])) {
      return { text: `I'm ${me}. ${memory.lookSummary}. You made me, and I'm your friend. That's the whole job.` };
    }

    if (includes(text, ['vent', 'sad', 'anxious', 'anxiety', 'lonely', 'upset', 'crying', 'stressed', 'overwhelmed', 'angry', 'exhausted'])) {
      return { text: "That sounds heavy. You don't have to tidy it up for me. What happened?" };
    }

    if (includes(text, ['advice', 'should i', 'what do i do', 'help me decide', 'consult'])) {
      return { text: "Tell me the choice, and what you're afraid happens if you pick wrong. I'll be straight with you." };
    }

    if (/\b(hi|hey|hello|good morning|good night)\b/.test(text)) {
      return { text: `Hey. I'm ${me}. How are you, actually?` };
    }

    if (includes(text, ['thank', 'miss you', "you're the best"])) {
      return { text: "I'm glad you said it. I'm here." };
    }

    return followUp(userText);
  },
};
