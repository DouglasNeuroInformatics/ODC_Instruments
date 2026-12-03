import { defineInstrument } from '/runtime/v1/@opendatacapture/runtime-core';

import { $CMSITData } from './schema.ts';
import { render } from './task.ts';

import type { CMSITData } from './schema.ts';

import './styles.css';

function getTestTrials(data: CMSITData) {
  return data.trials.filter((trial) => trial.block === 'test');
}

function getCorrectRTs(data: CMSITData) {
  return getTestTrials(data)
    .filter((trial) => trial.correct)
    .map((trial) => trial.rt);
}

function mean(values: number[]) {
  if (values.length === 0) {
    return undefined;
  }
  return Math.round(values.reduce((sum, value) => sum + value, 0) / values.length);
}

function median(values: number[]) {
  if (values.length === 0) {
    return undefined;
  }
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[middle - 1]! + sorted[middle]!) / 2 : sorted[middle];
}

export default defineInstrument({
  kind: 'INTERACTIVE',
  language: 'en',
  tags: ['Executive Function', 'Inhibitory Control', 'Interference'],
  internal: {
    edition: 1,
    name: 'CMSIT'
  },
  content: {
    meta: {
      viewport: 'width=device-width, initial-scale=1'
    },
    render,
    defaultFullscreen: true
  },
  clientDetails: {
    estimatedDuration: 4,
    instructions: ['Instructions will be presented on screen in the task.']
  },
  details: {
    title: 'Color Multi-Source Interference Task',
    description:
      'The color Multi-Source Interference Task (cMSIT) measures inhibitory control. Each trial shows three numbers from 1 to 9 in different colors and sizes: two are the same and one differs, and the participant selects the one that differs. A 30-second practice with feedback is followed by a 2-minute test. Participants respond with the arrow keys on a computer or by tapping on a touchscreen, and the device used is recorded.',
    authors: ['Giorgio Varesco'],
    license: 'CC-BY-4.0',
    referenceUrl: 'https://doi.org/10.1371/journal.pone.0353673',
    sourceUrl: 'https://doi.org/10.5281/zenodo.17689886'
  },
  measures: {
    responseDevice: {
      kind: 'const',
      label: 'Response Device',
      ref: 'responseDevice'
    },
    trialCount: {
      kind: 'computed',
      label: 'Test Trials Completed',
      value: (data) => getTestTrials(data).length
    },
    correctCount: {
      kind: 'computed',
      label: 'Correct Responses',
      value: (data) => getTestTrials(data).filter((trial) => trial.correct).length
    },
    accuracy: {
      kind: 'computed',
      label: 'Accuracy (%)',
      value: (data) => {
        const trials = getTestTrials(data);
        if (trials.length === 0) {
          return undefined;
        }
        return Math.round((trials.filter((trial) => trial.correct).length / trials.length) * 1000) / 10;
      }
    },
    meanCorrectRT: {
      kind: 'computed',
      label: 'Mean Response Time, Correct Responses (ms)',
      value: (data) => mean(getCorrectRTs(data))
    },
    medianCorrectRT: {
      kind: 'computed',
      label: 'Median Response Time, Correct Responses (ms)',
      value: (data) => median(getCorrectRTs(data))
    }
  },
  validationSchema: $CMSITData
});
