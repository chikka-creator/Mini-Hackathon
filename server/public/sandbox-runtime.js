(() => {
  'use strict';

  let hasExecuted = false;

  function formatArg(arg) {
    if (typeof arg === 'string') return arg;
    if (arg instanceof Error) return `${arg.name}: ${arg.message}`;
    try {
      return JSON.stringify(arg);
    } catch {
      return String(arg);
    }
  }

  function runPayload(payload) {
    const { runId, html, css, js, tests, shouldRunTests } = payload;
    const logs = [];

    const pushLog = (level, args) => {
      logs.push({
        level,
        text: Array.from(args).map(formatArg).join(' '),
      });
    };

    const origLog = console.log;
    const origWarn = console.warn;
    const origError = console.error;

    console.log = (...args) => {
      pushLog('log', args);
      origLog.apply(console, args);
    };
    console.warn = (...args) => {
      pushLog('warn', args);
      origWarn.apply(console, args);
    };
    console.error = (...args) => {
      pushLog('error', args);
      origError.apply(console, args);
    };

    window.addEventListener('error', (evt) => {
      pushLog('error', [evt.message || 'Runtime error']);
    });

    // Capture DOMContentLoaded listeners registered by beginner code since sandbox.html already loaded
    const dclCallbacks = [];
    const origDocAddEvent = document.addEventListener.bind(document);
    document.addEventListener = (type, listener, options) => {
      if (type === 'DOMContentLoaded' && typeof listener === 'function') {
        dclCallbacks.push(listener);
        return;
      }
      return origDocAddEvent(type, listener, options);
    };

    try {
      const styleEl = document.createElement('style');
      styleEl.textContent = typeof css === 'string' ? css : '';
      document.head.appendChild(styleEl);

      const parsed = new DOMParser().parseFromString(
        typeof html === 'string' ? html : '',
        'text/html'
      );

      // Include any <style> placed in <head> if participant pasted full HTML document
      for (const headStyle of Array.from(parsed.head.querySelectorAll('style'))) {
        const cloned = document.createElement('style');
        cloned.textContent = headStyle.textContent;
        document.head.appendChild(cloned);
      }

      // Extract inline <script> blocks from HTML so beginners who put <script> in index.html still work
      const inlineScripts = [];
      for (const scriptNode of Array.from(parsed.body.querySelectorAll('script'))) {
        if (!scriptNode.src && scriptNode.textContent) {
          inlineScripts.push(scriptNode.textContent);
        }
        scriptNode.remove();
      }

      const importedNodes = Array.from(parsed.body.childNodes).map((node) =>
        document.importNode(node, true)
      );
      document.body.replaceChildren(...importedNodes);

      const combinedJs = [...inlineScripts, typeof js === 'string' ? js : ''].join('\n');
      if (combinedJs.trim().length > 0) {
        try {
          const userFn = new Function(combinedJs);
          userFn();
          for (const cb of dclCallbacks) {
            cb(new Event('DOMContentLoaded'));
          }
        } catch (err) {
          pushLog('error', [err instanceof Error ? err.message : String(err)]);
        }
      }

      let testResults = [];
      if (shouldRunTests && Array.isArray(tests)) {
        testResults = tests.map((test) => {
          try {
            const checker = new Function(test.checkFnSource);
            const outcome = checker();
            if (outcome && typeof outcome === 'object' && 'passed' in outcome) {
              return {
                id: test.id,
                label: test.label,
                passed: Boolean(outcome.passed),
                error: outcome.error ? String(outcome.error) : null,
              };
            }
            return { id: test.id, label: test.label, passed: Boolean(outcome), error: null };
          } catch (err) {
            return {
              id: test.id,
              label: test.label,
              passed: false,
              error: err instanceof Error ? err.message : String(err),
            };
          }
        });
      }

      window.parent.postMessage(
        {
          type: 'WEBHACK_RESULT',
          runId,
          testResults,
          logs,
        },
        '*'
      );
    } catch (fatalErr) {
      window.parent.postMessage(
        {
          type: 'WEBHACK_RESULT',
          runId,
          testResults: [],
          logs: [
            {
              level: 'error',
              text: fatalErr instanceof Error ? fatalErr.message : String(fatalErr),
            },
          ],
        },
        '*'
      );
    }
  }

  window.addEventListener('message', (event) => {
    if (event.source !== window.parent) return;
    const data = event.data;
    if (!data || data.type !== 'WEBHACK_RUN' || hasExecuted) return;
    hasExecuted = true;
    runPayload(data);
  });

  window.parent.postMessage({ type: 'WEBHACK_READY' }, '*');
})();
