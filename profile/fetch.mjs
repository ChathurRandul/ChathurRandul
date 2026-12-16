import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const profileDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)));
const token = process.env.GITHUB_TOKEN;

if (!token) {
  console.log("No GITHUB_TOKEN set. Skipping fetch. Cards will use sample data.");
  process.exit(0);
}

const config = JSON.parse(await readFile(path.join(profileDir, "config.json"), "utf8"));
const to = new Date();
const from = new Date(to.getTime() - 364 * 24 * 60 * 60 * 1000);

const query = `
  query($login: String!, $from: DateTime!, $to: DateTime!, $cursor: String) {
    user(login: $login) {
      followers { totalCount }
      repositories(
        first: 100
        after: $cursor
        ownerAffiliations: OWNER
        isFork: false
        privacy: PUBLIC
      ) {
        totalCount
        pageInfo { hasNextPage endCursor }
        nodes {
          stargazerCount
          languages(first: 20, orderBy: { field: SIZE, direction: DESC }) {
            edges { size node { name color } }
          }
        }
      }
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions
        totalIssueContributions
        totalPullRequestContributions
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays { date contributionCount }
          }
        }
      }
    }
  }
`;

async function github(variables) {
  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "profile-cards",
    },
    body: JSON.stringify({ query, variables }),
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`GitHub API ${response.status}: ${body.slice(0, 400)}`);
  }
  const payload = await response.json();
  if (payload.errors?.length) {
    throw new Error(payload.errors.map((error) => error.message).join("\n"));
  }
  return payload.data.user;
}

const languages = new Map();
let stars = 0;
let repos = 0;
let followers = 0;
let contributions = null;
let cursor = null;

do {
  const user = await github({
    login: config.username,
    from: from.toISOString(),
    to: to.toISOString(),
    cursor,
  });
  if (!user) throw new Error(`GitHub user ${config.username} was not found.`);
  followers = user.followers.totalCount;
  repos = user.repositories.totalCount;
  contributions ??= user.contributionsCollection;
  for (const repo of user.repositories.nodes) {
    stars += repo.stargazerCount;
    for (const edge of repo.languages?.edges ?? []) {
      const current = languages.get(edge.node.name) ?? {
        name: edge.node.name,
        bytes: 0,
        color: edge.node.color,
      };
      current.bytes += edge.size;
      languages.set(edge.node.name, current);
    }
  }
  cursor = user.repositories.pageInfo.hasNextPage ? user.repositories.pageInfo.endCursor : null;
} while (cursor);

const days = [];
for (const week of contributions.contributionCalendar.weeks) {
  for (const day of week.contributionDays) {
    days.push({ date: day.date, count: day.contributionCount });
  }
}

const data = {
  stats: {
    commits: contributions.totalCommitContributions,
    pullRequests: contributions.totalPullRequestContributions,
    issues: contributions.totalIssueContributions,
    stars,
    repos,
    followers,
  },
  languages: [...languages.values()].sort((a, b) => b.bytes - a.bytes),
  calendar: {
    total: contributions.contributionCalendar.totalContributions,
    days,
  },
};

const dataDir = path.join(profileDir, "data");
await mkdir(dataDir, { recursive: true });
await writeFile(path.join(dataDir, "github.json"), `${JSON.stringify(data, null, 2)}\n`);
console.log(
  `Fetched ${config.username}: ${data.stats.commits} commits, ${data.calendar.total} contributions, ${data.stats.repos} repos.`,
);
