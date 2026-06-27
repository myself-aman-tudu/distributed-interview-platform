# API Documentation: User & Interviewer Seeding

This document outlines the exact requests needed to seed and fetch Interviewers, Candidates, and Workspace Challenges before the frontend UI is built.

## Base URL
`http://localhost:3000`

---

## 1. Register an Interviewer
Create your interviewer account by hitting the registration endpoint.

* **Method:** `POST`
* **URL:** `/auth/register`
* **Body (JSON):**
    ```json
    {
      "email": "interviewer@example.com",
      "password": "securepassword123",
      "name": "Jane Doe",
      "role": "INTERVIEWER"
    }
    ```

> **Note on Role Assignment:** If your current `AuthService.register` method only maps `email`, `password`, and `name` to the database (and ignores the `role` field from the incoming JSON DTO), the user will be saved as a `CANDIDATE` by default. 
>
> To change them to an `INTERVIEWER` manually, run `npx prisma studio` inside your `packages/database` directory. This will launch a visual database browser in your web browser where you can click on the user record, change the role dropdown to `INTERVIEWER`, and save the change.

---

## 2. Login as the Interviewer
Authenticate with the server to obtain your authorization token.

* **Method:** `POST`
* **URL:** `/auth/login`
* **Body (JSON):**
    ```json
    {
      "email": "interviewer@example.com",
      "password": "securepassword123"
    }
    ```
* **Expected Response Component:** Copy the long string value inside the returned `"access_token"` field.

---

## 3. Seed a Coding Challenge
Using the copied token from your interviewer login, authorize this request to save a new problem challenge matrix to the database.

* **Method:** `POST`
* **URL:** `/challenges`
* **Headers:** * `Authorization`: `Bearer <paste_your_interviewer_access_token_here>`
* **Body (JSON):**
    ```json
    {
      "title": "Sum Two Numbers",
      "description": "# Sum Two Numbers\n\nGiven two integers `a` and `b`, return their combined numeric summation value.\n\n### Examples\n* Input: `a = 5`, `b = 3`\n* Output: `8`",
      "difficulty": "Easy",
      "templates": [
        {
          "language": "javascript",
          "code": "function sum(a, b) {\n    // Write your code here\n}"
        }
      ],
      "drivers": [
        {
          "language": "javascript",
          "code": "const fs = require('fs');\n\n{{CANDIDATE_CODE}}\n\nconst input = fs.readFileSync(0, 'utf-8').trim().split('\\n');\nif (input.length >= 2) {\n    const a = parseInt(input[0], 10);\n    const b = parseInt(input[1], 10);\n    console.log(sum(a, b));\n}"
        }
      ],
      "testCases": [
        {
          "input": "5\n3",
          "output": "8",
          "isSample": true
        },
        {
          "input": "-1\n4",
          "output": "3",
          "isSample": false
        }
      ]
    }
    ```
* **Expected Response Component:** Copy the generated challenge UUID string inside the `"id"` field.

---

## 4. Fetch the Workspace (Candidate Side)
Simulate the candidate environment loading the challenge workspace configuration.

* **Method:** `GET`
* **URL:** `/challenges/<paste_your_copied_challenge_uuid_here>?language=javascript`
* **Headers:** * `Authorization`: `Bearer <paste_any_valid_user_access_token_here>`
* **Body:** None (Leave empty)