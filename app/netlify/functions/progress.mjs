// Only public profile summaries. No third-party credentials or planner contents.
export default async function progress(request) {
  if (request.method !== 'POST') return new Response(null, { status: 405 });
  const { platform, handle } = (await request.json().catch(() => ({}))) || {};
  if (
    !['github', 'leetcode'].includes(platform) ||
    typeof handle !== 'string' ||
    !/^[-_a-z0-9]{1,40}$/i.test(handle)
  )
    return new Response(null, { status: 400 });
  const github = platform === 'github';
  const endpoint = github
    ? 'https://api.github.com/search/issues?q=' +
      encodeURIComponent('is:pr is:merged author:' + handle) +
      '&per_page=5'
    : 'https://leetcode.com/graphql/';
  try {
    const r = await fetch(endpoint, {
      signal: AbortSignal.timeout(10000),
      headers: { 'User-Agent': 'Bloom-planner', 'Content-Type': 'application/json' },
      ...(github
        ? {}
        : {
            method: 'POST',
            body: JSON.stringify({
              query:
                'query($username: String!) { matchedUser(username: $username) { submitStats { acSubmissionNum { difficulty count } } } }',
              variables: { username: handle },
            }),
          }),
    });
    if (!r.ok) throw Error();
    const data = await r.json();
    const stats = data.data?.matchedUser?.submitStats?.acSubmissionNum;
    const total = github ? data.total_count : stats?.find((x) => x.difficulty === 'All')?.count;
    if (!Number.isInteger(total)) throw Error();
    return Response.json(
      {
        total,
        details: github
          ? data.items.map((x) => x.title)
          : stats.slice(1).map((x) => x.difficulty + ' ' + x.count),
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch {
    return new Response(null, { status: 502 });
  }
}
