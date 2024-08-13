/**
 * スライダーが更新された際、表示も更新されるように設定します。
 * @param range type=range である input 要素
 */
export function registerSlider(range: HTMLInputElement) {
    range.addEventListener("input", () => updateSlider(range));
    range.addEventListener("change", () => updateSlider(range));
    if (range.dataset.default) range.value = range.dataset.default;
    updateSlider(range);
}

/**
 * スライダーの表示を更新します。
 * @param range type=range である input 要素
 */
export function updateSlider(range: HTMLInputElement) {
    let p = parseFloat(range.value) / parseFloat(range.max) * 100;
    if (isNaN(p)) p = 0;
    range.style.background = `linear-gradient(to right, var(--foreground-color) ${p}%, var(--background-color) ${p}%)`;
}

document.querySelectorAll<HTMLInputElement>("input[type=range]").forEach(r => registerSlider(r));
