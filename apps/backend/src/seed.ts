/**
 * Run with:  npx ts-node -r tsconfig-paths/register src/seed.ts
 * from the apps/backend directory
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  // Avoid duplicate seeding
  const existing = await prisma.codingChallenge.findFirst({
    where: { title: 'Sum of Two Integers' },
  });
  if (existing) {
    console.log('Seed already present, skipping.');
    return;
  }

  // The starter template shown in the editor to the user
  const cppTemplate = `#include <bits/stdc++.h>
using namespace std;

int add(int a, int b) {
    // TODO: implement
    return 0;
}`;

  // The driver wraps the candidate code, reads input, calls their function, prints output
  const cppDriver = `#include <bits/stdc++.h>
using namespace std;

{{CANDIDATE_CODE}}

int main() {
    int a, b;
    cin >> a >> b;
    cout << add(a, b) << endl;
    return 0;
}`;

  await prisma.codingChallenge.create({
    data: {
      title: 'Sum of Two Integers',
      description: `Given two integers **a** and **b**, return their sum.

## Examples

**Input:** \`3 5\`
**Output:** \`8\`

**Input:** \`-1 7\`
**Output:** \`6\`

## Constraints
- -10⁹ ≤ a, b ≤ 10⁹`,
      difficulty: 'Easy',
      templates: {
        create: [{ language: 'cpp', code: cppTemplate }],
      },
      drivers: {
        create: [{ language: 'cpp', code: cppDriver }],
      },
      testCases: {
        create: [
          // Sample (visible)
          { input: '3 5',    output: '8',   isSample: true  },
          { input: '-1 7',   output: '6',   isSample: true  },
          { input: '0 0',    output: '0',   isSample: true  },
          // Hidden
          { input: '100 200',        output: '300',        isSample: false },
          { input: '-1000000000 1000000000', output: '0',  isSample: false },
          { input: '-5 -3',          output: '-8',         isSample: false },
        ],
      },
    },
  });

  console.log('✅  Seeded "Sum of Two Integers" challenge');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
