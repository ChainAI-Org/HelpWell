/**
 * Issues on GitHub: an issue becomes a GitHub issue in the install's
 * repository, goes on its GitHub project, and its state comes back through the
 * repository's webhook (sync.ts).
 *
 * Everything here talks to GitHub with the install's own token
 * (`GITHUB_TOKEN`): a fine-grained token with Issues read and write on the
 * repository, plus Projects read and write on the organization (or a classic
 * token with `repo` and `project`) when issues go on a project. The token is
 * only ever sent to api.github.com.
 */

import { createHmac, timingSafeEqual } from 'node:crypto';
import { HelpWellError } from '../errors.js';

export const GITHUB_API = 'https://api.github.com';
/** The webhook secret's environment variable: GitHub signs each delivery with it. */
export const GITHUB_WEBHOOK_SECRET_ENV = 'GITHUB_WEBHOOK_SECRET';

export interface GithubAccess {
  token: string;
  /** For tests: what talks to GitHub. Defaults to the global fetch. */
  fetch?: typeof fetch;
}

/** The install's GitHub access from its environment, or null without a token. */
export function githubAccessFrom(
  env: Record<string, string | undefined> | undefined,
  fetcher?: typeof fetch,
): GithubAccess | null {
  const token = env?.GITHUB_TOKEN?.trim();
  return token ? { token, ...(fetcher ? { fetch: fetcher } : {}) } : null;
}

function failure(status: number, message: string): HelpWellError {
  const said =
    status === 401
      ? 'GitHub refused the token. Check GITHUB_TOKEN.'
      : status === 403
        ? 'The token is not allowed to do that on GitHub. It needs Issues read and write on the repository (and Projects for a project).'
        : status === 404
          ? 'GitHub cannot find that repository or project with this token.'
          : status === 410
            ? 'Issues are turned off on that repository.'
            : `GitHub said: ${message}`.slice(0, 300);
  return new HelpWellError('bad_request', `GitHub ${status}: ${message}`, { publicMessage: said });
}

async function rest<T>(
  access: GithubAccess,
  method: string,
  path: string,
  body?: unknown,
): Promise<T> {
  const response = await (access.fetch ?? fetch)(`${GITHUB_API}${path}`, {
    method,
    headers: {
      accept: 'application/vnd.github+json',
      authorization: `Bearer ${access.token}`,
      'x-github-api-version': '2022-11-28',
      'user-agent': 'HelpWell',
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const text = await response.text();
  const data = text ? (JSON.parse(text) as unknown) : null;
  if (!response.ok) {
    const message = (data as { message?: string } | null)?.message ?? response.statusText;
    throw failure(response.status, message);
  }
  return data as T;
}

async function graphql<T>(
  access: GithubAccess,
  query: string,
  variables: Record<string, unknown>,
): Promise<T> {
  const result = await rest<{ data?: T; errors?: { message: string; type?: string }[] }>(
    access,
    'POST',
    '/graphql',
    { query, variables },
  );
  if (result.errors?.length) {
    const first = result.errors[0]!;
    throw failure(
      first.type === 'NOT_FOUND' ? 404 : first.type === 'FORBIDDEN' ? 403 : 400,
      first.message,
    );
  }
  return result.data as T;
}

/* -------------------------------------------------------------------- issues */

export interface GithubIssueRef {
  number: number;
  url: string;
  nodeId: string;
  state: 'open' | 'closed';
}

interface RestIssue {
  number: number;
  html_url: string;
  node_id: string;
  state: 'open' | 'closed';
}

const ref = (issue: RestIssue): GithubIssueRef => ({
  number: issue.number,
  url: issue.html_url,
  nodeId: issue.node_id,
  state: issue.state,
});

function repoPath(repository: string): string {
  const [owner, name] = repository.split('/');
  return `/repos/${encodeURIComponent(owner!)}/${encodeURIComponent(name!)}`;
}

/** A new GitHub issue. */
export async function createGithubIssue(
  access: GithubAccess,
  repository: string,
  input: { title: string; body: string; assignees?: string[]; labels?: string[] },
): Promise<GithubIssueRef> {
  const issue = await rest<RestIssue>(access, 'POST', `${repoPath(repository)}/issues`, {
    title: input.title,
    body: input.body,
    ...(input.assignees?.length ? { assignees: input.assignees } : {}),
    ...(input.labels?.length ? { labels: input.labels } : {}),
  });
  return ref(issue);
}

/** Change a GitHub issue: its state, assignees or title. */
export async function updateGithubIssue(
  access: GithubAccess,
  repository: string,
  number: number,
  input: {
    state?: 'open' | 'closed';
    stateReason?: 'completed' | 'not_planned' | 'reopened';
    assignees?: string[];
    title?: string;
  },
): Promise<GithubIssueRef> {
  const issue = await rest<RestIssue>(access, 'PATCH', `${repoPath(repository)}/issues/${number}`, {
    ...(input.state ? { state: input.state } : {}),
    ...(input.stateReason ? { state_reason: input.stateReason } : {}),
    ...(input.assignees ? { assignees: input.assignees } : {}),
    ...(input.title ? { title: input.title } : {}),
  });
  return ref(issue);
}

/** A GitHub issue's state now. */
export async function readGithubIssue(
  access: GithubAccess,
  repository: string,
  number: number,
): Promise<GithubIssueRef & { assignees: string[]; title: string; stateReason: string | null }> {
  const issue = await rest<
    RestIssue & { title: string; state_reason: string | null; assignees?: { login: string }[] }
  >(access, 'GET', `${repoPath(repository)}/issues/${number}`);
  return {
    ...ref(issue),
    title: issue.title,
    stateReason: issue.state_reason,
    assignees: (issue.assignees ?? []).map((a) => a.login),
  };
}

export interface GithubPerson {
  login: string;
  avatarUrl: string | null;
}

/**
 * The people who can be assigned issues in the repository: the dropdown
 * people are linked from.
 */
export async function listRepositoryPeople(
  access: GithubAccess,
  repository: string,
): Promise<GithubPerson[]> {
  const people: GithubPerson[] = [];
  for (let page = 1; page <= 5; page++) {
    const batch = await rest<{ login: string; avatar_url?: string; type?: string }[]>(
      access,
      'GET',
      `${repoPath(repository)}/assignees?per_page=100&page=${page}`,
    );
    for (const person of batch)
      if (person.type !== 'Bot')
        people.push({ login: person.login, avatarUrl: person.avatar_url ?? null });
    if (batch.length < 100) break;
  }
  return people.sort((a, b) => a.login.localeCompare(b.login));
}

/* ------------------------------------------------------------------ projects */

export interface GithubProjectInfo {
  owner: string;
  ownerType: 'organization' | 'user';
  number: number;
  id: string;
  title: string;
  url: string;
  statusFieldId: string | null;
  options: { id: string; name: string }[];
}

const PROJECT_FIELDS = `id title url field(name: "Status") { ... on ProjectV2SingleSelectField { id options { id name } } }`;

/** A GitHub project by its owner and number, from its URL. */
export function projectFromUrl(
  value: string,
): { owner: string; ownerType: 'organization' | 'user'; number: number } | null {
  const match = /github\.com\/(orgs|users)\/([\w.-]+)\/projects\/(\d+)/i.exec(value.trim());
  if (!match) return null;
  return {
    owner: match[2]!,
    ownerType: match[1]!.toLowerCase() === 'orgs' ? 'organization' : 'user',
    number: Number(match[3]),
  };
}

/** The project's ids and its Status field, so issues can go on it and move. */
export async function findGithubProject(
  access: GithubAccess,
  where: { owner: string; ownerType: 'organization' | 'user'; number: number },
): Promise<GithubProjectInfo> {
  type Project = {
    id: string;
    title: string;
    url: string;
    field: { id: string; options: { id: string; name: string }[] } | null;
  };
  const data = await graphql<{
    organization?: { projectV2: Project | null } | null;
    user?: { projectV2: Project | null } | null;
  }>(
    access,
    where.ownerType === 'organization'
      ? `query($owner: String!, $number: Int!) { organization(login: $owner) { projectV2(number: $number) { ${PROJECT_FIELDS} } } }`
      : `query($owner: String!, $number: Int!) { user(login: $owner) { projectV2(number: $number) { ${PROJECT_FIELDS} } } }`,
    { owner: where.owner, number: where.number },
  );
  const project = (where.ownerType === 'organization' ? data.organization : data.user)?.projectV2;
  if (!project) throw failure(404, 'Project not found');
  return {
    ...where,
    id: project.id,
    title: project.title,
    url: project.url,
    statusFieldId: project.field?.id ?? null,
    options: project.field?.options ?? [],
  };
}

/** Put a GitHub issue on the project; returns the project item's id. */
export async function addToGithubProject(
  access: GithubAccess,
  projectId: string,
  contentId: string,
): Promise<string> {
  const data = await graphql<{ addProjectV2ItemById: { item: { id: string } } }>(
    access,
    'mutation($project: ID!, $content: ID!) { addProjectV2ItemById(input: { projectId: $project, contentId: $content }) { item { id } } }',
    { project: projectId, content: contentId },
  );
  return data.addProjectV2ItemById.item.id;
}

/** Move a project item to a Status option. */
export async function setGithubProjectStatus(
  access: GithubAccess,
  project: { id: string; statusFieldId: string },
  itemId: string,
  optionId: string,
): Promise<void> {
  await graphql(
    access,
    'mutation($project: ID!, $item: ID!, $field: ID!, $option: String!) { updateProjectV2ItemFieldValue(input: { projectId: $project, itemId: $item, fieldId: $field, value: { singleSelectOptionId: $option } }) { projectV2Item { id } } }',
    { project: project.id, item: itemId, field: project.statusFieldId, option: optionId },
  );
}

/* ------------------------------------------------------------------- webhook */

/** Whether a delivery carries GitHub's signature for this secret. */
export function verifyGithubSignature(
  secret: string,
  body: string,
  header: string | null,
): boolean {
  if (!secret || !header?.startsWith('sha256=')) return false;
  const expected = Buffer.from(`sha256=${createHmac('sha256', secret).update(body).digest('hex')}`);
  const given = Buffer.from(header);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
