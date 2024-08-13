import { event } from "@tauri-apps/api";
import { convertFileSrc, invoke } from "@tauri-apps/api/tauri";
import { appWindow } from "@tauri-apps/api/window";

invoke("set_shadow");

let currentTime = 0;

const video = document.querySelector<HTMLVideoElement>("video")!;

// NOTE: 定期的にメディア状態をコントローラーに通知
setInterval(() => invoke("notify_time", { time: video.currentTime ?? 0, duration: isNaN(video.duration) ? 0 : video.duration }), 100);

// NOTE: OS のメディア操作を無効化
navigator.mediaSession.metadata = null;
navigator.mediaSession.playbackState = "none";
navigator.mediaSession.setActionHandler("play", () => { });
navigator.mediaSession.setActionHandler("pause", () => { });
navigator.mediaSession.setActionHandler("previoustrack", () => { });
navigator.mediaSession.setActionHandler("nexttrack", () => { });
navigator.mediaSession.setActionHandler("seekbackward", () => { });
navigator.mediaSession.setActionHandler("seekforward", () => { });
navigator.mediaSession.setActionHandler("seekto", () => { });
video.addEventListener("play", () => navigator.mediaSession.playbackState = "none");
video.addEventListener("pause", () => navigator.mediaSession.playbackState = "none");

document.body.addEventListener("dragover", evt => evt.preventDefault());
appWindow.onFileDropEvent(async evt => {
    // NOTE: すでにファイルがドロップされたなら、拒否
    if (video.src !== "") return;

    // NOTE: ファイルドロップがキャンセルされたら、エラー領域を隠す
    if (evt.payload.type === "cancel") {
        document.querySelector("#drop-region-error")?.classList.remove("show");
        return;
    }

    // NOTE: ファイルドロップされているなら、動画ファイルであるか確認する
    const path = convertFileSrc(evt.payload.paths[0]);
    // if (!await isValidVideo(path)) {
    //     if (evt.payload.type === "hover") {
    //         document.querySelector("#drop-region-error")?.classList.add("show");
    //     } else {
    //         document.querySelector("#drop-region-error")?.classList.remove("show");
    //     }
    //     return;
    // }
    // document.querySelector("#drop-region-error")?.classList.remove("show");

    // NOTE: 動画を再生する
    if (evt.payload.type === "drop") {
        document.querySelector("#drop-region-loading")?.classList.add("show");
        video.onerror = (_evt, _source, _line, _col, err) => alert(`メディアの読み込みに失敗しました。\n対応している形式であるか、正しいフォーマットであるかどうかを確認してください。\n\n読み込みパス: ${path.slice(0, 30)}...\nエラーログ: ${err?.toString()}`);
        video.src = path;
        video.currentTime = currentTime;

        video.addEventListener("canplay", () => document.querySelector("#drop-region-loading")?.classList.remove("show"));
        invoke("notify_media_path", { path: evt.payload.paths[0] });
        document.querySelector("#drop-region")?.classList.remove("show");
    }
});


event.listen<{
    brightness: number;
    contrast: number;
    saturate: number;
}>("filter", evt => {
    video.style.filter = `brightness(${evt.payload.brightness}) contrast(${evt.payload.contrast}) saturate(${evt.payload.saturate})`;
});
event.listen("mute_state", evt => {
    video.muted = !!evt.payload;
});
event.listen("play_state", evt => {
    if (evt.payload && (isNaN(video.duration) || currentTime <= video.duration)) {
        // NOTE: 再生命令であり、メディアが読み込まれていない場合もしくはメディアの範囲内の再生命令の場合であれば、再生する
        video.play();
    } else {
        video.pause();
    }
});
event.listen("play_time", evt => {
    video.currentTime = currentTime = evt.payload as number;
});
