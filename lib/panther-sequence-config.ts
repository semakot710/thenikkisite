import type { PantherSequence } from './panther-sequence';
import sequence from '../public/panther/video-walk-v2/sequence.json';

export const PANTHER_SEQUENCE: PantherSequence = { ...sequence, version: 1 };
