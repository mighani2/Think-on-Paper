import { useEffect, useState, useRef } from 'react';

type Mood = 'idle' | 'thinking' | 'talking' | 'looking-left' | 'looking-right';

interface AdvisorAvatarProps {
  persona: string;
  isLoading?: boolean;
  size?: number;
}

// Each persona gets a distinct color palette and accessory
const PERSONA_STYLES: Record<string, {
  skinTone: string;
  hairColor: string;
  accessory: 'glasses' | 'monocle' | 'none' | 'horns';
  hairStyle: 'short' | 'slick' | 'spiky' | 'long' | 'none';
  accentColor: string;
}> = {
  'Solution Architect': {
    skinTone: '#fcd5b8',
    hairColor: '#5b4a3f',
    accessory: 'glasses',
    hairStyle: 'short',
    accentColor: '#6366f1',
  },
  "Devil's Advocate": {
    skinTone: '#e8c9a0',
    hairColor: '#8b2500',
    accessory: 'none',
    hairStyle: 'short',
    accentColor: '#ef4444',
  },
  'McKinsey Consultant': {
    skinTone: '#c8956c',
    hairColor: '#1a1a2e',
    accessory: 'none',
    hairStyle: 'long',
    accentColor: '#0ea5e9',
  },
  'SaaS GTM Engineer': {
    skinTone: '#fcd5b8',
    hairColor: '#d97706',
    accessory: 'glasses',
    hairStyle: 'spiky',
    accentColor: '#10b981',
  },
};

const DEFAULT_STYLE = {
  skinTone: '#fcd5b8',
  hairColor: '#6b7280',
  accessory: 'none' as const,
  hairStyle: 'short' as const,
  accentColor: '#8b5cf6',
};

export function AdvisorAvatar({ persona, isLoading, size = 80 }: AdvisorAvatarProps) {
  const [mood, setMood] = useState<Mood>('idle');
  const timerRef = useRef<ReturnType<typeof setTimeout>>();
  const style = PERSONA_STYLES[persona] || DEFAULT_STYLE;

  // Random idle gestures
  useEffect(() => {
    if (isLoading) {
      setMood('thinking');
      return;
    }

    const randomGesture = () => {
      const gestures: Mood[] = ['idle', 'looking-left', 'looking-right', 'idle', 'idle'];
      const next = gestures[Math.floor(Math.random() * gestures.length)];
      setMood(next);
      timerRef.current = setTimeout(randomGesture, 2000 + Math.random() * 4000);
    };

    timerRef.current = setTimeout(randomGesture, 3000 + Math.random() * 2000);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [isLoading]);

  // Eye position based on mood
  const eyeOffsetX = mood === 'looking-left' ? -2 : mood === 'looking-right' ? 2 : 0;
  const eyeOffsetY = mood === 'thinking' ? -1 : 0;

  // Blink animation is CSS-driven
  const blinkId = `blink-${persona.replace(/\s/g, '')}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="select-none"
    >
      <defs>
        {/* Blink animation */}
        <style>{`
          @keyframes ${blinkId} {
            0%, 92%, 100% { transform: scaleY(1); }
            95% { transform: scaleY(0.1); }
          }
          .${blinkId}-eye {
            animation: ${blinkId} ${3 + Math.random() * 2}s ease-in-out infinite;
            transform-origin: center;
          }
          @keyframes advisor-breathe {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-0.5px); }
          }
          .advisor-body {
            animation: advisor-breathe 3s ease-in-out infinite;
          }
        `}</style>
      </defs>

      <g className="advisor-body">
        {/* Head shape */}
        <ellipse cx="40" cy="38" rx="22" ry="24" fill={style.skinTone} />

        {/* Hair */}
        {style.hairStyle === 'short' && (
          <path
            d="M18 32 Q18 14 40 14 Q62 14 62 32"
            fill={style.hairColor}
          />
        )}
        {style.hairStyle === 'slick' && (
          <path
            d="M16 34 Q16 12 40 12 Q64 12 64 34 L62 28 Q60 16 40 16 Q20 16 18 28 Z"
            fill={style.hairColor}
          />
        )}
        {style.hairStyle === 'spiky' && (
          <>
            <path d="M18 32 Q18 14 40 14 Q62 14 62 32" fill={style.hairColor} />
            <path d="M24 18 Q26 12 30 16" fill={style.hairColor} />
            <path d="M34 15 Q37 10 40 14" fill={style.hairColor} />
            <path d="M46 15 Q49 10 52 16" fill={style.hairColor} />
          </>
        )}
        {style.hairStyle === 'long' && (
          <>
            {/* Top of hair */}
            <path d="M16 34 Q16 12 40 12 Q64 12 64 34" fill={style.hairColor} />
            {/* Left flowing hair */}
            <path d="M16 34 Q14 42 13 52 Q12 60 16 64 Q18 58 18 48 L18 34 Z" fill={style.hairColor} />
            {/* Right flowing hair */}
            <path d="M64 34 Q66 42 67 52 Q68 60 64 64 Q62 58 62 48 L62 34 Z" fill={style.hairColor} />
            {/* Subtle parting highlight */}
            <path d="M38 13 Q40 12 42 13" stroke={style.hairColor} strokeWidth="0.5" fill="none" opacity="0.3" />
          </>
        )}

        {/* Horns for Devil's Advocate */}
        {style.accessory === 'horns' && (
          <>
            <path d="M22 20 Q18 6 14 10 Q16 16 20 22" fill="#dc2626" stroke="#b91c1c" strokeWidth="0.5" />
            <path d="M58 20 Q62 6 66 10 Q64 16 60 22" fill="#dc2626" stroke="#b91c1c" strokeWidth="0.5" />
          </>
        )}

        {/* Ears */}
        <ellipse cx="18" cy="38" rx="4" ry="5" fill={style.skinTone} />
        <ellipse cx="62" cy="38" rx="4" ry="5" fill={style.skinTone} />

        {/* Eyes */}
        <g className={`${blinkId}-eye`}>
          {/* Left eye white */}
          <ellipse cx="32" cy="36" rx="5.5" ry="4.5" fill="white" />
          {/* Left pupil */}
          <circle cx={32 + eyeOffsetX} cy={36 + eyeOffsetY} r="2.5" fill="#1e293b" />
          <circle cx={33 + eyeOffsetX} cy={35 + eyeOffsetY} r="0.8" fill="white" />

          {/* Right eye white */}
          <ellipse cx="48" cy="36" rx="5.5" ry="4.5" fill="white" />
          {/* Right pupil */}
          <circle cx={48 + eyeOffsetX} cy={36 + eyeOffsetY} r="2.5" fill="#1e293b" />
          <circle cx={49 + eyeOffsetX} cy={35 + eyeOffsetY} r="0.8" fill="white" />

          {/* Eyelashes for long hair styles */}
          {style.hairStyle === 'long' && (
            <>
              <path d="M26.5 34 Q28 32 30 33" stroke="#1e293b" strokeWidth="0.8" fill="none" />
              <path d="M37 34 Q35 32 33 33" stroke="#1e293b" strokeWidth="0.8" fill="none" />
              <path d="M42.5 34 Q44 32 46 33" stroke="#1e293b" strokeWidth="0.8" fill="none" />
              <path d="M53 34 Q51 32 49 33" stroke="#1e293b" strokeWidth="0.8" fill="none" />
            </>
          )}
        </g>

        {/* Eyebrows */}
        <path
          d={mood === 'thinking'
            ? 'M27 29 Q32 26 37 29'  // raised/curious
            : 'M27 30 Q32 28 37 30'  // neutral
          }
          stroke={style.hairColor}
          strokeWidth={style.hairStyle === 'long' ? '1' : '1.5'}
          strokeLinecap="round"
          fill="none"
          style={{ transition: 'd 0.3s ease' }}
        />
        <path
          d={mood === 'thinking'
            ? 'M43 29 Q48 26 53 29'
            : 'M43 30 Q48 28 53 30'
          }
          stroke={style.hairColor}
          strokeWidth={style.hairStyle === 'long' ? '1' : '1.5'}
          strokeLinecap="round"
          fill="none"
          style={{ transition: 'd 0.3s ease' }}
        />

        {/* Nose */}
        <path d="M40 40 Q38 44 40 45 Q42 44 40 40" fill="none" stroke={style.skinTone} strokeWidth="0.8" opacity="0.5" />

        {/* Mouth */}
        {mood === 'thinking' ? (
          // Slight "hmm" expression
          <path d="M35 50 Q40 49 45 50" stroke="#c4846c" strokeWidth="1.5" strokeLinecap="round" fill="none" />
        ) : mood === 'talking' ? (
          // Open mouth
          <ellipse cx="40" cy="50" rx="4" ry="2.5" fill="#c4846c" />
        ) : (
          // Gentle smile
          <path d="M34 49 Q40 54 46 49" stroke="#c4846c" strokeWidth="1.5" strokeLinecap="round" fill="none" />
        )}

        {/* Glasses */}
        {style.accessory === 'glasses' && (
          <>
            <circle cx="32" cy="36" r="7.5" fill="none" stroke={style.accentColor} strokeWidth="1.5" opacity="0.7" />
            <circle cx="48" cy="36" r="7.5" fill="none" stroke={style.accentColor} strokeWidth="1.5" opacity="0.7" />
            <path d="M39.5 36 L40.5 36" stroke={style.accentColor} strokeWidth="1.5" opacity="0.7" />
            <path d="M24.5 35 L18 33" stroke={style.accentColor} strokeWidth="1" opacity="0.5" />
            <path d="M55.5 35 L62 33" stroke={style.accentColor} strokeWidth="1" opacity="0.5" />
          </>
        )}

        {/* Monocle */}
        {style.accessory === 'monocle' && (
          <>
            <circle cx="48" cy="36" r="7.5" fill="none" stroke="#d4af37" strokeWidth="1.5" />
            <path d="M48 43.5 L48 55" stroke="#d4af37" strokeWidth="0.8" />
          </>
        )}

        {/* Subtle body/collar hint at bottom */}
        <path
          d="M24 58 Q24 64 40 66 Q56 64 56 58"
          fill={style.accentColor}
          opacity="0.15"
        />
        <path
          d="M28 58 Q40 62 52 58"
          stroke={style.accentColor}
          strokeWidth="1"
          opacity="0.3"
          fill="none"
        />

        {/* Thinking dots when loading */}
        {isLoading && (
          <>
            <circle cx="64" cy="16" r="2" fill={style.accentColor} opacity="0.6">
              <animate attributeName="opacity" values="0.3;0.8;0.3" dur="1.5s" repeatCount="indefinite" />
            </circle>
            <circle cx="70" cy="10" r="2.5" fill={style.accentColor} opacity="0.5">
              <animate attributeName="opacity" values="0.3;0.8;0.3" dur="1.5s" begin="0.3s" repeatCount="indefinite" />
            </circle>
            <circle cx="74" cy="3" r="3" fill={style.accentColor} opacity="0.4">
              <animate attributeName="opacity" values="0.3;0.8;0.3" dur="1.5s" begin="0.6s" repeatCount="indefinite" />
            </circle>
          </>
        )}
      </g>
    </svg>
  );
}
