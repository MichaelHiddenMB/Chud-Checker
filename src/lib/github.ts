const GITHUB_GRAPHQL_URL = "https://api.github.com/graphql";

async function githubQuery<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw new Error("GITHUB_TOKEN is not set");
  const res = await fetch(GITHUB_GRAPHQL_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      "User-Agent": "chud-checker",
    },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`GitHub API ${res.status}`);
  const json = await res.json();
  const errors = (json.errors ?? []) as { type?: string; message: string }[];
  const hard = errors.filter((e) => e.type !== "NOT_FOUND");
  if (hard.length) throw new Error(`GitHub API: ${hard[0].message}`);
  return json.data as T;
}

export async function validateGithubUser(
  login: string,
): Promise<{ login: string; avatarUrl: string } | null> {
  const data = await githubQuery<{ user: { login: string; avatarUrl: string } | null }>(
    `query($login: String!) { user(login: $login) { login avatarUrl } }`,
    { login },
  );
  return data.user;
}

/**
 * Commits in [from, to). Includes private contributions only if the user has
 * "Include private contributions on my profile" turned on.
 */
export async function getCommitCount(login: string, from: Date, to: Date): Promise<number> {
  const data = await githubQuery<{
    user: {
      contributionsCollection: {
        totalCommitContributions: number;
        restrictedContributionsCount: number;
      };
    } | null;
  }>(
    `query($login: String!, $from: DateTime!, $to: DateTime!) {
      user(login: $login) {
        contributionsCollection(from: $from, to: $to) {
          totalCommitContributions
          restrictedContributionsCount
        }
      }
    }`,
    // GitHub's `to` is inclusive; back off 1s so the next day's midnight isn't counted.
    { login, from: from.toISOString(), to: new Date(to.getTime() - 1000).toISOString() },
  );
  if (!data.user) throw new Error(`GitHub user ${login} not found`);
  const c = data.user.contributionsCollection;
  return c.totalCommitContributions + c.restrictedContributionsCount;
}
