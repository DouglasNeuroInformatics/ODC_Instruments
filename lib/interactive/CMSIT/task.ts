import {
  COLORS,
  FEEDBACK_DURATION_MS,
  MAX_FONT_SIZE_RATIO,
  MIN_FONT_SIZE_FRACTION,
  POSITIONS,
  PRACTICE_DURATION_MS,
  RESPONSE_KEYS,
  TEST_DURATION_MS
} from './constants.ts';
import { strings } from './strings.ts';

import type { CMSITData, Color, Position, ResponseDevice, Trial } from './schema.ts';

type Block = Trial['block'];

type StimulusNumber = {
  color: Color;
  digit: number;
  /** Font size in CSS pixels */
  size: number;
};

type Stimulus = {
  maxFontSize: number;
  numbers: { [K in Position]: StimulusNumber };
  targetPosition: Position;
};

/** A trial awaiting a response; its onset is null until the frame that draws it */
type PendingTrial = {
  onset: null | number;
  stimulus: Stimulus;
};

type TaskView = {
  feedback: HTMLElement;
  header: HTMLElement;
  hint: HTMLElement;
  slots: { [K in Position]: HTMLElement };
  stimuli: HTMLElement;
};

/**
 * Input to a screen is ignored for this long after it appears, so that a tap meant for what was on
 * screen before (or the click the browser sends after it) cannot dismiss it unread.
 */
const SCREEN_INPUT_DELAY_MS = 1000;

/** How long a reminder of how to respond stays on screen after the wrong kind of input */
const HINT_DURATION_MS = 2500;

function createElement<K extends keyof HTMLElementTagNameMap>(tagName: K, className?: string, text?: string) {
  const element = document.createElement(tagName);
  if (className) {
    element.className = className;
  }
  if (text) {
    element.textContent = text;
  }
  return element;
}

function randomInt(min: number, max: number) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

/** When the event happened, on the clock of `performance.now()` and `requestAnimationFrame` */
function getEventTime(event: Event) {
  const now = performance.now();
  // A browser that does not give events a high-resolution timestamp counts from the epoch instead
  return event.timeStamp > 0 && event.timeStamp <= now ? event.timeStamp : now;
}

function isSpace(event: KeyboardEvent) {
  return event.code === 'Space' || event.key === ' ';
}

function isTouch(event: PointerEvent) {
  return event.pointerType === 'touch' || event.pointerType === 'pen';
}

/**
 * As in the source app: one digit from 1 to 9 appears twice and a different one once, in a random
 * position, and each of the three gets a random color and a random size.
 */
function createStimulus(): Stimulus {
  const same = randomInt(1, 9);
  let odd = randomInt(1, 9);
  while (odd === same) {
    odd = randomInt(1, 9);
  }
  const targetPosition = POSITIONS[randomInt(0, 2)]!;
  const maxFontSize = MAX_FONT_SIZE_RATIO * Math.min(window.innerWidth, window.innerHeight);
  const minFontSize = maxFontSize * MIN_FONT_SIZE_FRACTION;
  const createNumber = (position: Position): StimulusNumber => ({
    color: COLORS[randomInt(0, COLORS.length - 1)]!,
    digit: position === targetPosition ? odd : same,
    size: Math.round((minFontSize + Math.random() * (maxFontSize - minFontSize)) * 10) / 10
  });
  return {
    maxFontSize,
    numbers: { left: createNumber('left'), middle: createNumber('middle'), right: createNumber('right') },
    targetPosition
  };
}

function createKeyMap() {
  const keyMap = createElement('div', 'cmsit-keys');
  for (const position of POSITIONS) {
    const item = createElement('div', 'cmsit-key');
    item.append(
      createElement('kbd', 'cmsit-keycap', RESPONSE_KEYS[position].symbol),
      createElement('span', undefined, strings.keys[position])
    );
    keyMap.append(item);
  }
  return keyMap;
}

/** Shows the screen in which the participant picks the keyboard or the touchscreen */
function chooseResponseDevice(root: HTMLElement): Promise<ResponseDevice> {
  return new Promise((resolve) => {
    const error = createElement('p', 'cmsit-error');
    const options = createElement('ul', 'cmsit-options');
    options.append(
      createElement('li', undefined, strings.chooseDevice.keyboard),
      createElement('li', undefined, strings.chooseDevice.touch)
    );
    const screen = createElement('div', 'cmsit-screen');
    screen.append(
      createElement('h1', 'cmsit-title', strings.chooseDevice.title),
      createElement('p', undefined, strings.chooseDevice.question),
      options,
      error
    );
    root.replaceChildren(screen);

    function choose(device: ResponseDevice) {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
      resolve(device);
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (!isSpace(event)) {
        return;
      }
      event.preventDefault();
      if (!event.repeat) {
        choose('keyboard');
      }
    }

    function handlePointerDown(event: PointerEvent) {
      if (isTouch(event)) {
        event.preventDefault();
        choose('touch');
      } else {
        error.textContent = strings.chooseDevice.mouseRejected;
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);
  });
}

/** Shows a screen of text, which the space bar or a button dismisses depending on the device */
function showScreen(
  root: HTMLElement,
  device: ResponseDevice,
  content: HTMLElement[],
  prompt: { button: string; key: string }
): Promise<void> {
  return new Promise((resolve) => {
    const screen = createElement('div', 'cmsit-screen');
    screen.append(...content);
    const shownAt = performance.now();
    const isReady = (event: Event) => getEventTime(event) - shownAt >= SCREEN_INPUT_DELAY_MS;

    if (device === 'keyboard') {
      screen.append(createElement('p', 'cmsit-prompt', prompt.key));
      const handleKeyDown = (event: KeyboardEvent) => {
        if (!isSpace(event)) {
          return;
        }
        event.preventDefault();
        if (!event.repeat && isReady(event)) {
          document.removeEventListener('keydown', handleKeyDown);
          resolve();
        }
      };
      document.addEventListener('keydown', handleKeyDown);
    } else {
      const button = createElement('button', 'cmsit-button', prompt.button);
      button.type = 'button';
      button.addEventListener('click', (event) => {
        if (isReady(event)) {
          resolve();
        }
      });
      screen.append(button);
    }

    root.replaceChildren(screen);
  });
}

function createTaskView(root: HTMLElement): TaskView {
  const slots = {
    left: createElement('div', 'cmsit-slot'),
    middle: createElement('div', 'cmsit-slot'),
    right: createElement('div', 'cmsit-slot')
  };
  const stimuli = createElement('div', 'cmsit-stimuli');
  stimuli.append(slots.left, slots.middle, slots.right);
  const feedback = createElement('p', 'cmsit-feedback');
  const stage = createElement('div', 'cmsit-stage');
  stage.append(stimuli, feedback);
  const header = createElement('p', 'cmsit-header');
  const hint = createElement('p', 'cmsit-hint');
  const view = createElement('div', 'cmsit-task');
  view.append(header, stage, hint);
  root.replaceChildren(view);
  return { feedback, header, hint, slots, stimuli };
}

function drawStimulus(view: TaskView, stimulus: Stimulus) {
  view.stimuli.style.setProperty('--cmsit-max-font-size', `${stimulus.maxFontSize}px`);
  for (const position of POSITIONS) {
    const { color, digit, size } = stimulus.numbers[position];
    const slot = view.slots[position];
    slot.textContent = String(digit);
    slot.style.color = color;
    slot.style.fontSize = `${size}px`;
  }
  view.feedback.textContent = '';
  view.stimuli.classList.remove('cmsit-hidden');
}

/**
 * Presents trials until the block's time runs out, each one as soon as the last is answered. A trial
 * still unanswered when time runs out is not recorded. Practice trials are followed by feedback.
 */
function runBlock(view: TaskView, device: ResponseDevice, block: Block): Promise<Trial[]> {
  const duration = block === 'practice' ? PRACTICE_DURATION_MS : TEST_DURATION_MS;
  const showFeedback = block === 'practice';

  return new Promise((resolve) => {
    const trials: Trial[] = [];
    let blockStart: null | number = null;
    let deadline = Infinity;
    let current: null | PendingTrial = null;
    let isFinished = false;
    let frameId: number | undefined;
    let deadlineTimeout: ReturnType<typeof setTimeout> | undefined;
    let feedbackTimeout: ReturnType<typeof setTimeout> | undefined;
    let hintTimeout: ReturnType<typeof setTimeout> | undefined;

    function finish() {
      if (isFinished) {
        return;
      }
      isFinished = true;
      if (frameId !== undefined) {
        cancelAnimationFrame(frameId);
      }
      clearTimeout(deadlineTimeout);
      clearTimeout(feedbackTimeout);
      clearTimeout(hintTimeout);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
      resolve(trials);
    }

    function showHint(message: string) {
      view.hint.textContent = message;
      clearTimeout(hintTimeout);
      hintTimeout = setTimeout(() => {
        view.hint.textContent = '';
      }, HINT_DURATION_MS);
    }

    function present() {
      const trial: PendingTrial = { onset: null, stimulus: createStimulus() };
      current = trial;
      view.header.textContent = strings.trial[block](trials.length + 1);
      drawStimulus(view, trial.stimulus);
      // The timestamp is the start of the frame that draws the stimulus
      frameId = requestAnimationFrame((timestamp) => {
        trial.onset = timestamp;
        if (blockStart === null) {
          blockStart = timestamp;
          deadline = timestamp + duration;
          deadlineTimeout = setTimeout(finish, Math.max(0, deadline - performance.now()));
        }
      });
    }

    function respond(response: Position, time: number) {
      // Ignore a response made before the stimulus was drawn
      const onset = current?.onset ?? null;
      if (current === null || onset === null || time < onset) {
        return;
      }
      if (time >= deadline) {
        finish();
        return;
      }
      const { numbers, targetPosition } = current.stimulus;
      const correct = response === targetPosition;
      current = null;
      trials.push({
        block,
        trialNumber: trials.length + 1,
        onset: Math.round(onset - (blockStart ?? onset)),
        combination: POSITIONS.map((position) => numbers[position].digit).join(''),
        targetPosition,
        response,
        correct,
        rt: Math.round(time - onset),
        leftColor: numbers.left.color,
        middleColor: numbers.middle.color,
        rightColor: numbers.right.color,
        leftSize: numbers.left.size,
        middleSize: numbers.middle.size,
        rightSize: numbers.right.size
      });
      if (showFeedback) {
        view.stimuli.classList.add('cmsit-hidden');
        view.feedback.textContent = correct ? strings.trial.correct : strings.trial.incorrect;
        view.feedback.dataset.correct = String(correct);
        feedbackTimeout = setTimeout(present, FEEDBACK_DURATION_MS);
      } else {
        present();
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      const position = POSITIONS.find((position) => RESPONSE_KEYS[position].key === event.key);
      if (!position) {
        return;
      }
      event.preventDefault();
      if (event.repeat) {
        return;
      }
      if (device === 'keyboard') {
        respond(position, getEventTime(event));
      } else {
        showHint(strings.trial.useTouch);
      }
    }

    function handlePointerDown(event: PointerEvent) {
      if (device === 'keyboard') {
        showHint(strings.trial.useKeyboard);
        return;
      }
      if (!isTouch(event)) {
        showHint(strings.trial.useTouch);
        return;
      }
      const position = POSITIONS.find((position) => view.slots[position].contains(event.target as Node));
      if (position) {
        event.preventDefault();
        respond(position, getEventTime(event));
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);
    present();
  });
}

export async function render(done: (data: CMSITData) => void) {
  const root = createElement('main', 'cmsit');
  document.body.append(root);
  // Long presses on a touchscreen would otherwise open a menu
  document.addEventListener('contextmenu', (event) => event.preventDefault());
  // Take focus so that key presses reach the task without a click in it first
  window.focus();

  const responseDevice = await chooseResponseDevice(root);

  await showScreen(
    root,
    responseDevice,
    [
      createElement('h1', 'cmsit-title', strings.instructions.title),
      createElement('p', undefined, strings.instructions.task),
      createElement(
        'p',
        undefined,
        responseDevice === 'keyboard' ? strings.instructions.keyboard : strings.instructions.touch
      ),
      ...(responseDevice === 'keyboard' ? [createKeyMap()] : []),
      createElement('p', undefined, strings.instructions.practice)
    ],
    { button: strings.instructions.startButton, key: strings.instructions.startKey }
  );
  const practiceTrials = await runBlock(createTaskView(root), responseDevice, 'practice');

  await showScreen(
    root,
    responseDevice,
    [
      createElement('h1', 'cmsit-title', strings.test.title),
      createElement('p', undefined, strings.test.body),
      ...(responseDevice === 'keyboard'
        ? [createElement('p', undefined, strings.test.keyboardReminder), createKeyMap()]
        : [])
    ],
    { button: strings.test.startButton, key: strings.test.startKey }
  );
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;
  const testTrials = await runBlock(createTaskView(root), responseDevice, 'test');

  root.replaceChildren();
  done({
    responseDevice,
    touchSupported: navigator.maxTouchPoints > 0,
    viewportWidth,
    viewportHeight,
    trials: [...practiceTrials, ...testTrials]
  });
}
