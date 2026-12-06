/*
 * Preview local (60 fps) — carrega o MESMO template do render (templates/master.html)
 * num iframe em escala e dirige window.__seekTo com o relógio do aparelho.
 * A narração é simulada com window.speechSynthesis (voz do aparelho).
 * Se a fala de uma cena demorar mais que o estimado, o relógio "segura" no fim
 * da cena até a fala acabar — assim texto e animação não se desencontram.
 */
(function () {
  "use strict";

  class PreviewEngine {
    constructor({ frame, stage, safe, seek, time, playBtn, voiceBtn }) {
      Object.assign(this, { frame, stage, safe, seek, time, playBtn, voiceBtn });
      this.iframe = null; this.win = null; this.job = null; this.tl = null;
      this.playing = false; this.t = 0; this.last = 0; this.raf = 0;
      this.voice = "speechSynthesis" in window;
      this.spoken = -1; this.speaking = false; this.ptVoice = null;
      if (!this.voice) voiceBtn.classList.add("off");
      this._resize = () => this.fit();
      window.addEventListener("resize", this._resize);
      if (this.voice) {
        const pick = () => {
          const vs = speechSynthesis.getVoices();
          this.ptVoice = vs.find((v) => /pt[-_]BR/i.test(v.lang)) || vs.find((v) => /^pt/i.test(v.lang)) || null;
        };
        pick(); speechSynthesis.addEventListener?.("voiceschanged", pick);
      }
    }

    async open(job) {
      this.job = job;
      if (!this.iframe) {
        this.iframe = document.createElement("iframe");
        this.iframe.title = "Preview";
        this.iframe.setAttribute("aria-hidden", "true");
        this.frame.appendChild(this.iframe);
      }
      await new Promise((res, rej) => {
        this.iframe.onload = res; this.iframe.onerror = rej;
        this.iframe.src = "templates/master.html?preview=" + Date.now();
      });
      this.win = this.iframe.contentWindow;
      this.tl = this.win.__estimateTimeline(job);
      await this.win.__load(job, this.tl);
      this.seek.max = String(Math.round(this.tl.total_ms));
      this.fit();
      this.seekTo(0);
    }

    fit() {
      if (!this.iframe) return;
      const r = this.stage.getBoundingClientRect();
      const wide = this.job && this.job.format === "16:9", W = wide ? 1920 : 1080, H = wide ? 1080 : 1920;
      const s = Math.min((r.width - 20) / W, (r.height - 20) / H);
      this.scale = s;
      this.frame.style.width = W * s + "px";
      this.frame.style.height = H * s + "px";
      this.iframe.style.width = W + "px"; this.iframe.style.height = H + "px";
      this.iframe.style.transform = `scale(${s})`;
      this.safe.style.display = wide ? "none" : "";
      const fr = this.frame.getBoundingClientRect(), sr = this.stage.getBoundingClientRect();
      Object.assign(this.safe.style, {
        left: fr.left - sr.left + 72 * s + "px", top: fr.top - sr.top + 180 * s + "px",
        width: (1080 - 144) * s + "px", height: (1920 - 180 - 260) * s + "px",
      });
    }

    sceneAt(t) {
      const sc = this.tl.scenes;
      for (let i = sc.length - 1; i >= 0; i--) if (t >= sc[i].start_ms) return i;
      return -1;
    }

    speak(i) {
      if (!this.voice || this.voiceBtn.classList.contains("off")) return;
      speechSynthesis.cancel();
      const text = String(this.job.scenes[i]?.text || "").replace(/\*/g, "");
      if (!text) return;
      const u = new SpeechSynthesisUtterance(text);
      u.lang = "pt-BR";
      if (this.ptVoice) u.voice = this.ptVoice;
      const rate = parseFloat(String(this.job.rate || "0")) || 0;
      u.rate = Math.max(0.6, Math.min(1.6, 1 + rate / 100));
      this.speaking = true;
      u.onend = u.onerror = () => { this.speaking = false; };
      speechSynthesis.speak(u);
    }

    play() {
      if (!this.tl) return;
      if (this.t >= this.tl.total_ms - 10) this.seekTo(0);
      this.playing = true; this.playBtn.textContent = "❚❚";
      // se estamos no começo de uma cena, ela será falada; se no meio, espera a próxima
      const i = this.sceneAt(this.t);
      this.spoken = i < 0 || this.t <= this.tl.scenes[i].start_ms + 200 ? i - 1 : i;
      this.last = performance.now();
      const loop = (now) => {
        if (!this.playing) return;
        let dt = now - this.last; this.last = now;
        const idx = this.sceneAt(this.t);
        // segura o relógio no fim da cena enquanto a voz ainda fala
        const next = this.tl.scenes[idx + 1];
        const hold = this.speaking && next && this.t + dt >= next.start_ms - 40;
        if (!hold) this.t = Math.min(this.tl.total_ms, this.t + dt);
        const now_idx = this.sceneAt(this.t);
        if (now_idx !== this.spoken && now_idx >= 0) { this.spoken = now_idx; this.speak(now_idx); }
        this.render();
        if (this.t >= this.tl.total_ms) { this.pause(); return; }
        this.raf = requestAnimationFrame(loop);
      };
      this.raf = requestAnimationFrame(loop);
    }

    pause() {
      this.playing = false; this.playBtn.textContent = "▶";
      cancelAnimationFrame(this.raf);
      if (this.voice) speechSynthesis.cancel();
      this.speaking = false;
    }

    toggle() { this.playing ? this.pause() : this.play(); }

    seekTo(ms) { this.t = Math.max(0, Math.min(ms, this.tl?.total_ms || 0)); this.render(); }

    render() {
      if (!this.win) return;
      this.win.__seekTo(this.t);
      this.seek.value = String(Math.round(this.t));
      this.time.textContent = (this.t / 1000).toFixed(1).replace(".", ",") + "s";
    }

    close() { this.pause(); }
  }

  window.PreviewEngine = PreviewEngine;
})();
