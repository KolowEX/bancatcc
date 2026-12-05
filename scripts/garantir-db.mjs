import { copyFileSync, existsSync } from 'node:fs';

if (!existsSync('db.json')) {
  copyFileSync('db.seed.json', 'db.json');
  console.log('db.json não encontrado: recriado a partir de db.seed.json.');
}
