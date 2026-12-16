// Interface decision 020 and Battlefield design D42/D59:
// during battle, cycle only explicitly unlocked speeds. This is a QA model only;
// it deliberately does not connect to the real battle clock, engine, or save data.
import { speedCycle } from './convenience-speed-cycle.js';

const MODES = Object.freeze(['manual', 'idle', 'auto']);
const clone = value => structuredClone(value);

export function battleSpeedControl(unlockedSpeeds, initialSpeed, mode, battleContext) {
  if (!MODES.includes(mode)) throw new TypeError('invalid explicit battle mode');
  if (!battleContext || typeof battleContext !== 'object' || Array.isArray(battleContext)) {
    throw new TypeError('explicit battle context object required');
  }

  const suppliedContext = clone(battleContext);
  const speed = speedCycle(unlockedSpeeds, initialSpeed);
  const suppliedUnlocked = speed.snapshot().unlocked;

  function snapshot() {
    return {
      phase: 'battle',
      mode,
      unlockedSpeeds: [...suppliedUnlocked],
      currentSpeed: speed.snapshot().current,
      battleContext: clone(suppliedContext)
    };
  }

  return {
    snapshot,
    cycle() {
      speed.cycle();
      return snapshot();
    }
  };
}

export function mountBattleSpeedControl({ button, output }, unlockedSpeeds, initialSpeed, mode, battleContext) {
  const model = battleSpeedControl(unlockedSpeeds, initialSpeed, mode, battleContext);
  let disposed = false;

  function render() {
    const state = model.snapshot();
    button.textContent = `${state.currentSpeed}×`;
    button.setAttribute('aria-label', `切換倍速，目前 ${state.currentSpeed}×`);
    button.disabled = disposed;
    output.textContent = JSON.stringify(state, null, 2);
  }

  function onClick() {
    if (disposed) return;
    model.cycle();
    render();
  }

  button.addEventListener('click', onClick);
  render();

  return {
    snapshot: model.snapshot,
    dispose() {
      if (disposed) return;
      disposed = true;
      button.removeEventListener('click', onClick);
      render();
    }
  };
}
