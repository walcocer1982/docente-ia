// NOTE: This module now delegates decision logic to the canonical engine runner.
// It preserves the public API and maps runner decisions to UI/LLM-friendly actions.

import { decideNextAction as decideFromRunner } from '@/engine/runner';

export type TransitionAction = 'ask' | 'hint' | 'ask_simple' | 'ask_options' | 'explain' | 'ok';

export function decideNextAction(params: {
  lastAction?: TransitionAction;
  classKind?: 'ACCEPT' | 'PARTIAL' | 'HINT' | 'REFOCUS';
  attempts: number;
  noSeCount: number;
  momentKind?: string;
}): { nextAction: TransitionAction; resetNoSe?: boolean } {
  const { lastAction, classKind, attempts, noSeCount, momentKind } = params;

  // Short-circuit: ACCEPT maps to 'ok' for UI
  if (classKind === 'ACCEPT') return { nextAction: 'ok', resetNoSe: true };

  // Map flow lastAction → runner lastAction vocabulary
  const mapLastToRunner = (la?: TransitionAction): 'reask' | 'hint' | 'explain' | 'options' => {
    switch (la) {
      case 'hint': return 'hint';
      case 'ask_options': return 'options';
      case 'explain': return 'explain';
      case 'ask':
      case 'ask_simple':
      default:
        return 'reask';
    }
  };

  const runnerDecision = decideFromRunner({
    lastAction: mapLastToRunner(lastAction),
    noSeCount: Number(noSeCount || 0),
    attempts: Number(attempts || 0),
    momentKind
  });

  // Map runner → flow TransitionAction
  const mapRunnerToFlow = (d: 'reask' | 'hint' | 'explain' | 'options' | 'force_advance'): TransitionAction => {
    if (d === 'hint') return 'hint';
    if (d === 'options') return 'ask_options';
    if (d === 'explain') return 'explain';
    if (d === 'force_advance') return 'explain'; // closest available action in this API
    // 'reask' → decide between 'ask' and 'ask_simple'
    return (lastAction === 'hint' || lastAction === 'ask_simple') ? 'ask_simple' : 'ask';
  };

  return { nextAction: mapRunnerToFlow(runnerDecision) };
}


