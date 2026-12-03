import { PRACTICE_DURATION_MS, TEST_DURATION_MS } from './constants.ts';

import type { Position } from './schema.ts';

const practiceSeconds = PRACTICE_DURATION_MS / 1000;
const testMinutes = TEST_DURATION_MS / 60_000;

/** Everything the participant reads, kept together for translation */
export const strings = {
  chooseDevice: {
    title: 'Before you begin',
    question: 'How will you respond in this task?',
    keyboard: 'On a computer, press the space bar to respond with the keyboard.',
    touch: 'On a tablet or phone, tap anywhere on the screen to respond by touch.',
    mouseRejected:
      'A mouse or trackpad cannot be used for this task. On a computer, press the space bar to use the keyboard.'
  },
  instructions: {
    title: 'Instructions',
    task: "You will be presented with three numbers of different colors and size. Focus on the value of the number, ignoring color and size, and select the one whose value differs from the other two. For example, in the combination 331, you should select '1', or in the combination 181, you should select '8'.",
    keyboard: 'To select a number, press the arrow key for its position:',
    touch: 'To select a number, tap it.',
    practice: `You will start with ${practiceSeconds} seconds of practice. After each answer, you will see whether it was correct.`,
    startKey: 'Press the space bar to start the practice.',
    startButton: 'Start the practice'
  },
  test: {
    title: 'Practice complete',
    body: `The task will now begin. It lasts ${testMinutes} minutes, and you will no longer see whether your answers are correct. Try to give as many correct answers as you can.`,
    keyboardReminder: 'Remember the keys:',
    startKey: 'Press the space bar to start the task.',
    startButton: 'Start the task'
  },
  keys: {
    left: 'Left number',
    middle: 'Middle number',
    right: 'Right number'
  } satisfies { [K in Position]: string },
  trial: {
    practice: (n: number) => `Practice trial ${n}`,
    test: (n: number) => `Trial ${n}`,
    correct: 'Correct',
    incorrect: 'Incorrect',
    useKeyboard: 'Use the arrow keys (← ↓ →) to respond.',
    useTouch: 'Tap the number with your finger to respond.'
  }
};
