import { type CoreApiClient } from 'twenty-client-sdk/core';

import { type Quote } from 'src/lib/quiet-quotes';

type FakeRecord = { id: string } & Record<string, unknown>;
type Filter = Record<string, Record<string, unknown>>;
type Request = Record<string, { __args: Record<string, any> }>;

const MOST_RECORDS_PER_REQUEST = 200;

const OPERATORS: Record<string, (value: any, expected: any) => boolean> = {
  in: (value, expected) => expected.includes(value),
  lt: (value, expected) => value !== null && value < expected,
  lte: (value, expected) => value !== null && value <= expected,
};

// Like Twenty, this reads one condition for each field.
const matches = (record: FakeRecord, filter: Filter) =>
  Object.entries(filter).every(([field, condition]) => {
    const [[operator, expected]] = Object.entries(condition);

    return OPERATORS[operator](record[field] ?? null, expected);
  });

const assertRequestSize = (size: number) => {
  if (size > MOST_RECORDS_PER_REQUEST) {
    throw new Error(`Too many records in one request: ${size}`);
  }
};

// Stands in for Twenty's record API, in memory: pages, filters, writes by id,
// and requests that fail as a whole.
export const createFakeCrm = (quotes: Quote[]) => {
  const opportunities = new Map<string, FakeRecord>(
    quotes.map((quote) => [quote.id, { ...quote }]),
  );
  const tasks = new Map<string, FakeRecord>();
  const taskTargets = new Map<string, FakeRecord>();

  const upsert = (table: Map<string, FakeRecord>, records: FakeRecord[]) => {
    assertRequestSize(records.length);

    for (const record of records) {
      table.set(record.id, { ...table.get(record.id), ...record });
    }

    return records.map(({ id }) => ({ id }));
  };

  const crm = {
    requests: [] as string[],

    // Replace this in a test to make the server turn a request down.
    refuses: (_operation: string, _args: Record<string, any>) => false,

    client: {
      query: async (request: Request) => {
        const { filter, first, after } = receive(request, 'opportunities');

        assertRequestSize(first);

        const found = [...opportunities.values()]
          .filter((record) => matches(record, filter))
          .sort((a, b) => a.id.localeCompare(b.id));
        const start = after
          ? found.findIndex((record) => record.id === after) + 1
          : 0;
        const page = found.slice(start, start + first);

        return {
          opportunities: {
            edges: page.map((node) => ({ node: { ...node } })),
            pageInfo: {
              hasNextPage: start + first < found.length,
              endCursor: page[page.length - 1]?.id ?? null,
            },
          },
        };
      },

      mutation: async (request: Request) => {
        const [operation] = Object.keys(request);
        const { data, filter } = receive(request, operation);

        switch (operation) {
          case 'createTasks':
            return { createTasks: upsert(tasks, data) };
          case 'createTaskTargets':
            return { createTaskTargets: upsert(taskTargets, data) };
          case 'updateOpportunities': {
            const updated = [...opportunities.values()].filter((record) =>
              matches(record, filter),
            );

            updated.forEach((record) => Object.assign(record, data));

            return {
              updateOpportunities: updated.map(({ id }) => ({ id })),
            };
          }
          default:
            throw new Error(`The fake CRM does not know ${operation}`);
        }
      },
    } as unknown as CoreApiClient,

    deal: (id: string) => opportunities.get(id) as unknown as Quote,

    tasksFor: (dealId: string) =>
      [...taskTargets.values()]
        .filter(({ targetOpportunityId }) => targetOpportunityId === dealId)
        .map(({ taskId }) => tasks.get(taskId as string)),

    get taskCount() {
      return tasks.size;
    },
  };

  const receive = (request: Request, operation: string) => {
    const args = request[operation].__args;

    crm.requests.push(operation);

    if (crm.refuses(operation, args)) {
      throw new Error(`Refused ${operation}`);
    }

    return args;
  };

  return crm;
};
