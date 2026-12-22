export type InvariantFailure = {
  invariant: string;
  reason: string;
  path?: string;
};

export type InvariantReport = {
  pass: boolean;
  failures: InvariantFailure[];
};
