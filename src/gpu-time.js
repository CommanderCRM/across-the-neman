// WebGL returns nanoseconds asynchronously. Keep rows by reference so a
// delayed result can never be attributed to the next rendered frame.
export function gpuTimer(gl) {
  const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const pending = [];
  let current;
  function poll(discard = false) {
    if (!ext) {
      return;
    }
    const invalid = discard || gl.isContextLost() || gl.getParameter(ext.GPU_DISJOINT_EXT);
    while (pending.length) {
      const { query, row } = pending[0];
      if (!invalid) {
        if (!gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) {
          break;
        }
        const ns = gl.getQueryParameter(query, gl.QUERY_RESULT);
        if (Number.isFinite(ns) && ns > 0) {
          row[10] = Math.round(ns / 10000) / 100;
        }
      }
      gl.deleteQuery(query);
      pending.shift();
    }
  }
  return {
    available: !!ext,
    begin() {
      if (!ext || gl.isContextLost()) {
        return;
      }
      poll();
      if (pending.length >= 12) {
        return;
      }
      current = gl.createQuery();
      if (current) {
        gl.beginQuery(ext.TIME_ELAPSED_EXT, current);
      }
    },
    end(row) {
      if (!current) {
        return;
      }
      gl.endQuery(ext.TIME_ELAPSED_EXT);
      pending.push({ query: current, row });
      current = null;
    },
    finish() {
      poll();
      poll(true);
    },
  };
}
