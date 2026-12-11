(process.env as any).NODE_ENV = "test";

jest.setTimeout(30_000);

beforeAll(() => {
  console.log("[smoke] suite starting");
});

afterAll(() => {
  console.log("[smoke] suite finished");
});
