/**
 * "Yeti": an original animated mascot for the login pages. It breathes, waves, blinks, follows the
 * pointer with its eyes, covers its eyes while a password is typed, peeks when the password is shown,
 * and shakes its head after a failed attempt. All motion respects the user's reduced-motion setting
 * (MotionConfig in App.tsx).
 */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { motion, useAnimationControls, type MotionValue, useTransform } from 'framer-motion';

export type Mood = 'idle' | 'cover' | 'peek' | 'sad';

interface MascotApi { mood: Mood; setMood: (m: Mood) => void; shake: () => void; shakeKey: number }
const Ctx = createContext<MascotApi>({ mood: 'idle', setMood: () => {}, shake: () => {}, shakeKey: 0 });

export function MascotProvider({ children }: { children: ReactNode }) {
  const [mood, setMood] = useState<Mood>('idle');
  const [shakeKey, setShakeKey] = useState(0);
  return <Ctx.Provider value={{ mood, setMood, shake: () => setShakeKey((k) => k + 1), shakeKey }}>{children}</Ctx.Provider>;
}
export const useMascot = () => useContext(Ctx);

const FUR = '#F3F5F9';
const FUR_SHADE = '#DCE3EE';
const FACE = '#8FB0D6';
const FACE_DARK = '#6E92BD';

export function Yeti({ px, py }: { px: MotionValue<number>; py: MotionValue<number> }) {
  const { mood, shakeKey } = useMascot();
  const head = useAnimationControls();
  const [blink, setBlink] = useState(false);
  const covering = mood === 'cover' || mood === 'peek';

  // eyes follow the pointer (px/py are -1..1 across the card)
  const pupilX = useTransform(px, (v) => v * 5);
  const pupilY = useTransform(py, (v) => v * 4);
  const headTilt = useTransform(px, (v) => v * 4);

  useEffect(() => {
    let t: number;
    const loop = () => {
      t = window.setTimeout(() => { setBlink(true); window.setTimeout(() => setBlink(false), 140); loop(); }, 2600 + Math.random() * 2400);
    };
    loop();
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (shakeKey) void head.start({ rotate: [0, -9, 8, -6, 4, 0], transition: { duration: 0.55 } });
  }, [shakeKey, head]);

  // hands: resting low, or up over the eyes (peek = left hand lowered a little)
  const leftHand = covering ? (mood === 'peek' ? { x: 4, y: 24, rotate: -18 } : { x: 34, y: -118, rotate: -8 }) : { x: 0, y: 0, rotate: 0 };
  // the right hand is the waving arm while idle, so its resting paw only appears when covering
  const rightHand = covering ? { x: -34, y: -118, rotate: 8, opacity: 1 } : { x: 0, y: 0, rotate: 0, opacity: 0 };

  return (
    <motion.svg viewBox="0 0 320 400" preserveAspectRatio="xMidYMax meet" className="h-full w-full overflow-visible" aria-hidden="true"
      animate={{ y: [0, -6, 0] }} transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}>
      {/* body */}
      <g>
        <ellipse cx="160" cy="330" rx="128" ry="110" fill={FUR} />
        {Array.from({ length: 11 }, (_, i) => {
          const a = Math.PI * (0.95 + (i / 10) * 1.1);
          return <circle key={i} cx={160 + Math.cos(a) * 124} cy={330 + Math.sin(a) * 104} r="16" fill={FUR} />;
        })}
        <ellipse cx="160" cy="352" rx="72" ry="66" fill={FUR_SHADE} opacity=".55" />
        {/* orange scarf */}
        <path d="M86 236 C120 262 200 262 234 236 L240 258 C200 286 120 286 80 258 Z" fill="#F7941D" />
        <path d="M196 262 l20 52 l-24 4 l-14 -50 z" fill="#EE6A12" />
      </g>

      {/* waving arm (left of the yeti = viewer's right), hidden while covering */}
      <motion.g style={{ originX: '246px', originY: '262px' }}
        animate={covering ? { rotate: 40, opacity: 0 } : { rotate: [0, -24, 4, -24, 0], opacity: 1 }}
        transition={covering ? { duration: 0.25 } : { duration: 2.4, repeat: Infinity, repeatDelay: 1.6, ease: 'easeInOut' }}>
        <path d="M232 262 C262 236 282 200 286 168" stroke={FUR} strokeWidth="34" strokeLinecap="round" fill="none" />
        <circle cx="288" cy="160" r="22" fill={FUR} />
        <circle cx="288" cy="160" r="12" fill={FACE} opacity=".55" />
      </motion.g>

      {/* head */}
      <motion.g animate={head} style={{ originX: '160px', originY: '200px' }}>
        <motion.g style={{ rotate: headTilt, originX: '160px', originY: '200px' }}>
          <circle cx="160" cy="150" r="92" fill={FUR} />
          {[[-70, -46], [-40, -78], [0, -92], [40, -78], [70, -46]].map(([dx, dy], i) => (
            <circle key={i} cx={160 + dx} cy={150 + dy} r="20" fill={FUR} />
          ))}
          {/* dhaka topi (Nepali cap) */}
          <path d="M104 78 L216 78 L206 40 Q160 28 114 40 Z" fill="#B91C1C" />
          <path d="M108 66 L212 66" stroke="#111827" strokeWidth="6" />
          <path d="M118 52 L202 52" stroke="#F59E0B" strokeWidth="4" strokeDasharray="6 6" />
          <path d="M104 78 L216 78" stroke="#7F1D1D" strokeWidth="5" strokeLinecap="round" />
          {/* face */}
          <ellipse cx="160" cy="166" rx="66" ry="56" fill={FACE} />
          <ellipse cx="160" cy="190" rx="40" ry="26" fill={FACE_DARK} opacity=".35" />
          {/* eyes */}
          {[132, 188].map((cx) => (
            <g key={cx}>
              <motion.ellipse cx={cx} cy="156" rx="15" ry="17" fill="#fff"
                animate={{ scaleY: blink ? 0.1 : 1 }} transition={{ duration: 0.08 }} style={{ originX: `${cx}px`, originY: '156px' }} />
              {!blink && (
                <motion.g style={{ x: pupilX, y: pupilY }}>
                  <circle cx={cx} cy="158" r="7" fill="#1F2937" />
                  <circle cx={cx + 2.5} cy="155" r="2.2" fill="#fff" />
                </motion.g>
              )}
            </g>
          ))}
          {/* brows */}
          <motion.path d="M116 132 Q132 124 146 132" stroke="#4B6A93" strokeWidth="4" strokeLinecap="round" fill="none"
            animate={{ y: mood === 'sad' ? 4 : 0 }} />
          <motion.path d="M174 132 Q188 124 204 132" stroke="#4B6A93" strokeWidth="4" strokeLinecap="round" fill="none"
            animate={{ y: mood === 'sad' ? 4 : 0 }} />
          {/* nose + mouth */}
          <ellipse cx="160" cy="180" rx="9" ry="6" fill="#36507A" />
          <motion.path stroke="#36507A" strokeWidth="4" strokeLinecap="round" fill="none"
            animate={{ d: mood === 'sad' ? 'M144 204 Q160 196 176 204' : 'M140 196 Q160 214 180 196' }} />
          {mood !== 'sad' && <path d="M152 204 Q160 212 168 204 Z" fill="#E86A7A" />}
          {/* cheeks */}
          <circle cx="114" cy="186" r="9" fill="#F9A8B8" opacity=".55" />
          <circle cx="206" cy="186" r="9" fill="#F9A8B8" opacity=".55" />
        </motion.g>
      </motion.g>

      {/* hands that cover the eyes */}
      <motion.g animate={leftHand} transition={{ type: 'spring', stiffness: 260, damping: 20 }}>
        <ellipse cx="98" cy="282" rx="34" ry="30" fill={FUR} />
        <ellipse cx="98" cy="286" rx="18" ry="14" fill={FACE} opacity=".5" />
      </motion.g>
      <motion.g animate={rightHand} transition={{ type: 'spring', stiffness: 260, damping: 20, delay: covering ? 0.05 : 0 }}>
        <ellipse cx="222" cy="282" rx="34" ry="30" fill={FUR} />
        <ellipse cx="222" cy="286" rx="18" ry="14" fill={FACE} opacity=".5" />
      </motion.g>
    </motion.svg>
  );
}
