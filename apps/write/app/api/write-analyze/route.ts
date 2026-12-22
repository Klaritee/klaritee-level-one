import { handleWriteAnalyzeRequest } from '../../../lib/writeAnalyzeHttp';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request): Promise<Response> {
  const { status, body } = await handleWriteAnalyzeRequest(request, {
    WRITE_ENGINE_KEY: process.env.WRITE_ENGINE_KEY,
  });
  return Response.json(body, { status });
}
