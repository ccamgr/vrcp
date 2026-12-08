import { strict as assert } from "node:assert";
import { test } from "node:test";
import { QueryClient, QueryObserver } from "@tanstack/query-core";
import { detailQueryFreshness } from "../src/hooks/vrc/detailQueryFreshness";

test("detail refresh shares in-flight work and keeps fresh cache on rerender and focus", async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  let requests = 0;
  let resolveRequest!: (value: string) => void;
  const queryKey = ["world", "example"];
  const queryFn = () => {
    requests += 1;
    return new Promise<string>((resolve) => { resolveRequest = resolve; });
  };
  const listOptions = { queryKey, queryFn, ...detailQueryFreshness(false) };
  const detailOptions = { queryKey, queryFn, ...detailQueryFreshness(true) };
  const list = new QueryObserver(client, listOptions);
  const stopList = list.subscribe(() => {});
  const detail = new QueryObserver(client, detailOptions);
  const stopDetail = detail.subscribe(() => {});
  assert.equal(requests, 1);
  resolveRequest("first");
  await new Promise<void>((resolve) => setImmediate(resolve));
  for (let i = 0; i < 5; i++) detail.setOptions({ ...detailOptions });
  assert.equal(requests, 1);
  assert.equal(detail.shouldFetchOnWindowFocus(), false);
  stopDetail();

  const freshList = new QueryObserver(client, listOptions);
  const stopFreshList = freshList.subscribe(() => {});
  assert.equal(requests, 1);

  const reopenedDetail = new QueryObserver(client, detailOptions);
  const stopReopenedDetail = reopenedDetail.subscribe(() => {});
  assert.equal(requests, 2);
  resolveRequest("second");
  await new Promise<void>((resolve) => setImmediate(resolve));
  assert.equal(client.getQueryData(queryKey), "second");
  stopReopenedDetail();
  stopFreshList();
  stopList();
  client.clear();
});

test("a failed detail fetch exposes its error without a rerender retry loop", async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  let requests = 0;
  const error = new Error("request failed");
  const options = {
    queryKey: ["avatar", "example"],
    queryFn: async () => { requests += 1; throw error; },
    ...detailQueryFreshness(true),
  };
  const observer = new QueryObserver(client, options);
  const stop = observer.subscribe(() => {});
  await new Promise<void>((resolve) => setImmediate(resolve));
  assert.equal(observer.getCurrentResult().error, error);
  assert.ok(observer.getCurrentResult().errorUpdatedAt > 0);
  for (let i = 0; i < 5; i++) observer.setOptions({ ...options });
  assert.equal(requests, 1);
  stop();
  client.clear();
});
