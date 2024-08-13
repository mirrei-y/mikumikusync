import { event } from "@tauri-apps/api";
import { exit } from "@tauri-apps/api/process";
import { invoke } from "@tauri-apps/api/tauri";
import { WebviewWindow } from "@tauri-apps/api/window";
import "./controller/tooltip";
import { viewerElementTemplate } from "./controller/viewer";

invoke("set_shadow");

const viewersElement = document.querySelector("main ul")!;
const globalRange = document.querySelector<HTMLInputElement>("footer input[type=range]")!;

let states: Record<string, {
    currentTime: number;
    duration: number;
}> = {};

function getCurrentTime() {
    return Math.max(...Object.values(states).map(s => s.currentTime));
}
function getDuration() {
    return Math.max(...Object.values(states).map(s => s.duration));
}
function formatTime(time: number) {
    return `${Math.floor(time / 60)}:${Math.floor(time % 60).toString().padStart(2, "0")}`;
}

document.querySelector<HTMLButtonElement>("nav .close")!.onclick = () => exit(0);
document.querySelector<HTMLButtonElement>("#add")!.onclick = async () => {
    const viewerId = (Math.max(0, ...Object.keys(states).map(s => parseInt(s))) + 1).toString();
    states[viewerId] = {
        currentTime: 0,
        duration: 0,
    };

    const window = new WebviewWindow(viewerId, {
        url: "viewer.html",
        decorations: false,
        minWidth: 640,
        minHeight: 480,
        title: "MikuMikuSync Viewer"
    });
    window.listen("tauri://destroyed", () => {
        viewersElement.querySelector(`[data-id="${viewerId}"]`)?.remove();
        delete states[viewerId];
    });
    window.listen("tauri://window-created", async () => {
        invoke("set_play_time", { time: getCurrentTime() });
        invoke("set_play_state", { state: playBtn.classList.contains("state-on") });
    });

    const viewerElement = viewerElementTemplate.cloneNode(true) as HTMLElement;

    viewerElement.dataset.id = viewerId;

    // NOTE: プレイヤーのボタン
    viewerElement.querySelector("button.details")?.addEventListener("click", async () => {
        viewerElement.querySelector("button.details")?.classList.toggle("state-on");
        viewerElement.classList.toggle("opened-details");
    });
    viewerElement.querySelector("button.mute")?.addEventListener("click", async () => {
        viewerElement.querySelector("button.mute")?.classList.toggle("state-on");
        window.emit("mute_state", viewerElement.querySelector("button.mute")?.classList.contains("state-on"));
    });
    viewerElement.querySelector("button.fullscreen")?.addEventListener("click", async () => {
        viewerElement.querySelector("button.fullscreen")?.classList.toggle("state-on");
        window.setFullscreen(!await window.isFullscreen());
    });
    viewerElement.querySelector("button.close")?.addEventListener("click", () => window.close());

    // NOTE: フィルタのスライダー
    function refreshFilter() {
        window.emit("filter", {
            brightness: parseFloat(viewerElement.querySelector<HTMLInputElement>("input.brightness")!.value),
            contrast: parseFloat(viewerElement.querySelector<HTMLInputElement>("input.contrast")!.value),
            saturate: parseFloat(viewerElement.querySelector<HTMLInputElement>("input.saturate")!.value),
        });
    }
    viewerElement.querySelectorAll<HTMLInputElement>("aside input")?.forEach(i => {
        i.addEventListener("input", refreshFilter);
        i.addEventListener("change", refreshFilter);
    });

    // NOTE: フィルタのリセットボタン
    viewerElement.querySelectorAll("button.filter-reset").forEach(b => b.addEventListener("click", () => {
        if (b.previousElementSibling instanceof HTMLInputElement) {
            b.previousElementSibling.value = b.previousElementSibling.dataset.default ?? "";
            updateSlider(b.previousElementSibling);
            refreshFilter();
        }
    }));

    viewersElement.appendChild(viewerElement);

    viewerElement.querySelectorAll<HTMLInputElement>("input[type=range]").forEach(r => registerSlider(r));
};

// NOTE: スライダーの描画処理
function updateSlider(range: HTMLInputElement) {
    let p = parseFloat(range.value) / parseFloat(range.max) * 100;
    if (isNaN(p)) p = 0;
    range.style.background = `linear-gradient(to right, var(--foreground-color) ${p}%, var(--background-color) ${p}%)`;
}
function registerSlider(range: HTMLInputElement) {
    range.addEventListener("input", () => {
        updateSlider(range);
    });
    if (range.dataset.default) range.value = range.dataset.default;
    updateSlider(range);
}
document.querySelectorAll<HTMLInputElement>("input[type=range]").forEach(r => registerSlider(r));

// NOTE: 再生ボタン処理
const playBtn = document.querySelector<HTMLButtonElement>("#playBtn")!;
playBtn.addEventListener("click", () => !playBtn.classList.contains("state-on") ? play() : pause());

// NOTE: スライダー処理
globalRange.addEventListener("input", () => {
    invoke("set_play_time", { time: parseFloat(globalRange.value) });
    invoke("set_play_state", { state: playBtn.classList.contains("state-on") });
});

// NOTE: メディア関連
navigator.mediaSession.setActionHandler("play", play);
navigator.mediaSession.setActionHandler("pause", pause);
navigator.mediaSession.setActionHandler("previoustrack", () => { });
navigator.mediaSession.setActionHandler("nexttrack", () => { });
navigator.mediaSession.setActionHandler("seekbackward", () => { });
navigator.mediaSession.setActionHandler("seekforward", () => { });
navigator.mediaSession.setActionHandler("seekto", () => { });
function play() {
    playBtn.classList.add("state-on");
    navigator.mediaSession.playbackState = "playing";
    invoke("set_play_time", { time: getCurrentTime() });
    invoke("set_play_state", { state: true });
}
function pause() {
    playBtn.classList.remove("state-on");
    navigator.mediaSession.playbackState = "paused";
    invoke("set_play_time", { time: getCurrentTime() });
    invoke("set_play_state", { state: false });
}

// NOTE: ビューアからの通知処理
event.listen("notify_media_path", evt => {
    const [id, path] = (evt.payload as string).split(",");

    navigator.mediaSession.metadata = new MediaMetadata({
        title: "MikuMikuSync"
    });

    viewersElement.querySelector(`[data-id="${id}"] .path`)!.textContent = path === "" ? "ファイルが読み込まれていません" : path;

    invoke("set_play_time", { time: getCurrentTime() });
    invoke("set_play_state", { state: playBtn.classList.contains("state-on") });
});
event.listen("notify_time", evt => {
    const [id, current, duration] = (evt.payload as string).split(",");
    states[id] = {
        currentTime: parseFloat(current),
        duration: parseFloat(duration),
    };

    const viewerRange = document.querySelector<HTMLInputElement>(`[data-id="${id}"] input[type=range]`)!;
    viewerRange.value = current;
    viewerRange.max = duration;
    globalRange.value = getCurrentTime().toString();
    globalRange.max = getDuration().toString();
    updateSlider(viewerRange);
    updateSlider(globalRange);

    const viewerTime = document.querySelector<HTMLInputElement>(`[data-id="${id}"] .time`)!;
    viewerTime.textContent = `${formatTime(states[id].currentTime)} / ${formatTime(states[id].duration)}`;
    const globalTime = document.querySelector<HTMLInputElement>(`footer .time`)!;
    globalTime.textContent = `${formatTime(getCurrentTime())} / ${formatTime(getDuration())}`;
});
