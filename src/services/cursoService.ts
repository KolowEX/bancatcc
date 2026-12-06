import { crud } from './api';
import type { Curso } from '../models/Curso';

export const cursoService = crud<Curso>('cursos');
