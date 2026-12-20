import { useState } from 'react';
import { AlertCircle, Check, Copy, ExternalLink, Loader2, Play } from 'lucide-react';

const PUBLIC_ORIGIN = 'https://productphoto.aitoolse.com';

const ENDPOINTS = [
  {
    id: 'mcp',
    label: 'MCP (JSON-RPC 2.0)',
    method: 'POST',
    url: `${PUBLIC_ORIGIN}/api/mcp`,
    status: 'Spec tool live now',
  },
  {
    id: 'spec',
    label: 'REST Spec',
    method: 'POST',
    url: `${PUBLIC_ORIGIN}/api/v1/spec`,
    status: 'Live now (no keys)',
  },
  {
    id: 'generate',
    label: 'REST Generate',
    method: 'POST',
    url: `${PUBLIC_ORIGIN}/api/v1/generate`,
    status: 'Pending API keys (503)',
  },
] as const;

const DISCOVERY_LINKS = [
  { label: 'openapi.json', href: '/openapi.json', description: 'OpenAPI 3.1 schema' },
  { label: 'mcp.json', href: '/mcp.json', description: 'MCP tool manifest' },
  { label: 'llms.txt', href: '/llms.txt', description: 'Agent integration guide' },
] as const;

const EXAMPLE_MCP_PAYLOAD = JSON.stringify(
  {
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/call',
    params: {
      name: 'create_product_photo_spec',
      arguments: {
        productName: 'ceramic mug',
        scene: 'Studio',
        aspectRatio: '1:1',
      },
    },
  },
  null,
  2
);

const TEST_REST_PAYLOAD = {
  productName: 'ceramic mug',
  scene: 'Studio',
  aspectRatio: '1:1',
};

interface TestOutputState {
  source: 'MCP spec' | 'REST spec';
  ok: boolean;
  status: number;
  deepLinkUrl?: string;
  bodyText: string;
}

function isSafeHttpUrl(url: string | undefined): url is string {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function ConnectSection() {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [runningTest, setRunningTest] = useState<'mcp' | 'rest' | null>(null);
  const [testOutput, setTestOutput] = useState<TestOutputState | null>(null);

  async function handleCopy(id: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((current) => (current === id ? null : current));
      }, 1800);
    } catch {
      setCopiedId(null);
    }
  }

  async function runMcpSpecTest() {
    if (runningTest) return;
    setRunningTest('mcp');
    try {
      const response = await fetch('/api/mcp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: EXAMPLE_MCP_PAYLOAD,
      });
      const json = await response.json().catch(() => null);
      const deepLinkUrl = json?.result?.structuredContent?.deepLinkUrl;
      setTestOutput({
        source: 'MCP spec',
        ok: response.ok && Boolean(json?.result && !json?.error),
        status: response.status,
        deepLinkUrl: typeof deepLinkUrl === 'string' ? deepLinkUrl : undefined,
        bodyText: JSON.stringify(json, null, 2),
      });
    } catch (err) {
      setTestOutput({
        source: 'MCP spec',
        ok: false,
        status: 0,
        bodyText: err instanceof Error ? err.message : 'Request failed.',
      });
    } finally {
      setRunningTest(null);
    }
  }

  async function runRestSpecTest() {
    if (runningTest) return;
    setRunningTest('rest');
    try {
      const response = await fetch('/api/v1/spec', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(TEST_REST_PAYLOAD),
      });
      const json = await response.json().catch(() => null);
      const deepLinkUrl = json?.deepLinkUrl;
      setTestOutput({
        source: 'REST spec',
        ok: response.ok && Boolean(json?.ok),
        status: response.status,
        deepLinkUrl: typeof deepLinkUrl === 'string' ? deepLinkUrl : undefined,
        bodyText: JSON.stringify(json, null, 2),
      });
    } catch (err) {
      setTestOutput({
        source: 'REST spec',
        ok: false,
        status: 0,
        bodyText: err instanceof Error ? err.message : 'Request failed.',
      });
    } finally {
      setRunningTest(null);
    }
  }

  return (
    <section
      id="connect"
      aria-labelledby="connect-heading"
      className="bg-[#FAF9F6] border-t border-[#E6E2DA]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white border border-[#E6E2DA] rounded-2xl p-6 sm:p-8 flex flex-col gap-6">
          <div className="flex flex-col gap-2 border-b border-[#EFECE5] pb-5">
            <h2
              id="connect-heading"
              className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#1A1917]"
            >
              Connect — MCP &amp; API
            </h2>
            <p className="text-sm text-[#524E48] leading-relaxed max-w-3xl">
              Connect AI agents or scripts via stateless MCP (JSON-RPC 2.0) or REST. Deep links use{' '}
              <code className="font-mono text-xs bg-[#FAF9F6] border border-[#E6E2DA] rounded px-1.5 py-0.5 text-[#1A1917]">
                /?scene=...&amp;aspect=...&amp;product=...&amp;details=...
              </code>{' '}
              to prefill the studio without image data or auto-generation.
            </p>
            <div className="mt-2 rounded-xl border border-[#DFD2B5] bg-[#FCF8EE] px-4 py-3 flex items-start gap-2.5 text-sm text-[#5E4618]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p>
                <span className="font-semibold">Generation status:</span> The generation endpoint is
                wired, but not configured yet until upstream API keys are added (returns honest{' '}
                <code className="font-mono text-xs">503 GENERATION_NOT_CONFIGURED</code>). Spec
                creation and deep links work now without keys.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left column: Endpoints & Discovery */}
            <div className="lg:col-span-6 flex flex-col gap-5">
              <div>
                <h3 className="font-display text-sm font-semibold text-[#1A1917] mb-3">
                  Endpoints
                </h3>
                <div className="flex flex-col gap-2.5">
                  {ENDPOINTS.map((ep) => (
                    <div
                      key={ep.id}
                      className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] px-3.5 py-3 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-[11px] font-medium text-[#1F4E46]">
                            {ep.method}
                          </span>
                          <span className="text-xs font-semibold text-[#1A1917]">{ep.label}</span>
                          <span className="text-[11px] text-[#6B665F]">· {ep.status}</span>
                        </div>
                        <p className="font-mono text-xs text-[#4A4640] mt-1 break-all">{ep.url}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCopy(ep.id, ep.url)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D3C8] bg-white hover:bg-[#F5F3EE] text-xs font-medium text-[#1A1917] whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#1F4E46]"
                      >
                        {copiedId === ep.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#1F4E46]" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            Copy
                          </>
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="font-display text-sm font-semibold text-[#1A1917] mb-3">
                  Discovery Files
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {DISCOVERY_LINKS.map((item) => (
                    <a
                      key={item.href}
                      href={item.href}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] hover:border-[#C5BFB2] px-3.5 py-3 flex flex-col gap-0.5 transition-colors focus-visible:outline-2 focus-visible:outline-[#1F4E46]"
                    >
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[#1F4E46]">
                        {item.label}
                        <ExternalLink className="w-3 h-3" />
                      </span>
                      <span className="text-xs text-[#6B665F]">{item.description}</span>
                    </a>
                  ))}
                </div>
              </div>
            </div>

            {/* Right column: Example JSON & Live Spec Tests */}
            <div className="lg:col-span-6 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-semibold text-[#1A1917]">
                  Example MCP <code className="font-mono text-xs">tools/call</code> Request
                </h3>
                <button
                  type="button"
                  onClick={() => handleCopy('example-json', EXAMPLE_MCP_PAYLOAD)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D3C8] bg-white hover:bg-[#F5F3EE] text-xs font-medium text-[#1A1917] whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#1F4E46]"
                >
                  {copiedId === 'example-json' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#1F4E46]" />
                      Copied JSON
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy JSON
                    </>
                  )}
                </button>
              </div>

              <pre className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] p-4 font-mono text-xs text-[#1A1917] overflow-x-auto leading-relaxed">
                {EXAMPLE_MCP_PAYLOAD}
              </pre>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={runMcpSpecTest}
                  disabled={runningTest !== null}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#1F4E46] hover:bg-[#173B35] text-white text-xs font-semibold whitespace-nowrap disabled:opacity-50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4E46]"
                >
                  {runningTest === 'mcp' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                  Test MCP spec
                </button>
                <button
                  type="button"
                  onClick={runRestSpecTest}
                  disabled={runningTest !== null}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#D8D3C8] bg-white hover:bg-[#FAF9F6] text-[#1A1917] text-xs font-semibold whitespace-nowrap disabled:opacity-50 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4E46]"
                >
                  {runningTest === 'rest' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Play className="w-3.5 h-3.5" />
                  )}
                  Test REST spec
                </button>
                <span className="text-xs text-[#6B665F]">
                  Tests &ldquo;ceramic mug&rdquo;, Studio, 1:1 (spec only — no image generated)
                </span>
              </div>

              {testOutput && (
                <div className="rounded-xl border border-[#E6E2DA] bg-[#FAF9F6] p-4 flex flex-col gap-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#1A1917]">
                      {testOutput.source} response · HTTP {testOutput.status || 'error'}
                    </span>
                    {isSafeHttpUrl(testOutput.deepLinkUrl) && (
                      <a
                        href={testOutput.deepLinkUrl}
                        className="inline-flex items-center gap-1 text-[#1F4E46] font-medium hover:underline underline-offset-4"
                      >
                        Open deep link
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                  <pre className="max-h-60 overflow-auto rounded-lg border border-[#E6E2DA] bg-white p-3 font-mono text-[11px] text-[#1A1917] leading-relaxed">
                    {testOutput.bodyText}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
