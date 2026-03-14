export const ADVISOR_EMOJIS: Record<string, string> = {
  'Solution Architect': '\u{1F3D7}',
  "Devil's Advocate": '\u{1F608}',
  'McKinsey Consultant': '\u{1F4CA}',
  'SaaS GTM Engineer': '\u{1F680}',
};

export function getAdvisorEmoji(name: string): string {
  return ADVISOR_EMOJIS[name] || '\u{1F916}';
}
