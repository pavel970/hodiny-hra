// Uložený stav hry. Úložiště se předává zvenku (v prohlížeči localStorage).

const KEY = 'hodiny-hra-v1';
const MAX_LEVEL = 7;
const fresh = () => ({ stars: 0, unlocked: 1 });

export function loadState(storage) {
  try {
    const data = JSON.parse(storage.getItem(KEY));
    const ok = data
      && Number.isInteger(data.stars) && data.stars >= 0
      && Number.isInteger(data.unlocked) && data.unlocked >= 1 && data.unlocked <= MAX_LEVEL;
    return ok ? { stars: data.stars, unlocked: data.unlocked } : fresh();
  } catch {
    return fresh();
  }
}

export function saveState(storage, state) {
  try {
    storage.setItem(KEY, JSON.stringify({ stars: state.stars, unlocked: state.unlocked }));
  } catch {
    // plné nebo zakázané úložiště: hra běží dál, jen si postup nezapamatuje
  }
}

// Hvězdičky se připisují hned po každé odpovědi, aby se neztratily odchodem z kola.
export function addStars(state, count) {
  return { ...state, stars: state.stars + Math.max(0, count) };
}

export function unlockNext(state, levelId, round) {
  const passed = round.firstTry >= 4;
  return {
    ...state,
    unlocked: passed ? Math.max(state.unlocked, Math.min(levelId + 1, MAX_LEVEL)) : state.unlocked,
  };
}
