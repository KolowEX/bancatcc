import { crud } from './api';
import type { Sala } from '../models/Sala';

export const salaService = crud<Sala>('salas');
