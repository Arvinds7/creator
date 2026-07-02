// ── State ────────────────────────────────────────────────────
let appState = {
  user: null,
  channel: null,
  channelId: null,
  channelTitle: null,
  channelHandle: null,
  subscriberCount: 0,
  viewCount: 0,
  videoCount: 0,
  recentVideos: [],
  chatHistory: [],
  tasks: [],
  plannerItems: [],
};

// ── Landing Page Navigation ──────────────────────────────────
function openLogin() {
  showPage("login");
}

function openSignup() {
  showPage("signup");
}

function openConnect() {
  showPage("connect");
}

// ── Page Router ──────────────────────────────────────────────
function showPage(id) {
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  const target = document.getElementById("page-" + id);
  if (target) target.classList.add("active");

  const nav = document.getElementById("mainNav");
  if (id === "landing" || id === "dashboard") {
    nav.style.display = "block";
  } else {
    nav.style.display = "none";
  }
  window.scrollTo(0, 0);
}

// ── Auth Handlers ────────────────────────────────────────────
function handleGoogleAuth() {
  // We remove the fake login. 
  // You can add real Google OAuth here later if you want.
  alert("Google Auth is not connected to the backend yet. Please use email and password.");
}

function setUser(u) {
  appState.user = u;
  const btn = document.getElementById("navUserBtn");
  const links = document.getElementById("navLinks");
  const actions = document.getElementById("navActions");
  if (btn) {
    btn.classList.remove("hidden");
    document.getElementById("navUsername").textContent = u.name;
    document.getElementById("navAvatar").textContent = u.avatar;
  }
  if (links) links.classList.add("hidden");
  if (actions) actions.classList.add("hidden");
}

function handleLogout() {
  appState = {
    user: null, channel: null, channelId: null, channelTitle: null, channelHandle: null,
    subscriberCount: 0, viewCount: 0, videoCount: 0, recentVideos: [],
    chatHistory: [], tasks: [], plannerItems: []
  };
  const btn = document.getElementById("navUserBtn");
  const links = document.getElementById("navLinks");
  const actions = document.getElementById("navActions");
  if (btn) btn.classList.add("hidden");
  if (links) links.classList.remove("hidden");
  if (actions) actions.classList.remove("hidden");
  showPage("landing");
}

// ── YouTube Connect ───────────────────────────────────────────
async function handleYouTubeConnect() {
  const btn = document.querySelector(".btn-youtube");
  const input = prompt(
    "Enter your YouTube channel handle, URL, or channel ID:\n\n" +
    "Examples:\n  @YourChannel\n  https://youtube.com/@YourChannel\n  UCxxxxxxxxxxxxxxxxxxxxxx"
  );
  if (!input || !input.trim()) return;

  btn.textContent = "🔄 Connecting...";
  btn.disabled = true;

  try {
    const res = await fetch("/api/connect-channel", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ input: input.trim() }),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error);

    applyChannelData(json.data);
    initDashboard();
    showPage("dashboard");
  } catch (err) {
    alert("❌ " + err.message);
    btn.innerHTML = `<svg width="20" height="20" viewBox="0 0 24 24" fill="white"><path d="M23.5 6.19a3.02 3.02 0 00-2.12-2.14C19.54 3.5 12 3.5 12 3.5s-7.54 0-9.38.55A3.02 3.02 0 00.5 6.19C0 8.04 0 12 0 12s0 3.96.5 5.81a3.02 3.02 0 002.12 2.14C4.46 20.5 12 20.5 12 20.5s7.54 0 9.38-.55a3.02 3.02 0 002.12-2.14C24 15.96 24 12 24 12s0-3.96-.5-5.81zM9.75 15.5v-7l6.5 3.5-6.5 3.5z"/></svg> Connect with YouTube`;
    btn.disabled = false;
  }
}

function applyChannelData({ channel, videos }) {
  const s = channel.statistics;
  const sn = channel.snippet;

  appState.channel = channel;
  appState.channelId = channel.id;
  appState.channelTitle = sn.title;
  appState.channelHandle = sn.customUrl || ("@" + sn.title);
  appState.subscriberCount = parseInt(s.subscriberCount || 0);
  appState.viewCount = parseInt(s.viewCount || 0);
  appState.videoCount = parseInt(s.videoCount || 0);
  appState.recentVideos = videos;

  if (appState.user) {
    document.getElementById("sidebarName").textContent = sn.title;
    document.getElementById("sidebarAvatar").textContent = sn.title[0].toUpperCase();
    document.getElementById("navAvatar").textContent = sn.title[0].toUpperCase();
    document.getElementById("navUsername").textContent = sn.title;
  }
}

// ── Dashboard Init ────────────────────────────────────────────
function initDashboard() {
  renderWelcome();
  renderMetrics();
  renderOverviewCards();
  renderReport();
  generateDefaultTasks();
  renderTasks();
  renderAchievements();
}

function renderWelcome() {
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const name = appState.channelTitle || appState.user?.name || "Creator";
  document.getElementById("welcomeMsg").textContent = `${greeting}, ${name} 👋`;
  document.getElementById("dashDate").textContent = new Date().toLocaleDateString("en-US", {
    weekday: "long", year: "numeric", month: "long", day: "numeric"
  });
}

function renderMetrics() {
  const sub = appState.subscriberCount;
  const view = appState.viewCount;
  const vids = appState.videoCount;
  const avgViews = vids > 0 ? Math.round(view / vids) : 0;

  const score = Math.min(99, Math.max(40, Math.round(
    (sub > 0 ? Math.log10(sub) * 15 : 40) +
    (avgViews > 0 ? Math.log10(avgViews) * 8 : 0)
  )));

  document.getElementById("headerScore").textContent = `${score}/100`;

  const grid = document.getElementById("metricsGrid");
  grid.innerHTML = `
    <div class="metric-card">
      <div class="metric-icon">👥</div>
      <div class="metric-val">${fmt(sub)}</div>
      <div class="metric-label">Subscribers</div>
    </div>
    <div class="metric-card">
      <div class="metric-icon">👁️</div>
      <div class="metric-val">${fmt(view)}</div>
      <div class="metric-label">Total Views</div>
    </div>
    <div class="metric-card">
      <div class="metric-icon">🎬</div>
      <div class="metric-val">${fmt(vids)}</div>
      <div class="metric-label">Videos Published</div>
    </div>
    <div class="metric-card">
      <div class="metric-icon">📈</div>
      <div class="metric-val">${fmt(avgViews)}</div>
      <div class="metric-label">Avg Views / Video</div>
    </div>
  `;
}

function renderOverviewCards() {
  const topVideo = appState.recentVideos.sort((a, b) =>
    parseInt(b.statistics?.viewCount || 0) - parseInt(a.statistics?.viewCount || 0)
  )[0];

  document.getElementById("priorityTask").textContent =
    topVideo
      ? `Your top recent video "${topVideo.snippet.title.slice(0, 50)}..." got ${fmt(topVideo.statistics.viewCount)} views. Analyze it to replicate success.`
      : "Connect your channel and post consistently. Aim for at least 1 video this week.";

  document.getElementById("latestNotif").innerHTML =
    `<strong>${appState.channelTitle}</strong> has ${fmt(appState.subscriberCount)} subscribers and ${fmt(appState.videoCount)} videos. Your AI report is ready below.`;
}

// ── Daily Report ──────────────────────────────────────────────
function renderReport() {
  const videos = appState.recentVideos;
  const sub = appState.subscriberCount;
  const vids = appState.videoCount;

  let topVideosHtml = "";
  const sorted = [...videos].sort((a, b) =>
    parseInt(b.statistics?.viewCount || 0) - parseInt(a.statistics?.viewCount || 0)
  ).slice(0, 5);

  sorted.forEach(v => {
    const views = fmt(parseInt(v.statistics?.viewCount || 0));
    const likes = fmt(parseInt(v.statistics?.likeCount || 0));
    const thumb = v.snippet?.thumbnails?.medium?.url || "";
    topVideosHtml += `
      <div class="report-video-row">
        ${thumb ? `<img src="${thumb}" alt="" class="report-thumb"/>` : ""}
        <div class="report-video-info">
          <div class="report-video-title">${v.snippet?.title || "Untitled"}</div>
          <div class="report-video-stats">👁️ ${views} views &nbsp;·&nbsp; 👍 ${likes} likes</div>
        </div>
      </div>
    `;
  });

  let postingNote = "";
  if (vids > 0 && videos.length >= 2) {
    const dates = videos.map(v => new Date(v.snippet.publishedAt)).sort((a, b) => b - a);
    const daysBetween = (dates[0] - dates[dates.length - 1]) / (1000 * 60 * 60 * 24);
    const freq = daysBetween / (videos.length - 1);
    if (freq < 3) postingNote = "🟢 Posting frequently — great consistency!";
    else if (freq < 7) postingNote = "🟡 Posting weekly — try to increase to 2-3x/week.";
    else postingNote = "🔴 Posting infrequently — consistency is key for growth.";
  } else {
    postingNote = "📌 Not enough video data yet to judge posting frequency.";
  }

  const grid = document.getElementById("reportGrid");
  grid.innerHTML = `
    <div class="report-card">
      <h3>📊 Channel Health</h3>
      <div class="report-stat-row"><span>Subscribers</span><strong>${fmt(sub)}</strong></div>
      <div class="report-stat-row"><span>Total Videos</span><strong>${fmt(vids)}</strong></div>
      <div class="report-stat-row"><span>Total Views</span><strong>${fmt(appState.viewCount)}</strong></div>
      <div class="report-stat-row"><span>Avg Views/Video</span><strong>${fmt(vids > 0 ? Math.round(appState.viewCount / vids) : 0)}</strong></div>
    </div>
    <div class="report-card">
      <h3>📅 Posting Frequency</h3>
      <p>${postingNote}</p>
      <p style="margin-top:8px; opacity:.7; font-size:.9rem">Based on your last ${videos.length} uploads.</p>
    </div>
    <div class="report-card report-card-wide">
      <h3>🎬 Your Top Performing Videos</h3>
      ${topVideosHtml || "<p>No videos found yet. Start uploading!</p>"}
    </div>
    <div class="report-card">
      <h3>💡 AI Recommendations</h3>
      <ul class="report-tips">
        <li>✅ Aim for a hook in the first 5 seconds of every video</li>
        <li>✅ Use searchable keywords in your video titles</li>
        <li>✅ Add chapters to long-form videos to reduce drop-off</li>
        <li>✅ Reply to comments in the first hour after posting</li>
        <li>✅ Create a Shorts version of your best long video</li>
      </ul>
    </div>
  `;
}

// ── Content Planner ───────────────────────────────────────────
async function generatePlan() {
  const type = document.getElementById("plannerType").value;
  const grid = document.getElementById("plannerGrid");
  grid.innerHTML = `<div class="loading-spinner">🤖 AI is building your ${type} plan...</div>`;

  try {
    const res = await fetch("/api/generate-plan", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type,
        channelTitle: appState.channelTitle,
        subscriberCount: appState.subscriberCount,
      }),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error);

    appState.plannerItems = json.items;
    renderPlanner(json.items);
  } catch (err) {
    grid.innerHTML = `<div class="error-msg">❌ ${err.message}</div>`;
  }
}

function renderPlanner(items) {
  const grid = document.getElementById("plannerGrid");
  if (!items || items.length === 0) { grid.innerHTML = "<p>No plan generated.</p>"; return; }
  grid.innerHTML = items.map(item => `
    <div class="plan-item">
      <div class="plan-day">${item.day}</div>
      <div class="plan-format badge-${(item.format || "Long-form").toLowerCase().replace(/[^a-z]/g, "")}">${item.format || "Video"}</div>
      <div class="plan-title">${item.title}</div>
      <div class="plan-hook">💡 ${item.hook}</div>
      <div class="plan-tags">${(item.tags || []).map(t => `<span>#${t.replace(/^#/, "")}</span>`).join(" ")}</div>
    </div>
  `).join("");
}

// ── Video Analyzer ────────────────────────────────────────────
async function analyzeVideo() {
  const urlInput = document.getElementById("videoUrl").value.trim();
  const result = document.getElementById("analyzerResult");
  if (!urlInput) { alert("Please enter a YouTube video URL."); return; }

  const videoId = extractVideoId(urlInput);
  if (!videoId) { alert("Invalid YouTube URL. Use youtube.com/watch?v=..."); return; }

  result.classList.remove("hidden");
  result.innerHTML = "<div class='loading-spinner'>🤖 Fetching video data...</div>";

  try {
    const res = await fetch("/api/analyze-video", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ videoId }),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error);

    const v = json.video;
    const audit = json.audit;
    const thumb = v.thumbnails?.medium?.url || "";

    result.innerHTML = `
      <div class="audit-header">
        ${thumb ? `<img src="${thumb}" class="audit-thumb" alt=""/>` : ""}
        <div>
          <h3>${v.title}</h3>
          <p style="opacity:.6">${new Date(v.publishedAt).toLocaleDateString()}</p>
          <div class="audit-quick-stats">
            <span>👁️ ${fmt(v.viewCount)}</span>
            <span>👍 ${fmt(v.likeCount)}</span>
            <span>💬 ${fmt(v.commentCount)}</span>
          </div>
        </div>
      </div>
      ${audit ? `
      <div class="audit-scores">
        <div class="score-pill">
          <div class="score-pill-num ${audit.titleScore >= 7 ? 'good' : audit.titleScore >= 4 ? 'warn' : 'bad'}">${audit.titleScore}/10</div>
          <div class="score-pill-label">Title</div>
        </div>
        <div class="score-pill">
          <div class="score-pill-num ${audit.seoScore >= 7 ? 'good' : audit.seoScore >= 4 ? 'warn' : 'bad'}">${audit.seoScore}/10</div>
          <div class="score-pill-label">SEO</div>
        </div>
        <div class="score-pill">
          <div class="score-pill-num ${audit.overallScore >= 70 ? 'good' : audit.overallScore >= 50 ? 'warn' : 'bad'}">${audit.overallScore}/100</div>
          <div class="score-pill-label">Overall</div>
        </div>
      </div>
      <div class="audit-feedback">
        <p><strong>Title:</strong> ${audit.titleFeedback}</p>
        <p><strong>SEO:</strong> ${audit.seoFeedback}</p>
        <p><strong>Thumbnail tip:</strong> ${audit.thumbnailTip}</p>
        <p><strong>Hook suggestion:</strong> "${audit.hookSuggestion}"</p>
      </div>
      <div class="audit-tips">
        <h4>Top 3 Improvements</h4>
        ${(audit.topTips || []).map((t, i) => `<div class="audit-tip">${i + 1}. ${t}</div>`).join("")}
      </div>
      ` : `<p style="opacity:.6">AI audit unavailable, showing raw data above.</p>`}
    `;
  } catch (err) {
    result.innerHTML = `<div class="error-msg">❌ ${err.message}</div>`;
  }
}

// ── Trend Finder ──────────────────────────────────────────────
async function renderTrends() {
  const grid = document.getElementById("trendsGrid");
  grid.innerHTML = "<div class='loading-spinner'>🔥 Finding trends...</div>";

  try {
    const res = await fetch("/api/find-trends", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ niche: appState.channelTitle || "YouTube content" }),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error);

    const items = json.items;
    if (!items || items.length === 0) throw new Error("No trends returned.");

    grid.innerHTML = items.map(t => `
      <div class="trend-card">
        <div class="trend-top">
          <span class="trend-topic">${t.topic}</span>
          <span class="trend-badge ${(t.potential || "").toLowerCase()}">${t.potential}</span>
        </div>
        <div class="trend-title">"${t.titleIdea}"</div>
        <div class="trend-why">💡 ${t.why}</div>
      </div>
    `).join("");
  } catch (err) {
    grid.innerHTML = `<div class="error-msg">❌ ${err.message}</div>`;
  }
}

// ── Script Generator ──────────────────────────────────────────
async function generateScript() {
  const topic = document.getElementById("scriptTopic").value.trim();
  const style = document.getElementById("scriptStyle").value;
  const result = document.getElementById("scriptResult");
  if (!topic) { alert("Please enter a topic."); return; }

  result.classList.remove("hidden");
  result.innerHTML = "<div class='loading-spinner'>✍️ Writing your script...</div>";

  try {
    const res = await fetch("/api/generate-script", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        topic,
        style,
        channelTitle: appState.channelTitle,
        subscriberCount: appState.subscriberCount,
      }),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error);

    result.innerHTML = `
      <div class="script-output">
        <div class="script-actions">
          <button class="btn btn-ghost" onclick="copyScript()">📋 Copy Script</button>
        </div>
        <pre id="scriptText">${escapeHtml(json.script)}</pre>
      </div>
    `;
  } catch (err) {
    result.innerHTML = `<div class="error-msg">❌ ${err.message}</div>`;
  }
}

function copyScript() {
  const text = document.getElementById("scriptText")?.textContent || "";
  navigator.clipboard.writeText(text).then(() => alert("Script copied to clipboard!"));
}

// ── Competitor Tracker ────────────────────────────────────────
async function trackCompetitor() {
  const input = document.getElementById("competitorUrl").value.trim();
  const result = document.getElementById("competitorResult");
  if (!input) { alert("Enter a channel URL or @handle."); return; }

  result.classList.remove("hidden");
  result.innerHTML = "<div class='loading-spinner'>🕵️ Fetching competitor data...</div>";

  try {
    const res = await fetch("/api/analyze-competitor", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ input }),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error);

    const c = json.competitor;
    const thumb = c.thumbnails?.medium?.url || "";

    result.innerHTML = `
      <div class="competitor-header">
        ${thumb ? `<img src="${thumb}" class="competitor-avatar" alt=""/>` : ""}
        <div>
          <h3>${c.title}</h3>
          <a href="https://youtube.com/channel/${c.id}" target="_blank" class="channel-link">View Channel →</a>
        </div>
      </div>
      <div class="competitor-stats">
        <div class="c-stat"><strong>${fmt(c.subscriberCount)}</strong><span>Subscribers</span></div>
        <div class="c-stat"><strong>${fmt(c.totalViews)}</strong><span>Total Views</span></div>
        <div class="c-stat"><strong>${fmt(c.totalVids)}</strong><span>Videos</span></div>
        <div class="c-stat"><strong>${fmt(c.avgViews)}</strong><span>Avg Views</span></div>
      </div>
      <div class="competitor-top-videos">
        <h4>🏆 Top Videos</h4>
        ${json.topVideos.map(v => `
          <div class="comp-video-row">
            <img src="${v.thumbnail || ""}" class="comp-thumb" alt=""/>
            <div>
              <div class="comp-video-title">${v.title}</div>
              <div class="comp-video-views">👁️ ${fmt(v.viewCount)} views</div>
            </div>
          </div>
        `).join("")}
      </div>
      <div class="competitor-analysis">
        <h4>🤖 AI Growth Analysis</h4>
        <div class="analysis-text">${json.analysis.replace(/\n/g, "<br>")}</div>
      </div>
    `;
  } catch (err) {
    result.innerHTML = `<div class="error-msg">❌ ${err.message}</div>`;
  }
}

// ── AI Mentor Chat ────────────────────────────────────────────
async function sendChat() {
  const input = document.getElementById("chatInput");
  const message = input.value.trim();
  if (!message) return;
  input.value = "";

  appendChatMsg("user", message);
  appendChatMsg("ai", "🤔 Thinking...", "thinking");

  const channelContext = appState.channelId
    ? `The user's YouTube channel is "${appState.channelTitle}" with ${fmt(appState.subscriberCount)} subscribers, ${fmt(appState.viewCount)} total views, and ${appState.videoCount} videos. Recent uploads: ${appState.recentVideos.slice(0, 3).map(v => `"${v.snippet?.title}" (${fmt(v.statistics?.viewCount)} views)`).join(", ")}.`
    : "No channel connected yet.";

  appState.chatHistory.push({ role: "user", content: message });

  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        message,
        history: appState.chatHistory.slice(0, -1),
        channelContext,
      }),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error);

    removePending();
    appState.chatHistory.push({ role: "assistant", content: json.response });
    appendChatMsg("ai", json.response);
  } catch (err) {
    removePending();
    appendChatMsg("ai", "❌ " + err.message);
  }
}

function useSuggestion(text) {
  document.getElementById("chatInput").value = text;
  sendChat();
}

function appendChatMsg(role, text, cls) {
  const container = document.getElementById("chatMessages");
  const div = document.createElement("div");
  div.className = `chat-msg ${role === "ai" ? "ai-msg" : "user-msg"}${cls ? " " + cls : ""}`;
  div.id = cls === "thinking" ? "thinking-bubble" : "";
  div.innerHTML = role === "ai"
    ? `<div class="msg-avatar">🤖</div><div class="msg-bubble">${text.replace(/\n/g, "<br>")}</div>`
    : `<div class="msg-bubble">${escapeHtml(text)}</div><div class="msg-avatar">${appState.user?.avatar || "U"}</div>`;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

function removePending() {
  const t = document.getElementById("thinking-bubble");
  if (t) t.remove();
}

// ── Daily Tasks ───────────────────────────────────────────────
function generateDefaultTasks() {
  const sub = appState.subscriberCount;
  appState.tasks = [
    { id: 1, text: "Check your latest video's retention curve and note where viewers drop off", done: false, priority: "high" },
    { id: 2, text: `Reply to every comment on your most recent video within 1 hour`, done: false, priority: "high" },
    { id: 3, text: `Post a Community update or poll to engage your ${fmt(sub)} subscribers`, done: false, priority: "medium" },
    { id: 4, text: "Research 3 trending topics in your niche using the Trend Finder", done: false, priority: "medium" },
    { id: 5, text: "A/B test a new thumbnail style on one of your older videos", done: false, priority: "low" },
    { id: 6, text: "Create a 60-second Shorts version of your best-performing video", done: false, priority: "high" },
    { id: 7, text: "Optimize titles and descriptions of your 3 lowest-performing videos with new keywords", done: false, priority: "medium" },
  ];
}

function renderTasks() {
  const list = document.getElementById("tasksList");
  list.innerHTML = appState.tasks.map(t => `
    <div class="task-item ${t.done ? "done" : ""} priority-${t.priority}" onclick="toggleTask(${t.id})">
      <div class="task-check">${t.done ? "✅" : "⬜"}</div>
      <div class="task-text">${t.text}</div>
      <div class="task-priority">${t.priority}</div>
    </div>
  `).join("");
}

function toggleTask(id) {
  const task = appState.tasks.find(t => t.id === id);
  if (task) { task.done = !task.done; renderTasks(); }
}

// ── Achievements ──────────────────────────────────────────────
function renderAchievements() {
  const sub = appState.subscriberCount;
  const vids = appState.videoCount;

  const badges = [
    { icon: "🚀", name: "Channel Created", desc: "Your journey begins!", earned: true },
    { icon: "📹", name: "First Upload", desc: "Posted your first video", earned: vids >= 1 },
    { icon: "🎯", name: "10 Videos", desc: "Consistency is key", earned: vids >= 10 },
    { icon: "👥", name: "100 Subscribers", desc: "First 100 fans!", earned: sub >= 100 },
    { icon: "💎", name: "1,000 Subscribers", desc: "Silver Creator territory", earned: sub >= 1000 },
    { icon: "🏆", name: "10K Subscribers", desc: "Official Silver Play Button eligible", earned: sub >= 10000 },
    { icon: "👑", name: "100K Subscribers", desc: "Gold Play Button Creator", earned: sub >= 100000 },
    { icon: "⚡", name: "Trend Rider", desc: "Used Trend Finder 3 times", earned: false },
    { icon: "🧠", name: "Script Master", desc: "Generated 5 scripts", earned: false },
  ];

  let level = "Level 1 — New Creator";
  let pct = 10;
  if (sub >= 100000) { level = "Level 6 — Gold Creator"; pct = 95; }
  else if (sub >= 10000) { level = "Level 5 — Silver Creator"; pct = 80; }
  else if (sub >= 1000) { level = "Level 4 — Established Creator"; pct = 65; }
  else if (sub >= 500) { level = "Level 3 — Growing Creator"; pct = 50; }
  else if (sub >= 100) { level = "Level 2 — Rising Creator"; pct = 30; }
  document.getElementById("currentLevel").textContent = level;
  document.querySelector(".level-fill").style.width = pct + "%";
  document.querySelector(".level-pct").textContent = pct + "% to next level";

  const grid = document.getElementById("badgesGrid");
  grid.innerHTML = badges.map(b => `
    <div class="badge-card ${b.earned ? "earned" : "locked"}">
      <div class="badge-icon">${b.icon}</div>
      <div class="badge-name">${b.name}</div>
      <div class="badge-desc">${b.desc}</div>
      ${!b.earned ? `<div class="badge-lock">🔒</div>` : ""}
    </div>
  `).join("");
}

// ── Tab Switcher ──────────────────────────────────────────────
function switchTab(name) {
  document.querySelectorAll(".tab-content").forEach(t => t.classList.remove("active"));
  document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
  const tab = document.getElementById("tab-" + name);
  if (tab) tab.classList.add("active");
  const nav = document.querySelector(`[data-tab="${name}"]`);
  if (nav) nav.classList.add("active");

  if (name === "trends" && document.getElementById("trendsGrid").innerHTML === "") renderTrends();
}

// ── Utility ───────────────────────────────────────────────────
function fmt(n) {
  n = parseInt(n) || 0;
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1) + "M";
  if (n >= 1_000) return (n / 1_000).toFixed(1) + "K";
  return n.toString();
}

function extractVideoId(url) {
  const m = url.match(/(?:v=|youtu\.be\/|embed\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : null;
}

function escapeHtml(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// ── Boot ──────────────────────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
    showPage("landing");
});

async function handleSignup(event) {
    if (event) event.preventDefault(); 
    
    // 1. Grab the values from your input boxes
    const nameValue = document.getElementById("signupName")?.value || "Creator";
    const emailValue = document.getElementById("signupEmail").value;
    const passwordValue = document.getElementById("signupPassword").value;

    // 2. Prepare ONLY email and password for the database
    const dbData = {
        email: emailValue,
        password: passwordValue
    };

    try {
        const response = await fetch('/api/signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(dbData) // Sending without name
        });

        const result = await response.json();
        
        if (response.ok) {
            alert(result.message);
            // 3. Update the website UI to show the user's name!
            setUser({ 
                name: nameValue, 
                email: emailValue, 
                avatar: nameValue[0].toUpperCase() 
            });
            showPage("dashboard"); // Or wherever you want to send them after signup
        } else {
            alert("Error: " + result.error);
        }
    } catch (err) {
        console.error("Signup failed:", err);
    }
}

async function handleLogin(event) {
    if (event) event.preventDefault();
    
    const loginData = {
        email: document.getElementById("loginEmail").value, 
        password: document.getElementById("loginPassword").value
    };

    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(loginData)
        });

        const result = await response.json();
        
        if (response.ok) {
            alert("Welcome back!");
            
            // Extract the name from the email (e.g., "ayush12" from "ayush12@gmail.com")
            const emailPrefix = loginData.email.split('@')[0]; 
            
            // Update UI with their unique email prefix instead of "Creator"
            setUser({ 
                name: emailPrefix, 
                email: loginData.email, 
                avatar: emailPrefix[0].toUpperCase() 
            });
            
            showPage("dashboard");
        } else {
            // This prevents them from moving forward if the login actually fails
            alert(result.error); 
        }
    } catch (err) {
        console.error("Login failed:", err);
        alert("Something went wrong connecting to the server.");
    }
}

// ── Mobile Sidebar Toggle ──
function toggleSidebar() {
    const sidebar = document.getElementById("sidebar");
    sidebar.classList.toggle("open");
}

// Update your existing switchTab function so the sidebar automatically 
// closes when a mobile user clicks a link:
function switchTab(name) {
    document.querySelectorAll(".tab-content").forEach(t => t.classList.remove("active"));
    document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
    
    const tab = document.getElementById("tab-" + name);
    if (tab) tab.classList.add("active");
    
    const nav = document.querySelector(`[data-tab="${name}"]`);
    if (nav) nav.classList.add("active");

    if (name === "trends" && document.getElementById("trendsGrid").innerHTML === "") renderTrends();
    
    // ADD THIS LINE: Close sidebar on mobile after clicking a tab
    document.getElementById("sidebar").classList.remove("open");
}