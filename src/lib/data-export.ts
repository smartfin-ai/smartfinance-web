import type { SmartFinanceClient } from "@smartfin-ai/sdk";

type Page<T> = { items: T[]; next_cursor?: string | null };

async function readAll<T>(read: (cursor?: string) => Promise<Page<T>>) {
  const items: T[] = [];
  let cursor: string | undefined;
  do {
    const page = await read(cursor);
    items.push(...page.items);
    cursor = page.next_cursor ?? undefined;
  } while (cursor);
  return items;
}

/**
 * Collects the signed-in user's data for a personal copy. Details of other members are left out:
 * the activity log includes only the user's own actions.
 */
export async function collectPersonalData(api: SmartFinanceClient) {
  const profile = await api.me.get();
  const workspaces = [];
  for (const workspace of await api.workspaces.list()) {
    const id = workspace.id;
    const [accounts, categories, budgets, goals, recurringRules, transactions, alerts, activity] = await Promise.all([
      api.accounts.list(id),
      api.categories.list(id),
      api.budgets.list(id),
      api.goals.list(id),
      api.recurringRules.list(id),
      readAll((cursor) => api.transactions.list(id, { limit: 200, cursor })),
      readAll((cursor) => api.alerts.list(id, { limit: 200, cursor })),
      readAll((cursor) => api.activity.list(id, { limit: 200, cursor })),
    ]);
    const contributions = (await Promise.all(goals.map(({ goal }) => api.goals.listContributions(id, goal.id)))).flat();
    workspaces.push({
      workspace, accounts, categories, budgets, goals, goal_contributions: contributions, recurring_rules: recurringRules, transactions, alerts,
      own_activity: activity.filter((entry) => entry.actor_id === profile.user_id),
    });
  }
  return { exported_at: new Date().toISOString(), profile, workspaces };
}
