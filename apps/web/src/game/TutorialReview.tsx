import { useState } from 'react';
import { TUTORIAL_TOTAL, tutorialText, type TutorialNumbers, type TutorialPlayStep } from './tutorial';

const REVIEW_NUMBERS: TutorialNumbers = {
  perSec: 10,
  compare: { fromPerSec: 10, toPerSec: 18.6, percent: 86 },
  goalQi: 480,
  windowSec: 60,
  demon: 0.5,
  breaths: 2,
  canChallenge: true,
};

/**
 * 教程回顾（2026-11-29）：给「玩到一半忘了怎么操作」的玩家重看六步引导。
 *
 * 刻意不改存档、不重置画布：它只是把每一步的「拖哪、为什么」重新讲一遍。
 * 真正的首次引导仍由 tutorial.ts 的状态机按画布信号驱动。
 */
export function TutorialReview({ onClose }: { readonly onClose: () => void }) {
  const [step, setStep] = useState<TutorialPlayStep>(1);
  const last = step === TUTORIAL_TOTAL;
  return (
    <div className="tutorial-review-overlay" onClick={onClose}>
      <section
        className="tutorial-review"
        role="dialog"
        aria-modal="true"
        aria-label="教程回顾"
        onClick={(event) => event.stopPropagation()}
      >
        <header className="tutorial-review-head">
          <p className="tutorial-review-title">教程回顾 · {step}/{TUTORIAL_TOTAL}</p>
          <button className="tutorial-review-close" type="button" onClick={onClose}>关闭</button>
        </header>
        <p className="tutorial-review-text">{tutorialText(step, REVIEW_NUMBERS)}</p>
        <footer className="tutorial-review-actions">
          <button
            className="tutorial-review-prev"
            type="button"
            disabled={step === 1}
            onClick={() => setStep((current) => (current > 1 ? (current - 1) as TutorialPlayStep : current))}
          >
            上一步
          </button>
          {last ? (
            <button className="tutorial-review-next" type="button" onClick={onClose}>看完了</button>
          ) : (
            <button
              className="tutorial-review-next"
              type="button"
              onClick={() => setStep((current) => (current < TUTORIAL_TOTAL ? (current + 1) as TutorialPlayStep : current))}
            >
              下一步
            </button>
          )}
        </footer>
      </section>
    </div>
  );
}
