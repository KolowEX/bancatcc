import { crud } from './api';
import type { Professor } from '../models/Professor';
import type { Disponibilidade } from '../models/Disponibilidade';

export const professorService = crud<Professor>('professores');
export const disponibilidadeService = crud<Disponibilidade>('disponibilidades');
