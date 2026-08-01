import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { InterviewsGateway } from '../interviews/interviews.gateway'; // 👈 Import Gateway
import { execSync } from 'child_process';
import * as fs from 'fs';
import * as path from 'path';

export interface TestResult {
  testCaseId: string;
  isSample: boolean;
  expected: string;
  actual: string;
  passed: boolean;
  error: string | null;
}

@Injectable()
export class ExecutionService {
  // 👈 Inject the interviews gateway into the constructor alongside Prisma
  constructor(
    private prisma: PrismaService,
    private interviewsGateway: InterviewsGateway,
  ) {}

  async executeSubmission(challengeId: string, candidateCode: string, language: string, roomId?: string) {
    const challenge = await this.prisma.codingChallenge.findUnique({
      where: { id: challengeId },
      include: {
        drivers: { where: { language } },
        testCases: true,
      },
    });

    if (!challenge || challenge.drivers.length === 0) {
      throw new NotFoundException('Challenge driver code configuration not found for this language');
    }

    const driverCodeTemplate = challenge.drivers[0].code;
    const fullExecutionScript = driverCodeTemplate.replace('{{CANDIDATE_CODE}}', candidateCode);

    const runId = `run_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const tempDir = path.join(process.cwd(), 'tmp', runId);
    fs.mkdirSync(tempDir, { recursive: true });

    // Language configuration
    const langConfig: Record<string, { filename: string; dockerImage: string; runCommand: string }> = {
      javascript: {
        filename: 'solution.js',
        dockerImage: 'node:18-alpine',
        runCommand: 'node /sandbox/solution.js',
      },
      python: {
        filename: 'solution.py',
        dockerImage: 'python:3.10-alpine',
        runCommand: 'python3 /sandbox/solution.py',
      },
      cpp: {
        filename: 'solution.cpp',
        dockerImage: 'gcc:13-bookworm',
        // compile first, then run; errors go to stderr which we capture
        runCommand: 'g++ -O2 -o /sandbox/solution /sandbox/solution.cpp && /sandbox/solution',
      },
      java: {
        filename: 'Solution.java',
        dockerImage: 'eclipse-temurin:21-alpine',
        runCommand: 'javac /sandbox/Solution.java -d /sandbox && java -cp /sandbox Solution',
      },
    };

    const config = langConfig[language] ?? langConfig['javascript'];
    const { filename, dockerImage, runCommand } = config;

    const scriptPath = path.join(tempDir, filename);
    fs.writeFileSync(scriptPath, fullExecutionScript);

    const results: TestResult[] = [];

    try {
      for (const testCase of challenge.testCases) {
        const inputPath = path.join(tempDir, 'input.txt');
        fs.writeFileSync(inputPath, testCase.input);

        const dockerCmd = `docker run --rm \
          -v "${tempDir}":/sandbox \
          --network none \
          --memory="128m" \
          --cpus="0.5" \
          ${dockerImage} \
          sh -c "${runCommand} < /sandbox/input.txt"`;

        let stdout = '';
        let errorReason: string | null = null;
        let passed = false;

        try {
          stdout = execSync(dockerCmd, { encoding: 'utf-8', timeout: 4000 }).trim();
          passed = stdout === testCase.output.trim();
        } catch (execError: any) {
          if (execError.status === null) {
            errorReason = 'Time Limit Exceeded (TLE)';
          } else {
            errorReason = execError.stderr?.toString() || 'Runtime Error';
          }
        }

        results.push({
          testCaseId: testCase.id,
          isSample: testCase.isSample,
          expected: testCase.isSample ? testCase.output : '[HIDDEN]',
          actual: testCase.isSample ? stdout : (passed ? '[HIDDEN_PASSED]' : '[HIDDEN_FAILED]'),
          passed,
          error: errorReason,
        });
      }
    } finally {
      try {
        fs.rmSync(tempDir, { recursive: true, force: true });
      } catch (cleanupError) {
        console.error('Failed to clear container directory traces:', cleanupError);
      }
    }

    const allPassed = results.every((r) => r.passed);
    
    const responsePayload = {
      success: allPassed,
      summary: `${results.filter((r) => r.passed).length} / ${results.length} passed`,
      testResults: results,
    };

    if (roomId) {
      const cleanRoomId = roomId.replace(/['"]+/g, '').trim();
      
      // Structural diagnosis log
      console.log(`Attempting real-time broadcast to room: ${cleanRoomId}`);
      console.log(`Is WebSocket Server active?`, !!this.interviewsGateway.server);

      if (this.interviewsGateway.server) {
        this.interviewsGateway.server.to(cleanRoomId).emit('submissionResult', responsePayload);
        console.log(`Broadcast event sent out successfully`);
      } else {
        console.error(`Broadcast failed: Gateway server variable is uninitialized`);
      }
    }

    return responsePayload;
  }
}