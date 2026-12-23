import { createClient } from "@aws-amplifygen3/backend-client-js";

export type SavedWeek = {
  id: number;
  settings: string;
  total: number;
  created_at: string;
};

let client: ReturnType<typeof createClient> | undefined;

export const backendAvailable = Boolean(process.env.AMPLIFY_BACKEND_URL);

/** Browser only: the client keeps the signed-in session. */
export function backend() {
  client ??= createClient(process.env.AMPLIFY_BACKEND_URL!, process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY!);
  return client;
}
