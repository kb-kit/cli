#!/usr/bin/env node
import { run } from './program.js';

if (process.argv.includes('--no-color')) {
  process.env.NO_COLOR = '1';
}

run(process.argv.slice(2)).then(
  (code) => {
    process.exitCode = code;
  },
  (error: unknown) => {
    process.stderr.write(`kbkit: ${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 2;
  },
);
