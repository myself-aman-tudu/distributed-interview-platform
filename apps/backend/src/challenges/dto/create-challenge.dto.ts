export class CreateChallengeDto {
  title: string;
  description: string;
  difficulty: string;

  templates: {
    language: string;
    code: string;
  }[];

  drivers: {
    language: string;
    code: string;
  }[];

  testCases: {
    input: string;
    output: string;
    isSample: boolean;
  }[];
}