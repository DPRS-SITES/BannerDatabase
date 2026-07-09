// ==UserScript==
// @name         Fluxer Banners
// @version      1.0
// @match        https://web.fluxer.app/*
// @grant        GM_xmlhttpRequest
// ==/UserScript==

(() => {
    const BACKEND = "https://codeberg.org/api/v1/repos/FluxerBanners/FluxerBanners/raw/banners.json?ref=main";

    let banners = {};
    const cache = {};

    console.log("[Fluxer Banners] Fetching backend...");

    GM_xmlhttpRequest({
        method: "GET",
        url: BACKEND,
        onload: ({ responseText }) => {
            try {
                banners = JSON.parse(responseText.trim());

                console.log(
                    `[Fluxer Banners] Loaded ${Object.keys(banners).length} banner(s) from backend.`
                );

                new MutationObserver(update).observe(document.body, {
                    childList: true,
                    subtree: true
                });

                update();
            } catch (e) {
                console.error("[Fluxer Banners] Invalid backend JSON.", e);
                console.log(responseText);
            }
        },
        onerror: () => {
            console.error("[Fluxer Banners] Failed to fetch backend.");
        }
    });

    function update() {
        const user =
            document.querySelector('[class*="screenReaderLabel"]')
                ?.textContent.replace("User Profile:", "").trim()
            ||
            document.querySelector('[class*="usernameButton"]')
                ?.textContent.trim();

        if (!user) return;

        const image = banners[user];

        if (!image) return;

        if (cache[image]) {
            console.log(`[Fluxer Banners] Applied cached banner for ${user}`);
            setBanner(cache[image]);
            return;
        }

        console.log(`[Fluxer Banners] Downloading banner for ${user}`);

        GM_xmlhttpRequest({
            method: "GET",
            url: image,
            responseType: "blob",
            onload: ({ response }) => {
                cache[image] = URL.createObjectURL(response);

                console.log(`[Fluxer Banners] Banner cached for ${user}`);

                setBanner(cache[image]);
            },
            onerror: () => {
                console.error(`[Fluxer Banners] Failed to download banner for ${user}`);
            }
        });
    }

    function setBanner(url) {
        document
            .querySelectorAll(
                '[class*="bannerImage"], [class*="ProfileCardBanner"][class*="banner"]'
            )
            .forEach(banner => {
                banner.style.backgroundImage = `url("${url}")`;
                banner.style.backgroundSize = "cover";
                banner.style.backgroundPosition = "center";
            });
    }
})();