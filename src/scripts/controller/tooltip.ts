const element = document.querySelector<HTMLElement>(".tooltip")!;

const PADDING = 10;

window.addEventListener("pointermove", evt => {
    if (evt.target instanceof Element) {
        const target = evt.target.closest<Element>("[data-tooltip]");
        if (target instanceof HTMLElement) {
            element.textContent = target.dataset.tooltip ?? "";

            const targetRect = target.getBoundingClientRect();
            const targetCenterX = targetRect.x + targetRect.width / 2;

            const tooltipRect = element.getBoundingClientRect();
            const tooltipWidth = tooltipRect.width;

            element.classList.add("show");
            element.style.top = (targetRect.bottom + PADDING) + "px";
            if (targetCenterX + tooltipWidth / 2 > window.innerWidth - PADDING) {
                // NOTE: 右オーバーフロー
                element.style.left = "";
                element.style.right = PADDING + "px";
            } else if (targetCenterX - tooltipWidth / 2 < PADDING) {
                // NOTE: 左オーバーフロー
                element.style.left = PADDING + "px";
                element.style.right = "";
            } else {
                // NOTE: オーバーフローなし
                element.style.left = (targetCenterX - tooltipWidth / 2) + "px";
                element.style.right = "";
            }
            return;
        }
    }
    element.classList.remove("show");
});
