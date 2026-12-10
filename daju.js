"use strict";

const app = document.getElementById("daju-app");
const catMover = document.getElementById("cat-mover");
const portrait = document.getElementById("daju-portrait");
const replayArrival = document.getElementById("replay-arrival");
const arrivalAction = document.getElementById("arrival-action");
const chatPanel = document.getElementById("chat-panel");
const chatLog = document.getElementById("chat-log");
const chatMode = document.getElementById("chat-mode");
const chatStatus = document.getElementById("chat-status");
const chatForm = document.getElementById("chat-form");
const chatInput = document.getElementById("chat-input");
const sendButton = document.getElementById("send-message");
const movieChoice = document.getElementById("movie-choice");
const watchMovie = document.getElementById("watch-movie");
const skipMovie = document.getElementById("skip-movie");
const movieDialog = document.getElementById("movie-dialog");
const movie = document.getElementById("cat-movie");
const movieStatus = document.getElementById("movie-status");
const retryMovie = document.getElementById("retry-movie");
let movieWaitTimer;
const deepSeekKey = typeof dajuDeepSeekKey === "string" ? dajuDeepSeekKey.trim() : "";
const deepSeekEndpoint = "https://api.deepseek.com/chat/completions";
const deepSeekCharacter = [
  "你是大橘，一只戴橘子帽的虎斑猫，是圣诞幸运大转盘里的聊天伙伴。",
  "自然地用中文聊天，温暖、俏皮、简短。奖励是两个小蛋糕和十二杯奶茶。可以把想要的链接发给男朋友，也可以让他自己选。",
  "《何须问》MV 由网页里的播放器播放。你可以告诉用户点「看」，不要声称能替用户操作网页、发送消息或完成兑奖。",
  "用户明确要求查资料，或询问实时天气、新闻等时，先用网页搜索，根据来源回答。缺少必要地点时先问清。",
  "查询时效信息时把具体日期加到搜索词里，核对来源覆盖所需日期。查不到可靠数据就说明情况，不要猜测。回复使用纯文本，来源由界面显示。",
].join("\n");
const transcript = [];
let failedMessage;
const arrivalOptions = new URLSearchParams(location.hash.slice(1));
const soundId = arrivalOptions.get("sound");
const soundAllowed = !arrivalOptions.has("quiet");
let soundChannel = soundId && /^[\da-f-]{36}$/i.test(soundId) && "BroadcastChannel" in window
  ? new BroadcastChannel(`daju-arrival-${soundId}`)
  : null;
let stopSound;
let arrivalRun = 0;

function stopArrivalSound() {
  if (soundChannel) {
    soundChannel.postMessage("stop");
    soundChannel.close();
    soundChannel = null;
  }
  stopSound?.();
  stopSound = null;
}

function revealChat() {
  app.classList.remove("is-preparing", "is-arriving");
  app.classList.add("is-ready");
  chatPanel.inert = false;
  arrivalAction.textContent = "重播出场";
  stopArrivalSound();
}

const runSheet = new Image();
runSheet.src = "daju-run.webp";
const arrivalImages = Promise.allSettled([portrait.decode?.(), runSheet.decode?.()]);

async function playArrival(playSoundHere = false) {
  const currentRun = ++arrivalRun;
  app.classList.remove("is-ready");
  app.classList.add("is-preparing");
  chatPanel.inert = true;
  arrivalAction.textContent = "跳过出场";

  let loadTimeout;
  await Promise.race([arrivalImages, new Promise(resolve => { loadTimeout = setTimeout(resolve, 3000); })]);
  clearTimeout(loadTimeout);
  if (currentRun !== arrivalRun) return;

  app.classList.remove("is-preparing");
  app.classList.add("is-arriving");
  if (soundChannel) soundChannel.postMessage("start");
  if (playSoundHere) stopSound = dajuSound.play();
  const arrival = catMover.getAnimations?.().find(animation => animation.animationName === "cat-journey");
  if (arrival) await arrival.finished.catch(() => {});
  if (currentRun === arrivalRun) revealChat();
}

replayArrival.hidden = false;
replayArrival.addEventListener("click", () => {
  if (app.classList.contains("is-ready")) {
    if (soundAllowed) dajuSound.unlock();
    playArrival(soundAllowed);
    return;
  }
  arrivalRun++;
  revealChat();
});
playArrival();
window.addEventListener("pagehide", stopArrivalSound);

function addSources(bubble, sources) {
  if (!Array.isArray(sources)) return;
  const links = document.createElement("ul");
  links.className = "message-sources";
  links.setAttribute("aria-label", "搜索来源");
  const rendered = new Set();
  for (const source of sources) {
    if (typeof source?.url !== "string") continue;
    let url;
    try {
      url = new URL(source.url);
    } catch {
      continue;
    }
    if (!["https:", "http:"].includes(url.protocol) || url.username || url.password || rendered.has(url.href)) continue;
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = url.href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = typeof source.title === "string" && source.title.trim() ? source.title.trim().slice(0, 120) : url.hostname;
    item.append(link);
    links.append(item);
    rendered.add(url.href);
    if (rendered.size === 4) break;
  }
  if (links.childElementCount) bubble.append(links);
}

function addMessage(role, content, sources) {
  const row = document.createElement("div");
  row.className = `message-row message-row--${role === "user" ? "user" : "cat"}`;
  if (role === "assistant") {
    const avatar = document.createElement("div");
    avatar.className = "cat-avatar";
    avatar.setAttribute("aria-hidden", "true");
    row.append(avatar);
  }
  const bubble = document.createElement("div");
  bubble.className = "message";
  const paragraph = document.createElement("p");
  paragraph.textContent = content;
  bubble.append(paragraph);
  addSources(bubble, sources);
  row.append(bubble);
  chatLog.append(row);
  chatLog.scrollTop = chatLog.scrollHeight;
}

function updateStatus(text) {
  chatStatus.textContent = text;
  chatStatus.hidden = !text;
}

function localReply(messages) {
  const latest = messages.at(-1).content;
  if (/奶茶|蛋糕|奖励|礼物|转盘/.test(latest)) return "我替你记着呢，2 个小蛋糕和 12 杯奶茶！第一杯你想喝什么口味？";
  if (/圣诞|元旦|双旦|新年/.test(latest)) return "双旦快乐！祝你冬天有热奶茶，拆礼物的时候也有惊喜。";
  if (/名字|是谁|大橘|你好|嗨|喵/.test(latest)) return "喵，我是大橘！这顶橘子帽是不是很适合我？";
  if (/难过|累|不开心|烦/.test(latest)) return "来我这儿坐一会儿吧。想说的时候，大橘就在这儿听。";
  if (/谢谢|感谢/.test(latest)) return "不客气！大橘把祝福都留给你。";
  return "喵，我在听。今天有没有发生一件让你开心的小事？";
}

async function sendDeepSeek(options) {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(deepSeekEndpoint, options);
      if (attempt || ![500, 502, 503, 504].includes(response.status)) return response;
      await response.body?.cancel();
    } catch (error) {
      if (attempt || options.signal.aborted) throw error;
    }
    await new Promise(resolve => setTimeout(resolve, 500));
  }
}

async function requestReply(messages) {
  if (!deepSeekKey) return { content: localReply(messages) };

  const history = messages.slice(-12).map(message => ({
    role: message.role,
    content: message.content.slice(0, 600),
  }));
  const firstUser = history.findIndex(message => message.role === "user");
  const day = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 45000);
  try {
    let response;
    try {
      response = await sendDeepSeek({
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${deepSeekKey}` },
        body: JSON.stringify({
          model: "deepseek-flash",
          messages: [
            { role: "system", content: `${deepSeekCharacter}\n当前北京时间日期是 ${day}。涉及其他时区时按当地日期理解。` },
            ...history.slice(firstUser),
          ],
          thinking: { type: "disabled" },
          tools: [{ type: "deepseek_web_search" }],
          max_tokens: 600,
          stream: false,
        }),
        signal: controller.signal,
      });
    } catch {
      throw new Error(controller.signal.aborted
        ? "大橘等回复等太久了，可以再试一次。"
        : "大橘的聊天服务暂时无法访问，可以再试一次。");
    }
    if (response.status === 401) throw new Error("大橘的聊天密钥需要检查。");
    if (response.status === 402) throw new Error("大橘的聊天余额用完了。");
    if (response.status === 429) throw new Error("大橘现在有点忙，可以稍后再试。");
    if (!response.ok) throw new Error("大橘暂时没连上，可以再试一次。");
    const data = await response.json();
    const message = data.choices?.[0]?.message;
    const reply = message?.content;
    if (typeof reply !== "string" || !reply.trim()) throw new Error("大橘没有收到完整的回复，可以再试一次。");
    const sources = Array.isArray(message.annotations) ? message.annotations
      .filter(annotation => annotation?.type === "url_citation")
      .map(annotation => annotation.url_citation) : [];
    return { content: reply.trim(), sources };
  } finally {
    clearTimeout(timeout);
  }
}

if (deepSeekKey) chatMode.textContent = "DeepSeek 在线";

chatForm.addEventListener("submit", async event => {
  event.preventDefault();
  if (sendButton.disabled) return;

  const content = chatInput.value.trim();
  if (!content) return;

  const userMessage = { role: "user", content };
  const messages = [...transcript, userMessage];
  chatInput.value = "";
  sendButton.disabled = true;
  if (failedMessage !== content) addMessage(userMessage.role, userMessage.content);
  failedMessage = null;
  updateStatus("大橘正在想…");

  try {
    const { content, sources } = await requestReply(messages);
    addMessage("assistant", content, sources);
    transcript.push(userMessage, { role: "assistant", content });
    updateStatus("");
  } catch (error) {
    failedMessage = content;
    updateStatus(error instanceof Error && error.message.startsWith("大橘")
      ? error.message
      : "大橘暂时没连上。可以再试一次。");
    if (!chatInput.value) chatInput.value = content;
  } finally {
    sendButton.disabled = false;
  }
});

function updateMovieStatus(text, canRetry = false) {
  movieStatus.textContent = text;
  movieStatus.hidden = !text;
  retryMovie.hidden = !canRetry;
}

function clearMovieWait() {
  clearTimeout(movieWaitTimer);
  movieWaitTimer = undefined;
}

function waitForMovie() {
  if (!movieDialog.open || movieWaitTimer !== undefined) return;
  updateMovieStatus("正在缓冲…");
  movieWaitTimer = setTimeout(() => {
    movieWaitTimer = undefined;
    updateMovieStatus("视频还在缓冲，可以重试或去 B 站播放。", true);
  }, 6000);
}

function showMovieError() {
  clearMovieWait();
  if (movieDialog.open) updateMovieStatus("视频暂时加载失败，可以重试或去 B 站播放。", true);
}

function playMovie() {
  if (movie.paused) waitForMovie();
  movie.play().catch(error => {
    if (!movieDialog.open || error.name === "AbortError") return;
    if (error.name === "NotAllowedError") {
      clearMovieWait();
      updateMovieStatus("点播放器里的播放键继续。");
    } else {
      showMovieError();
    }
  });
}

watchMovie.addEventListener("click", () => {
  movieDialog.showModal();
  if (movie.error) movie.load();
  playMovie();
});

retryMovie.addEventListener("click", () => {
  clearMovieWait();
  movie.load();
  playMovie();
  movie.focus();
});

skipMovie.addEventListener("click", () => {
  movieChoice.hidden = true;
  const reply = "好呀，那我们聊会儿。";
  addMessage("assistant", reply);
  chatInput.focus();
});

movie.addEventListener("waiting", waitForMovie);
movie.addEventListener("playing", () => {
  clearMovieWait();
  updateMovieStatus("");
});
movie.addEventListener("error", showMovieError);
movieDialog.addEventListener("close", () => {
  clearMovieWait();
  movie.pause();
  updateMovieStatus("");
});
