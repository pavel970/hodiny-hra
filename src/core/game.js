// Pravidla jednoho kola. Čisté funkce: answer vrací nový stav, vstup nemění.
//
// phase 'first'  – první pokus (2 hvězdičky)
// phase 'second' – druhý pokus (1 hvězdička)
// phase 'repeat' – hra řekla odpověď, dítě ji opakuje (1 hvězdička)

export function createRound(questions) {
  return { questions, index: 0, phase: 'first', stars: 0, firstTry: 0, done: false };
}

export function currentQuestion(round) {
  return round.done ? null : round.questions[round.index];
}

function advance(round, starsWon, firstTry) {
  const index = round.index + 1;
  return {
    ...round,
    index,
    phase: 'first',
    stars: round.stars + starsWon,
    firstTry: round.firstTry + (firstTry ? 1 : 0),
    done: index >= round.questions.length,
  };
}

export function answer(round, outcome) {
  if (round.done || outcome === 'unclear') return { round, event: 'again', starsWon: 0 };

  const right = outcome === 'correct' || outcome === 'parent';
  if (right) {
    const starsWon = round.phase === 'first' ? 2 : 1;
    return { round: advance(round, starsWon, round.phase === 'first'), event: 'correct', starsWon };
  }
  if (round.phase === 'first') return { round: { ...round, phase: 'second' }, event: 'retry', starsWon: 0 };
  if (round.phase === 'second') return { round: { ...round, phase: 'repeat' }, event: 'reveal', starsWon: 0 };
  return { round: advance(round, 0, false), event: 'skip', starsWon: 0 };
}

export function roundPassed(round) {
  return round.firstTry >= 4;
}
