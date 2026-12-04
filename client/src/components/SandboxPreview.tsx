import { useEffect, useRef } from 'react';
import type { ChallengeTest, SandboxLog, SandboxTestResult } from '../types';

interface SandboxPreviewProps {
  htmlCode: string;
  cssCode: string;
  jsCode: string;
  tests: ChallengeTest[];
  runId: number;
  shouldRunTests: boolean;
  onResult: (payload: {
    runId: number;
    testResults: SandboxTestResult[];
    logs: SandboxLog[];
  }) => void;
}

export function SandboxPreview({
  htmlCode,
  cssCode,
  jsCode,
  tests,
  runId,
  shouldRunTests,
  onResult,
}: SandboxPreviewProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const latestPayloadRef = useRef({
    htmlCode,
    cssCode,
    jsCode,
    tests,
    runId,
    shouldRunTests,
  });
  const onResultRef = useRef(onResult);

  latestPayloadRef.current = {
    htmlCode,
    cssCode,
    jsCode,
    tests,
    runId,
    shouldRunTests,
  };
  onResultRef.current = onResult;

  function postRunMessage() {
    const iframeWindow = iframeRef.current?.contentWindow;
    if (!iframeWindow) return;
    const current = latestPayloadRef.current;
    iframeWindow.postMessage(
      {
        type: 'WEBHACK_RUN',
        runId: current.runId,
        html: current.htmlCode,
        css: current.cssCode,
        js: current.jsCode,
        tests: current.tests,
        shouldRunTests: current.shouldRunTests,
      },
      '*'
    );
  }

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      const iframeWindow = iframeRef.current?.contentWindow;
      if (!iframeWindow || event.source !== iframeWindow) return;
      const data = event.data as Record<string, unknown> | null;
      if (!data || typeof data.type !== 'string') return;

      if (data.type === 'WEBHACK_READY') {
        postRunMessage();
        return;
      }

      if (data.type === 'WEBHACK_RESULT') {
        const current = latestPayloadRef.current;
        if (data.runId !== current.runId) return;
        const testResults = Array.isArray(data.testResults)
          ? (data.testResults as SandboxTestResult[])
          : [];
        const logs = Array.isArray(data.logs) ? (data.logs as SandboxLog[]) : [];
        onResultRef.current({
          runId: current.runId,
          testResults,
          logs,
        });
      }
    }

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  return (
    <iframe
      key={runId}
      ref={iframeRef}
      src="/sandbox.html"
      sandbox="allow-scripts"
      title="Live Preview Kode Peserta"
      className="preview-frame"
      onLoad={postRunMessage}
    />
  );
}
