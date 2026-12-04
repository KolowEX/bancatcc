import { crud } from './api';
import type { ArquivoTcc } from '../models/ArquivoTcc';

export const arquivoService = crud<ArquivoTcc>('arquivos');
