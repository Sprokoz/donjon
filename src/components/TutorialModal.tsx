import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Briefcase,
  Coins,
  Compass,
  Play,
  Sparkles,
  Swords,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { HERO_CLASSES, WEAPONS_CATALOG } from '../game/types';
import { soundEngine } from '../game/soundEngine';

interface TutorialModalProps {
  onClose: () => void;
  onLaunchArena: () => void;
}

const PASSIVE_BREAKDOWN: Record<string, string> = {
  ronin:
    'While dashing with a Blade Orb, your slash hitbox extends +18px outward, letting you slice enemies and bosses safely at edge range.',
  phantom:
    'Lowest Dash cooldown (6.5s). Every Dash leaves a Void Decoy behind that detonates after 0.55s, clearing nearby projectiles in a 105px blast.',
  vanguard:
    'Deploys with 125 Max HP (+25 bonus) and starts with an Aegis Shield that blocks 1 hit completely, regenerating automatically every 24 seconds.',
  volt:
    '+18% faster base movement. Whenever you earn a Clean Dodge, an automatic homing Arc Bolt fires at the boss or nearest foe.',
};

const BEGINNER_PILLARS = [
  {
    step: '01',
    title: 'Move & Dash Safely',
    controls: 'WASD / Arrows · SPACE Dash',
    accent: 'text-emerald-300 border-emerald-500/35 bg-emerald-950/15',
    icon: Wind,
    body: 'Steer with WASD / Mobile Stick. Press Dash (SPACE) to pass straight through bullets with brief invulnerability and earn Clean Dodges.',
  },
  {
    step: '02',
    title: 'Grab Your Blade Orb to Attack!',
    controls: 'Walk into Glowing Blade Orb → Hit Enemy',
    accent: 'text-amber-300 border-amber-500/35 bg-amber-950/15',
    icon: Swords,
    body: 'You cannot melee bare-handed! Walk over your glowing Blade Orb on the floor to arm up, then slice through enemies or bosses.',
  },
  {
    step: '03',
    title: 'Use Active Weapon & Class Skills',
    controls: '[E] [Q] [R] [F] Skill Slots',
    accent: 'text-purple-300 border-purple-500/35 bg-purple-950/15',
    icon: Zap,
    body: 'Each Hero Class & Campaign Weapon has up to 4 active skills (heals, shields, ranged shots, finishers). Find Skill Scrolls in dungeons to unlock [Q/R/F]!',
  },
  {
    step: '04',
    title: 'Open Chests [E] & Manage Bag [I]',
    controls: '[E] Open Chest · [I] Bag · [C] Flask',
    accent: 'text-sky-300 border-sky-500/35 bg-sky-950/15',
    icon: Briefcase,
    body: 'Chests never open just by walking over them—stand close and press [E] (or tap the Chest button) to get Coins, Loot, and Skill Scrolls.',
  },
  {
    step: '05',
    title: 'Spend Coins & Earn Souls from Loot',
    controls: 'Dungeon Coins → Shop · Loot → Souls',
    accent: 'text-cyan-300 border-cyan-500/35 bg-cyan-950/15',
    icon: Coins,
    body: 'Spend Coins at Merchant Vex inside dungeons. Keep Loot in your Bag [I] and Extract or Win to convert it into Souls for Cosmetics & Skill VFX!',
  },
  {
    step: '06',
    title: 'Attack Bosses When WEAKENED (2X DMG!)',
    controls: 'Dodge Guarded Phase → Punish Weakened',
    accent: 'text-rose-300 border-rose-500/35 bg-rose-950/15',
    icon: Sparkles,
    body: 'Focus on dodging during boss barrages. When the boss turns bright cyan WEAKENED, rush in with your Blade Orb + Skills for 2X Critical Damage!',
  },
];

export const TutorialModal: React.FC<TutorialModalProps> = ({ onClose, onLaunchArena }) => {
  const [tab, setTab] = useState<'basics' | 'reference'>('basics');

  return (
    <div className="fixed inset-0 z-50 bg-black/88 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-4xl max-h-[90vh] bg-[#0b0d14] border border-white/15 rounded-xl flex flex-col overflow-hidden shadow-2xl">
        {/* Clean Header */}
        <div className="px-5 py-4 bg-black/75 border-b border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="p-2 rounded-lg bg-amber-500/15 text-amber-300 shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="font-souls text-base sm:text-xl font-bold text-stone-100 tracking-wider">
                HOW TO PLAY · BEGINNER&apos;S GUIDE
              </h2>
              <p className="text-xs text-slate-400">
                Learn the essentials in 2 minutes, then try our 7-step interactive Training Arena.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex p-0.5 rounded-lg bg-black/60 border border-white/10">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setTab('basics');
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                  tab === 'basics'
                    ? 'bg-amber-500 text-stone-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Core Basics
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  setTab('reference');
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                  tab === 'reference'
                    ? 'bg-amber-500 text-stone-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Weapons &amp; Classes
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                onClose();
              }}
              className="p-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-slate-300 hover:text-white cursor-pointer"
              aria-label="Close Tutorial"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
          {tab === 'basics' ? (
            <>
              <div className="rounded-xl border border-amber-500/35 bg-amber-950/20 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <Compass className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
                  <div className="text-xs text-slate-200 leading-relaxed">
                    <strong className="text-amber-200">First time playing?</strong> Launch the{' '}
                    <strong className="text-white">7-Step Interactive Arena</strong> below to practice Movement, Dash Dodge, Picking up your Blade Orb, Opening Chests, Bag &amp; Souls, and hitting a Weakened Boss live!
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.unlock();
                    soundEngine.playBoonSelect();
                    onLaunchArena();
                  }}
                  className="px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 font-arcade text-[10px] tracking-wider flex items-center justify-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>PLAY TUTORIAL</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {BEGINNER_PILLARS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.step}
                      className={`rounded-xl border p-4 space-y-2 ${item.accent}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <Icon className="w-4 h-4 shrink-0" />
                          <h3 className="text-sm font-bold text-white truncate">
                            {item.step}. {item.title}
                          </h3>
                        </div>
                      </div>
                      <div className="font-mono-num text-[11px] font-semibold text-amber-200/90">
                        {item.controls}
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">{item.body}</p>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              {/* Campaign Weapons */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-souls text-sm font-bold text-stone-100 tracking-wider">
                    CAMPAIGN WEAPONS (EQUIP 1 MAX IN BAG [I])
                  </h3>
                  <span className="text-xs text-cyan-300">
                    Found in Dungeon Chests &amp; Boss Drops
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
                  {WEAPONS_CATALOG.map((w) => (
                    <div
                      key={w.id}
                      className="bg-black/60 border rounded-lg p-3 space-y-1.5"
                      style={{ borderColor: `${w.accent}55` }}
                    >
                      <div className="font-arcade text-[10px] truncate" style={{ color: w.accent }}>
                        {w.shortTag}
                      </div>
                      <div className="font-mono-num text-[10px] text-white font-semibold truncate">
                        {w.roleLabel}
                      </div>
                      <p className="text-[11px] text-slate-400 leading-snug">{w.skillDesc}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Hero Classes */}
              <div className="space-y-3">
                <h3 className="font-souls text-sm font-bold text-stone-100 tracking-wider">
                  HERO CLASSES &amp; PASSIVES (BOSS RUSH &amp; STARTER FRAMES)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {HERO_CLASSES.map((cls) => (
                    <div
                      key={cls.id}
                      className="bg-black/60 border rounded-lg p-4 space-y-2"
                      style={{ borderColor: `${cls.accent}55` }}
                    >
                      <div className="flex items-center justify-between border-b border-white/10 pb-2">
                        <div>
                          <span className="font-arcade text-xs" style={{ color: cls.accent }}>
                            {cls.name}
                          </span>
                          <span className="text-xs text-slate-400 ml-2">· {cls.role}</span>
                        </div>
                        <span className="font-mono-num text-[11px] text-slate-300 tabular-nums">
                          {100 + cls.bonusHp} HP · {cls.dashCooldown}s Dash
                        </span>
                      </div>
                      <div className="text-xs text-slate-300 leading-relaxed">
                        <span className="text-amber-300 font-semibold">Passive ({cls.passiveName}): </span>
                        {PASSIVE_BREAKDOWN[cls.id]}
                      </div>
                      <div className="text-xs text-slate-300 leading-relaxed">
                        <span className="font-semibold" style={{ color: cls.accent }}>
                          Skill [E] {cls.skillName}:{' '}
                        </span>
                        {cls.skillDesc}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Advanced Boss Teamwork Counters */}
              <div className="bg-black/60 border border-cyan-500/35 rounded-xl p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-souls font-bold text-cyan-300 tracking-wider">
                  <AlertTriangle className="w-4 h-4 text-cyan-400" />
                  <span>HIGH DIFFICULTY &amp; CO-OP BOSS COUNTERS (NIGHTMARE / LOOP 2+)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-300">
                  <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/10">
                    <strong className="text-amber-300 block mb-0.5">Safe Island Meltdown</strong>
                    Stand inside the glowing Safe Circle during floor magma; Tank shields `[E]` block incoming shots for teammates.
                  </div>
                  <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/10">
                    <strong className="text-sky-300 block mb-0.5">Crimson Hunter Mark</strong>
                    Step in front of marked allies with Tank Shield `[E]` or hit the channeling boss with skills to stagger it.
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer CTA */}
        <div className="px-5 py-3.5 bg-black/85 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <span className="text-xs text-slate-400">
            Interactive Tutorial covers Move, Dash, Blade Orb, Skills, Chests/Loot/Souls &amp; Boss Weakened windows.
          </span>
          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => {
                soundEngine.playUiClick();
                onClose();
              }}
              className="px-4 py-2.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-semibold text-slate-300 cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playBoonSelect();
                onLaunchArena();
              }}
              className="flex-1 sm:flex-initial px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-stone-950 font-arcade text-[10px] tracking-wider flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>START 7-STEP TRAINING</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
