import { event } from "@tauri-apps/api";
import { exit } from "@tauri-apps/api/process";
import { invoke } from "@tauri-apps/api/tauri";
import { WebviewWindow } from "@tauri-apps/api/window";
import "./controller/tooltip";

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

    const viewerElement = new DOMParser().parseFromString(`
        <li data-id="${viewerId}">
            <span class="path">ファイルが読み込まれていません</span>
            <div class="state">
                <input type="range" value="0" disabled>
                <span class="time">0:00 / 0:00</span>
            </div>

            <button class="details" data-tooltip="個別設定を開きます">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" class="icon">
                    <path d="M6 9l6 6l6 -6" />
                </svg>
            <button class="mute has-state" data-tooltip="ミュート状態を切り替えます">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" class="icon">
                    <path d="M15 8a5 5 0 0 1 0 8" />
                    <path d="M17.7 5a9 9 0 0 1 0 14" />
                    <path d="M6 15h-2a1 1 0 0 1 -1 -1v-4a1 1 0 0 1 1 -1h2l3.5 -4.5a.8 .8 0 0 1 1.5 .5v14a.8 .8 0 0 1 -1.5 .5l-3.5 -4.5" />
                </svg>
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" class="icon state-on">
                    <path d="M15 8a5 5 0 0 1 1.912 4.934m-1.377 2.602a5 5 0 0 1 -.535 .464" />
                    <path d="M17.7 5a9 9 0 0 1 2.362 11.086m-1.676 2.299a9 9 0 0 1 -.686 .615" />
                    <path d="M9.069 5.054l.431 -.554a.8 .8 0 0 1 1.5 .5v2m0 4v8a.8 .8 0 0 1 -1.5 .5l-3.5 -4.5h-2a1 1 0 0 1 -1 -1v-4a1 1 0 0 1 1 -1h2l1.294 -1.664" />
                    <path d="M3 3l18 18" />
                </svg>
            </button>
            <button class="fullscreen has-state" data-tooltip="フルスクリーン状態を切り替えます">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" class="icon state-on">
                    <path d="M4 8v-2a2 2 0 0 1 2 -2h2" />
                    <path d="M4 16v2a2 2 0 0 0 2 2h2" />
                    <path d="M16 4h2a2 2 0 0 1 2 2v2" />
                    <path d="M16 20h2a2 2 0 0 0 2 -2v-2" />
                </svg>
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" class="icon">
                    <path d="M4 8v-2c0 -.551 .223 -1.05 .584 -1.412" />
                    <path d="M4 16v2a2 2 0 0 0 2 2h2" />
                    <path d="M16 4h2a2 2 0 0 1 2 2v2" />
                    <path d="M16 20h2c.545 0 1.04 -.218 1.4 -.572" />
                    <path d="M3 3l18 18" />
                </svg>
            </button>
            <button class="close" data-tooltip="プレイヤーを閉じます">
                <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" class="icon">
                    <path d="M18 6l-12 12" />
                    <path d="M6 6l12 12" />
                </svg>
            </button>

            <aside>
                <ul>
                    <li>
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" class="icon">
                            <path d="M12 12m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0" />
                            <path d="M12 5l0 -2" />
                            <path d="M17 7l1.4 -1.4" />
                            <path d="M19 12l2 0" />
                            <path d="M17 17l1.4 1.4" />
                            <path d="M12 19l0 2" />
                            <path d="M7 17l-1.4 1.4" />
                            <path d="M6 12l-2 0" />
                            <path d="M7 7l-1.4 -1.4" />
                        </svg>
                        <input type="range" class="brightness" min="0" max="5" step="0.01" data-default="1" data-tooltip="映像の明るさを設定します">
                        <button class="filter-reset" data-tooltip="映像の明るさを初期値にリセットします">
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" class="icon">
                                <path d="M4.05 11a8 8 0 1 1 .5 4m-.5 5v-5h5" />
                            </svg>
                        </button>
                    </li>
                    <li>
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" class="icon">
                            <path d="M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0" />
                            <path d="M12 17a5 5 0 0 0 0 -10v10" />
                        </svg>
                        <input type="range" class="contrast" min="0" max="5" step="0.01" data-default="1" data-tooltip="映像のコントラストを設定します">
                        <button class="filter-reset" data-tooltip="映像のコントラストを初期値にリセットします">
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" class="icon">
                                <path d="M4.05 11a8 8 0 1 1 .5 4m-.5 5v-5h5" />
                            </svg>
                        </button>
                    </li>
                    <li>
                        <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" class="icon">
                            <path d="M12 21a9 9 0 0 1 0 -18c4.97 0 9 3.582 9 8c0 1.06 -.474 2.078 -1.318 2.828c-.844 .75 -1.989 1.172 -3.182 1.172h-2.5a2 2 0 0 0 -1 3.75a1.3 1.3 0 0 1 -1 2.25" />
                            <path d="M8.5 10.5m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" />
                            <path d="M12.5 7.5m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" />
                            <path d="M16.5 10.5m-1 0a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" />
                        </svg>
                        <input type="range" class="saturate" min="0" max="5" step="0.01" data-default="1" data-tooltip="映像の彩度を設定します">
                        <button class="filter-reset" data-tooltip="映像の彩度を初期値にリセットします">
                            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" class="icon">
                                <path d="M4.05 11a8 8 0 1 1 .5 4m-.5 5v-5h5" />
                            </svg>
                        </button>
                    </li>
                </ul>
            </aside>
        </li>
    `, "text/html").body.children[0];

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
