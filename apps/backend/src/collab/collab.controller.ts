import { Controller, Post, Body } from '@nestjs/common';
import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';
import { Public } from '../auth/public.decorator';

const LANG_CONFIG: Record<string, { filename: string; image: string; run: string }> = {
  cpp:        { filename: 'main.cpp',       image: 'gcc:13-bookworm',      run: 'g++ -O2 -o /sandbox/main /sandbox/main.cpp && /sandbox/main' },
  python:     { filename: 'main.py',        image: 'python:3.10-alpine',   run: 'python3 /sandbox/main.py' },
  javascript: { filename: 'main.js',        image: 'node:18-alpine',       run: 'node /sandbox/main.js' },
  typescript: { filename: 'main.ts',        image: 'node:18-alpine',       run: 'npx -y ts-node /sandbox/main.ts' },
  java:       { filename: 'Main.java',      image: 'eclipse-temurin:21-alpine', run: 'javac /sandbox/Main.java -d /sandbox && java -cp /sandbox Main' },
};

@Controller('collab')
export class CollabController {
  @Post('run')
  async runCode(@Body('code') code: string, @Body('language') language: string) {
    const config = LANG_CONFIG[language] ?? LANG_CONFIG['javascript'];
    const runId  = `collab_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const tmpDir = path.join(process.cwd(), 'tmp', runId);

    fs.mkdirSync(tmpDir, { recursive: true });
    fs.writeFileSync(path.join(tmpDir, config.filename), code);

    try {
      const cmd = `docker run --rm \
        -v "${tmpDir}":/sandbox \
        --network none \
        --memory="128m" --cpus="0.5" \
        ${config.image} \
        sh -c "${config.run}"`;

      const output = execSync(cmd, { encoding: 'utf-8', timeout: 10_000 }).trim();
      return { output };
    } catch (err: any) {
      const stderr = err.stderr?.toString()?.trim() || '';
      const isTimeout = err.status === null;
      return { output: isTimeout ? 'Time limit exceeded (10s)' : stderr || 'Runtime error' };
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  }
}
