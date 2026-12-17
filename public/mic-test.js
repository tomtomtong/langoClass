const recordButton = document.querySelector("#record");
const statusText = document.querySelector("#status");
const duration = document.querySelector("#duration");
const results = document.querySelector("#results");
const baselinePlayer = document.querySelector("#baseline");
const denoisedPlayer = document.querySelector("#denoised");
const gatedPlayer = document.querySelector("#gated");
const players = [baselinePlayer, denoisedPlayer, gatedPlayer];

const MAX_SECONDS = 30;
let capture = null;

function showDuration(seconds) {
  const elapsed = Math.min(MAX_SECONDS, Math.floor(seconds));
  duration.textContent = `0:${String(elapsed).padStart(2, "0")}`;
  duration.dateTime = `PT${elapsed}S`;
}

function waitForWorklet(node, message, trigger) {
  return new Promise((resolve, reject) => {
    const end = (error) => {
      clearTimeout(timer);
      node.port.removeEventListener("message", receive);
      node.removeEventListener("processorerror", onError);
      if (error) reject(error);
      else resolve();
    };
    const receive = ({ data }) => {
      if (message === "ready" && typeof data?.denoiseReady === "boolean") {
        end(data.denoiseReady ? null : new Error("RNNoise could not initialize"));
      } else if (message === "flushed" && data === "flushed") {
        end();
      }
    };
    const onError = () => end(new Error("The audio processor stopped"));
    const timer = setTimeout(() => end(new Error("The audio processor timed out")), 2000);
    node.port.addEventListener("message", receive);
    node.addEventListener("processorerror", onError);
    node.port.start();
    trigger?.();
  });
}

function updatePlayback(player, context, pcm) {
  const buffer = float32MonoToAudioBuffer(context, pcm, context.sampleRate);
  const url = URL.createObjectURL(new Blob([audioBufferToWavArrayBuffer(buffer)], { type: "audio/wav" }));
  if (player.src) URL.revokeObjectURL(player.src);
  player.src = url;
}

async function startComparison() {
  recordButton.disabled = true;
  statusText.textContent = "準備咪高峰同降噪模組…";
  players.forEach(player => player.pause());
  showDuration(0);
  const session = { baseline: [], denoised: [], gated: [], trim: null, samples: 0, stream: null, context: null, node: null };
  try {
    session.stream = await getBuzzinMicrophoneStream();
    const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
    session.context = new AudioContextCtor({ sampleRate: 48000 });
    const context = session.context;
    if (!context.audioWorklet || context.sampleRate !== 48000) throw new Error("Unsupported AudioWorklet");
    const [, response] = await Promise.all([
      context.audioWorklet.addModule("/mic-capture-worklet.js"),
      fetch("/vendor/rnnoise/rnnoise.wasm", { signal: AbortSignal.timeout(5000) }),
      context.resume(),
    ]);
    if (!response.ok) throw new Error("RNNoise download failed");
    const source = context.createMediaStreamSource(session.stream);
    const sink = context.createGain();
    sink.gain.value = 0;
    sink.connect(context.destination);

    session.node = new AudioWorkletNode(context, "lango-mic-capture", {
      processorOptions: { compare: true, wasmBinary: await response.arrayBuffer() },
    });
    session.node.port.onmessage = ({ data }) => {
      if (data instanceof Float32Array) session.gated.push(data);
      else if (data?.denoised instanceof Float32Array) session.denoised.push(data.denoised);
      else if (typeof data === "object" && data && "trim" in data) session.trim = data.trim;
      else if (data?.baseline instanceof Float32Array) {
        session.baseline.push(data.baseline);
        session.samples += data.baseline.length;
      }
    };
    await waitForWorklet(session.node, "ready");
    source.connect(session.node).connect(sink);

    results.hidden = true;
    capture = session;
    session.clock = setInterval(() => showDuration(session.samples / context.sampleRate), 200);
    session.limit = setTimeout(stopComparison, MAX_SECONDS * 1000);
    recordButton.textContent = "停止錄音";
    statusText.textContent = "錄音中。拎近手機講一句，可以叫隔籬嘅人同時講嘢，再撳停止。";
  } catch (error) {
    await releaseCapture(session);
    statusText.textContent = error.name === "NotAllowedError"
      ? "請喺瀏覽器允許咪高峰權限，再試一次。"
      : "未能開始測試。請確認咪高峰已連接，或者重新載入再試。";
  } finally {
    recordButton.disabled = false;
  }
}

async function releaseCapture(session) {
  clearInterval(session.clock);
  clearTimeout(session.limit);
  session.stream?.getTracks().forEach(track => track.stop());
  session.node?.port.close();
  if (session.context && session.context.state !== "closed") await session.context.close().catch(() => {});
}

async function stopComparison() {
  const session = capture;
  if (!session) return;
  capture = null;
  recordButton.disabled = true;
  clearInterval(session.clock);
  statusText.textContent = "準備播放…";
  try {
    await waitForWorklet(session.node, "flushed", () => session.node.port.postMessage("flush"));
    const baseline = mergeFloat32Arrays(session.baseline);
    const denoised = mergeFloat32Arrays(session.denoised);
    let gated = mergeFloat32Arrays(session.gated);
    if (!baseline.length || baseline.length !== denoised.length || gated.length !== denoised.length) {
      throw new Error("Incomplete recording");
    }
    if (session.trim) gated = gated.subarray(session.trim.start, session.trim.end);
    updatePlayback(baselinePlayer, session.context, baseline);
    updatePlayback(denoisedPlayer, session.context, denoised);
    updatePlayback(gatedPlayer, session.context, gated);
    showDuration(baseline.length / session.context.sampleRate);
    results.hidden = false;
    const rate = session.context.sampleRate;
    statusText.textContent = session.trim
      ? `錄音完成。剪頭尾後保留 ${(session.trim.start / rate).toFixed(1)} 至 ${(session.trim.end / rate).toFixed(1)} 秒。`
      : "錄音完成。聽唔到清楚人聲，所以冇剪頭尾。";
  } catch {
    statusText.textContent = "未能完成比較，請再錄一次。";
  } finally {
    await releaseCapture(session);
    recordButton.textContent = "再錄一次";
    recordButton.disabled = false;
  }
}

recordButton.addEventListener("click", () => capture ? stopComparison() : startComparison());
players.forEach(player => player.addEventListener("play", () => {
  players.forEach(other => { if (other !== player) other.pause(); });
}));
