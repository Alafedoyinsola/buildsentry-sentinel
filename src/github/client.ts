import { Octokit } from "@octokit/rest";

export function createGitHubClient(token: string): Octokit {
  return new Octokit({
    auth: token,
    userAgent: "BuildSentry-Sentinel/0.1.0"
  });
}

export interface RepositoryIdentity {
  fullName: string;
  defaultBranch: string;
  isPrivate: boolean;
}

export async function verifyRepositoryAccess(
  client: Octokit,
  owner: string,
  repo: string
): Promise<RepositoryIdentity> {
  const { data } = await client.rest.repos.get({ owner, repo });

  return {
    fullName: data.full_name,
    defaultBranch: data.default_branch,
    isPrivate: data.private
  };
}
