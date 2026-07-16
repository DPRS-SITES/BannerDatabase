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
    const pending = new Set();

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

    function getUser() {
        let user = null;

        const profileCard = document.querySelector('[class*="ProfileCardLayout"]');

        if (profileCard) {
            user =
                profileCard.querySelector('[class*="screenReaderLabel"]')
                    ?.textContent.replace("User Profile:", "").trim()
                ||
                profileCard.querySelector('[class*="usernameButton"]')
                    ?.textContent.trim();
        }

        if (!user) {
            user =
                document.querySelector('[class*="screenReaderLabel"]')
                    ?.textContent.replace("User Profile:", "").trim()
                ||
                document.querySelector('[class*="usernameButton"]')
                    ?.textContent.trim();

            const avataruploader = document.getElementsByClassName('AvatarUploader.module__label___ZDI5OT').item(0)
            if(avataruploader){
                user = document.querySelector('[class*="usernameButton"]')?.textContent.trim();
            }
        }

        const mobileProfile = document.querySelector(
            '[class*="UserProfileMobileSheet"]'
        );

        if (mobileProfile) {

            const fullTag = mobileProfile.querySelector(
                '[class*="fullTag___"]'
            )?.textContent.trim();

            const username = mobileProfile.querySelector(
                '[class*="username___"]'
            )?.textContent.trim();

            const discriminator = mobileProfile.querySelector(
                '[class*="discriminator___"]'
            )?.textContent.trim();

            if (fullTag) {
                user = fullTag;
            } else if (username && discriminator) {
                user = username + discriminator;
            }
        }

        const youPage = document.getElementsByClassName('YouPage.module__bannerDefault___XzI4ZG').item(0)

        if(youPage){
            const fullTag = document.getElementsByClassName('YouPage.module__fullTag___XzI4ZG').item(0)
            ?.textContent.trim();

            user = fullTag
        }

        return user;
    }

    function update() {
        const user = getUser();

        if (!user) return;

        const image = banners[user];

        if (!image) {
            return;
        }

        if (cache[image]) {
            setBanner(cache[image]);
            return;
        }

        if (pending.has(image)) {
            return;
        }

        pending.add(image);

        console.log(`[Fluxer Banners] Found user: ${user}`);
        console.log(`[Fluxer Banners] Found banner for ${user}`);
        console.log(`[Fluxer Banners] Downloading banner for ${user}`);

        GM_xmlhttpRequest({
            method: "GET",
            url: image,
            responseType: "blob",
            onload: ({ response }) => {

                cache[image] = URL.createObjectURL(response);
                pending.delete(image);

                console.log(`[Fluxer Banners] Banner cached for ${user}`);

                const currentUser = getUser();

                if (currentUser === user) {
                    setBanner(cache[image]);
                } else {
                    console.log(
                        `[Fluxer Banners] ${user}'s banner finished after the profile changed to ${currentUser}; cached but not applied.`
                    );
                }
            },
            onerror: () => {
                pending.delete(image);
                console.error(
                    `[Fluxer Banners] Failed to download banner for ${user}`
                );
            }
        });
    }

    function setBanner(url) {

        document.querySelectorAll(
            [
                '[class*="bannerImage"]',
                '[class*="ProfileCardBanner"][class*="banner"]',
                '[class*="UserProfileMobileSheet"] [class*="bannerColor"]',
                '[class="YouPage.module__bannerDefault___XzI4ZG"'
            ].join(",")
        ).forEach(banner => {

            banner.style.backgroundImage = `url("${url}")`;
            banner.style.backgroundSize = "cover";
            banner.style.backgroundPosition = "center";
            banner.style.backgroundRepeat = "no-repeat";

        });

    }

})();