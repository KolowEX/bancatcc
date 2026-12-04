import { crud } from './api';
import type { Tcc } from '../models/Tcc';

export const tccService = crud<Tcc>('tccs');
