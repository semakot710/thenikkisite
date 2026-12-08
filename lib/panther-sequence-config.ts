import type { PantherSequence } from './panther-sequence';
import sequence from '../public/panther/video-walk-v1-enhanced/sequence.json';

export const PANTHER_SEQUENCE: PantherSequence = { ...sequence, version: 1 };
