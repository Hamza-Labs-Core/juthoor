// A test that gets stuck says where, and ends: after a while a second thread stops the first one and prints the lines it is on
import { Worker } from 'node:worker_threads';
export const guard = (seconds, more = () => '') => { const w = new Worker(`
  const { Session } = require('node:inspector'), { workerData } = require('node:worker_threads');
  setTimeout(() => { const s = new Session(); s.connectToMainThread(); const end = () => process.kill(process.pid, 'SIGKILL');
    s.on('Debugger.paused', m => { console.error = () => {}; require('node:fs').writeSync(2, 'STUCK at\\n' + m.params.callFrames.slice(0, 25).map(f => '  ' + f.functionName + ' ' + f.url.split('/').slice(-3).join('/') + ':' + (f.location.lineNumber + 1) + ':' + f.location.columnNumber).join('\\n') + '\\n'); s.post('Debugger.evaluateOnCallFrame', { callFrameId: m.params.callFrames[0].callFrameId, expression: 'globalThis.guarded?.()' }, (e, r) => { require('node:fs').writeSync(2, String(r?.result?.value) + '\\n'); end(); }); });
    s.post('Debugger.enable', () => s.post('Debugger.pause')); setTimeout(() => { require('node:fs').writeSync(2, 'STUCK outside the script\\n'); end(); }, 8000); }, workerData * 1000);`, { eval: true, workerData: seconds }); w.unref(); globalThis.guarded = more; };
