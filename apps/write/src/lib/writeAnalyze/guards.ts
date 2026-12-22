import type {
  WriteAnalyzeClaimableResponse,
  WriteAnalyzeErrorResponse,
  WriteAnalyzeNonClaimableResponse,
  WriteAnalyzeResponse,
} from "./types";

export const isWriteAnalyzeErrorResponse = (
  value: WriteAnalyzeResponse,
): value is WriteAnalyzeErrorResponse => value.success === false;

export const isWriteAnalyzeNonClaimableResponse = (
  value: WriteAnalyzeResponse,
): value is WriteAnalyzeNonClaimableResponse =>
  value.success === true && value.claimability === "NON_CLAIMABLE";

export const isWriteAnalyzeClaimableResponse = (
  value: WriteAnalyzeResponse,
): value is WriteAnalyzeClaimableResponse =>
  value.success === true && value.claimability === "CLAIMABLE";
