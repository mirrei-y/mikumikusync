import { event } from "@tauri-apps/api";
import { exit } from "@tauri-apps/api/process";
import { invoke } from "@tauri-apps/api/tauri";
import { WebviewWindow } from "@tauri-apps/api/window";
import "./controller/tooltip";
import { playerElementTemplate } from "./controller/dom";
import { registerSlider, updateSlider } from "./controller/slider";

invoke("set_shadow");

const playersElement = document.querySelector("main ul")!;
const globalSlider = document.querySelector<HTMLInputElement>("footer input[type=range]")!;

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
    const playerId = (Math.max(0, ...Object.keys(states).map(s => parseInt(s))) + 1).toString();
    states[playerId] = {
        currentTime: 0,
        duration: 0,
    };

    const window = new WebviewWindow(playerId, {
        url: "player.html",
        decorations: false,
        minWidth: 640,
        minHeight: 480,
        title: "MikuMikuSync Player"
    });
    window.listen("tauri://destroyed", () => {
        playersElement.querySelector(`[data-id="${playerId}"]`)?.remove();
        delete states[playerId];
    });
    window.listen("tauri://window-created", async () => {
        invoke("set_play_time", { time: getCurrentTime() });
        invoke("set_play_state", { state: playBtn.classList.contains("state-on") });
    });

    const playerElement = playerElementTemplate.cloneNode(true) as HTMLElement;

    // NOTE: 下準備
    playerElement.dataset.id = playerId;
    playerElement.querySelectorAll<HTMLInputElement>("input[type=range]").forEach(r => registerSlider(r));

    // NOTE: プレイヤーのボタン
    playerElement.querySelector("button.details")?.addEventListener("click", async () => {
        playerElement.querySelector("button.details")?.classList.toggle("state-on");
        playerElement.classList.toggle("opened-details");
    });
    playerElement.querySelector("button.mute")?.addEventListener("click", async () => {
        playerElement.querySelector("button.mute")?.classList.toggle("state-on");
        window.emit("mute_state", playerElement.querySelector("button.mute")?.classList.contains("state-on"));
    });
    playerElement.querySelector("button.fullscreen")?.addEventListener("click", async () => {
        playerElement.querySelector("button.fullscreen")?.classList.toggle("state-on");
        window.setFullscreen(!await window.isFullscreen());
    });
    playerElement.querySelector("button.close")?.addEventListener("click", () => window.close());

    // NOTE: フィルタのスライダー
    function refreshFilter() {
        window.emit("filter", {
            brightness: parseFloat(playerElement.querySelector<HTMLInputElement>("input.brightness")!.value),
            contrast: parseFloat(playerElement.querySelector<HTMLInputElement>("input.contrast")!.value),
            saturate: parseFloat(playerElement.querySelector<HTMLInputElement>("input.saturate")!.value),
        });
    }
    playerElement.querySelectorAll<HTMLInputElement>("aside input")?.forEach(i => {
        i.addEventListener("input", refreshFilter);
        i.addEventListener("change", refreshFilter);
    });

    // NOTE: フィルタのリセットボタン
    playerElement.querySelectorAll("button.filter-reset").forEach(b => b.addEventListener("click", () => {
        if (b.previousElementSibling instanceof HTMLInputElement) {
            b.previousElementSibling.value = b.previousElementSibling.dataset.default ?? "";
            updateSlider(b.previousElementSibling);
            refreshFilter();
        }
    }));

    // NOTE: 追加
    playersElement.appendChild(playerElement);
};

// NOTE: 再生ボタン処理
const playBtn = document.querySelector<HTMLButtonElement>("#playBtn")!;
playBtn.addEventListener("click", () => !playBtn.classList.contains("state-on") ? play() : pause());

// NOTE: スライダー処理
globalSlider.addEventListener("input", () => {
    invoke("set_play_time", { time: parseFloat(globalSlider.value) });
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

// NOTE: プレイヤーからの状態通知処理
event.listen("notify_media_path", evt => {
    const [id, path] = (evt.payload as string).split(",");

    navigator.mediaSession.metadata = new MediaMetadata({
        title: "MikuMikuSync"
    });

    playersElement.querySelector(`[data-id="${id}"] .path`)!.textContent = path === "" ? "ファイルが読み込まれていません" : path;

    invoke("set_play_time", { time: getCurrentTime() });
    invoke("set_play_state", { state: playBtn.classList.contains("state-on") });
});
event.listen("notify_time", evt => {
    const [id, current, duration] = (evt.payload as string).split(",");
    states[id] = {
        currentTime: parseFloat(current),
        duration: parseFloat(duration),
    };

    const playerSlider = document.querySelector<HTMLInputElement>(`[data-id="${id}"] input[type=range]`)!;
    playerSlider.value = current;
    playerSlider.max = duration;
    globalSlider.value = getCurrentTime().toString();
    globalSlider.max = getDuration().toString();
    updateSlider(playerSlider);
    updateSlider(globalSlider);

    const playerTime = document.querySelector<HTMLInputElement>(`[data-id="${id}"] .time`)!;
    playerTime.textContent = `${formatTime(states[id].currentTime)} / ${formatTime(states[id].duration)}`;
    const globalTime = document.querySelector<HTMLInputElement>(`footer .time`)!;
    globalTime.textContent = `${formatTime(getCurrentTime())} / ${formatTime(getDuration())}`;
});
