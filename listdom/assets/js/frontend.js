// Requests Object for Skins
let listdomPageHistoryCache = window.location.href;
let lsdDistanceReferenceState = {};
const lsdClusterColorPresets = {
    red: "#e53935",
    green: "#43a047",
    yellow: "#fdd835",
    orange: "#fb8c00",
    purple: "#8e24aa",
    pink: "#d81b60",
    white: "#ffffff",
    black: "#000000",
};

function lsdGetClusterColor(style, color) {
    if (typeof style !== "string") return "";

    if (style === "cluster-color") {
        return typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color) ? color : "#3f51b5";
    }

    if (style.indexOf("cluster-color-") !== 0) return "";

    return lsdClusterColorPresets[style.substring("cluster-color-".length)] || "";
}

function lsdGetClusterTextColor(background) {
    const hex = background.replace("#", "");
    const channels = [0, 2, 4].map(function (offset) {
        const channel = parseInt(hex.substring(offset, offset + 2), 16) / 255;
        return channel <= 0.04045 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);
    });
    const luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
    const dark = 17 / 255;
    const darkLuminance = Math.pow((dark + 0.055) / 1.055, 2.4);
    const darkContrast = (luminance + 0.05) / (darkLuminance + 0.05);
    const lightContrast = 1.05 / (luminance + 0.05);

    if (darkContrast >= 4.5 && darkContrast >= lightContrast) return "#111111";
    return lightContrast >= 4.5 ? "#ffffff" : "#000000";
}

function lsdGetClusterSvgUrl(color, size) {
    const center = size / 2;
    const radius = (size - 2) / 2;
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '"><circle cx="' + center + '" cy="' + center + '" r="' + radius + '" fill="' + color + '" opacity=".22"/><circle cx="' + center + '" cy="' + center + '" r="' + (radius * .78) + '" fill="' + color + '" opacity=".58"/><circle cx="' + center + '" cy="' + center + '" r="' + (radius * .58) + '" fill="' + color + '" opacity="1" stroke="#ffffff" stroke-opacity=".45" stroke-width="1"/></svg>';

    return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
}

function lsdUpdateNumericPagination($skin, pagination) {
    const $current = $skin.find('.lsd-numeric-pagination-wrapper');
    const $next = jQuery(pagination).filter('.lsd-numeric-pagination-wrapper');
    if (!$next.length) {
        $current.remove();
        return;
    }

    if ($current.length) {
        $current.replaceWith($next);
        return;
    }

    const $listings = $skin.find('.lsd-listing-wrapper').first().parent();
    if ($listings.is('.lsd-viewstyle-grid, .lsd-viewstyle-list')) $listings.after($next);
    else {
        const $listWrapper = $skin.find('.lsd-list-wrapper');
        if ($listWrapper.length) $listWrapper.append($next);
        else $listings.after($next);
    }
}

let lsdLoadingPositionFrame = null;

function lsdUpdateLoadingPositions() {
    lsdLoadingPositionFrame = null;

    document.querySelectorAll('form.lsd-loading, div.lsd-loading').forEach(function (element) {
        const rectangle = element.getBoundingClientRect();
        const loaderSize = 34;
        const maximumTop = Math.max(rectangle.height - loaderSize, 0);
        const viewportCenterTop = (window.innerHeight / 2) - rectangle.top - (loaderSize / 2);
        const loadingTop = Math.min(Math.max(viewportCenterTop, 0), maximumTop);

        if (rectangle.height > 0) {
            element.style.setProperty('--lsd-fe-loading-top', loadingTop + 'px');
        }
    });
}

function lsdScheduleLoadingPositionUpdate() {
    if (lsdLoadingPositionFrame !== null) return;

    lsdLoadingPositionFrame = window.requestAnimationFrame(lsdUpdateLoadingPositions);
}

function lsdInitializeLoadingPositioning() {
    const observer = new MutationObserver(lsdScheduleLoadingPositionUpdate);

    observer.observe(document.body || document.documentElement, {
        subtree: true,
        attributes: true,
        attributeFilter: ['class'],
    });

    window.addEventListener('scroll', lsdScheduleLoadingPositionUpdate, {passive: true});
    window.addEventListener('resize', lsdScheduleLoadingPositionUpdate);
    lsdScheduleLoadingPositionUpdate();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', lsdInitializeLoadingPositioning);
} else {
    lsdInitializeLoadingPositioning();
}

const lsdDistanceReferenceKeys = [
    "sf-distance-reference-source",
    "sf-gps-latitude",
    "sf-gps-longitude",
];

function lsdNormalizeDistanceReferenceScope(scope) {
    if (typeof scope === "undefined" || scope === null) return "";

    const normalized = String(scope).trim();
    if (!normalized.length) return "";

    const numeric = parseInt(normalized, 10);
    if (!isNaN(numeric) && numeric > 0) return String(numeric);

    return normalized;
}

function lsdResolveDistanceReferenceScopes(scopeOrScopes, extraScopes = []) {
    const scopes = [];
    const appendScope = function (candidate) {
        if (Array.isArray(candidate)) {
            candidate.forEach(appendScope);
            return;
        }

        const normalized = lsdNormalizeDistanceReferenceScope(candidate);
        if (normalized && scopes.indexOf(normalized) === -1) scopes.push(normalized);
    };

    appendScope(scopeOrScopes);
    appendScope(extraScopes);

    return scopes;
}

function lsdNormalizeQueryKeys(keys) {
    if (Array.isArray(keys)) return keys.filter(key => typeof key === 'string' && key.length);
    if (typeof keys === 'string' && keys.length) return [keys];

    return [];
}

function lsdHasDistanceCoordinate(value) {
    if (typeof value === "undefined" || value === null) return false;

    const normalized = typeof value === "string" ? value.trim() : value;
    if (normalized === "") return false;

    return !isNaN(parseFloat(normalized));
}

function lsdClearQueryKeys(searchParams, keys) {
    lsdNormalizeQueryKeys(keys).forEach(function (key) {
        searchParams.delete(key);
    });
}

function lsdClearDistanceReference(scopeOrScopes, extraScopes = []) {
    lsdResolveDistanceReferenceScopes(scopeOrScopes, extraScopes).forEach(function (scope) {
        delete lsdDistanceReferenceState[scope];
    });

    return "";
}

function lsdSetDistanceReference(reference = {}, scopeOrScopes = []) {
    const scopes = lsdResolveDistanceReferenceScopes(scopeOrScopes);
    const source = typeof reference.source === "string" ? reference.source.trim() : "";
    const latitude = parseFloat(reference.latitude ?? reference.lat);
    const longitude = parseFloat(reference.longitude ?? reference.lng);

    if (source !== "gps" || isNaN(latitude) || isNaN(longitude)) {
        return lsdClearDistanceReference(scopes);
    }

    if (!scopes.length) return "";

    scopes.forEach(function (scope) {
        lsdDistanceReferenceState[scope] = {
            source: "gps",
            latitude: String(latitude),
            longitude: String(longitude),
        };
    });

    return lsdGetDistanceReferenceQuery(scopes[0]);
}

function lsdGetDistanceReferenceQuery(scope = null) {
    const normalizedScope = lsdNormalizeDistanceReferenceScope(scope);
    if (!normalizedScope || !lsdDistanceReferenceState[normalizedScope]) return "";

    const reference = lsdDistanceReferenceState[normalizedScope];
    if (
        reference.source !== "gps" ||
        reference.latitude === "" ||
        reference.longitude === ""
    ) return "";

    return [
        "sf-distance-reference-source=" + encodeURIComponent(reference.source),
        "sf-gps-latitude=" + encodeURIComponent(reference.latitude),
        "sf-gps-longitude=" + encodeURIComponent(reference.longitude),
    ].join("&");
}

function lsdExtractDistanceReferenceFromQuery(query = "") {
    if (typeof query !== "string" || !query.length) return null;

    let queryString = query.trim();
    const queryIndex = queryString.indexOf("?");
    if (queryIndex !== -1) queryString = queryString.substring(queryIndex + 1);

    const hashIndex = queryString.indexOf("#");
    if (hashIndex !== -1) queryString = queryString.substring(0, hashIndex);

    if (!queryString.length) return null;

    const searchParams = new URLSearchParams(queryString);
    const source = (searchParams.get("sf-distance-reference-source") || "").trim();
    const latitude = parseFloat(searchParams.get("sf-gps-latitude"));
    const longitude = parseFloat(searchParams.get("sf-gps-longitude"));

    if (source !== "gps" || isNaN(latitude) || isNaN(longitude)) return null;

    return {
        source: "gps",
        latitude: latitude,
        longitude: longitude,
    };
}

function lsdHydrateDistanceReferenceFromQuery(query = "", scopeOrScopes = [], clearWhenMissing = false) {
    const reference = lsdExtractDistanceReferenceFromQuery(query);
    if (!reference) {
        if (clearWhenMissing) return lsdClearDistanceReference(scopeOrScopes);

        return "";
    }

    return lsdSetDistanceReference(reference, scopeOrScopes);
}

function lsdAppendDistanceReferenceQuery(query = "", scope = null) {
    const referenceQuery = lsdGetDistanceReferenceQuery(scope);
    if (!referenceQuery) return query;
    if (!query) return referenceQuery;

    return referenceQuery + "&" + query;
}

function lsdRefreshDistanceReference(shortcodeId, scope = null, clearKeys = []) {
    const request = lsdGetDistanceReferenceQuery(scope);
    const id = parseInt(shortcodeId, 10);

    if (!request || isNaN(id)) return;

    $("body").trigger("lsd-sync", {
        id: id,
        request: request,
        clearKeys: clearKeys,
    });
}

function lsdSyncDistanceReference(shortcodeIds, scope = null) {
    if (!Array.isArray(shortcodeIds) || !shortcodeIds.length) return;

    shortcodeIds.forEach(function (shortcodeId) {
        lsdRefreshDistanceReference(shortcodeId, scope);
    });
}

// Listdom PAGE HISTORY PLUGIN
function ListdomPageHistory() {
    this.push = function (url, update = true, clearKeys = [], scope = null) {
        listdomPageHistoryCache = this.apply(listdomPageHistoryCache, url, clearKeys, scope);

        if (update) {
            try {
                history.pushState(
                    {search: 1},
                    "Search Results",
                    listdomPageHistoryCache
                );
            } catch (err) {
            }
        }
    };

    this.apply = function (source_qs, new_qs, clearKeys = [], scope = null) {
        source_qs = decodeURI(source_qs);
        new_qs = decodeURI(new_qs);

        if (new_qs.substring(0, 1) === "?") new_qs = new_qs.substring(1);
        let url = new URL(source_qs);
        let new_qs_sp = new URLSearchParams(new_qs);
        let requestClearKeys = lsdNormalizeQueryKeys(clearKeys);

        // The submission marker belongs only to the AJAX request, never to history.
        url.searchParams.delete("lsd_search_submit");
        new_qs_sp.delete("lsd_search_submit");

        if (scope !== null) {
            requestClearKeys = [...new Set([
                ...requestClearKeys,
                ...lsdDistanceReferenceKeys,
            ])];

            lsdClearQueryKeys(new_qs_sp, lsdDistanceReferenceKeys);
        }

        lsdClearQueryKeys(url.searchParams, requestClearKeys);

        new_qs_sp.forEach(function (value, key) {
            url.searchParams.delete(key);
        });

        new_qs_sp.forEach(function (value, key) {
            url.searchParams.append(key, value);
        });

        if (scope !== null) {
            const referenceQuery = lsdGetDistanceReferenceQuery(scope);

            if (referenceQuery) {
                new URLSearchParams(referenceQuery).forEach(function (value, key) {
                    url.searchParams.append(key, value);
                });
            }
        }

        return url.toString();
    };
}

function lsdShouldUpdateAddressBar(id) {
    if (
        typeof lsd_update_page_address !== "undefined" &&
        typeof lsd_update_page_address[id] !== "undefined"
    )
        return lsd_update_page_address[id];
    return true;
}

function lsdPushPaginationHistory(page, scope = null) {
    const normalizedPage = parseInt(page, 10);
    if (isNaN(normalizedPage) || normalizedPage < 1) return;
    const historyScope = lsdGetDistanceReferenceQuery(scope) ? scope : null;

    new ListdomPageHistory().push(
        "?paged=" + normalizedPage,
        lsdShouldUpdateAddressBar(scope),
        ["page", "paged"],
        historyScope
    );
}

function lsdPushSortHistory(orderby, order, scope = null) {
    const normalizedOrder = String(order || "").toUpperCase();
    if (!orderby || !["ASC", "DESC"].includes(normalizedOrder)) return;
    const historyScope = lsdGetDistanceReferenceQuery(scope) ? scope : null;

    new ListdomPageHistory().push(
        "?orderby=" + encodeURIComponent(orderby) + "&order=" + normalizedOrder,
        lsdShouldUpdateAddressBar(scope),
        ["page", "paged"],
        historyScope
    );
}

function lsdResetTimelineCarousel($skin) {
    if (typeof jQuery === 'undefined') return;
    const $ = jQuery;
    const $timeline = ($skin && $skin.length) ? $skin.find('.lsd-timeline-items') : $();

    if (!$timeline.length) return;

    const hasOwlCarousel = typeof $.fn !== 'undefined' && typeof $.fn.owlCarousel === 'function';
    if (hasOwlCarousel && $timeline.hasClass('owl-loaded')) {
        $timeline.trigger('destroy.owl.carousel');
    }

    $timeline.removeClass('owl-loaded owl-hidden owl-drag owl-grab');

    const $stageOuter = $timeline.children('.owl-stage-outer');
    if ($stageOuter.length) $stageOuter.children().unwrap();

    const $stage = $timeline.children('.owl-stage');
    if ($stage.length) $stage.children().unwrap();
}

// Requests Object for Skins
let listdomRequests = {};

function lsdSearchSubmitted(request) {
    return new URLSearchParams(request).get("lsd_search_submit") === "1";
}

function lsdHasListingSync(id) {
    return jQuery('#lsd_skin' + id).is(
        '.lsd-list-view-wrapper, .lsd-grid-view-wrapper, .lsd-table-view-wrapper, ' +
        '.lsd-accordion-view-wrapper, .lsd-gallery-view-wrapper, .lsd-timeline-view-wrapper, ' +
        '.lsd-mosaic-view-wrapper, .lsd-side-view-wrapper, .lsd-listgrid-view-wrapper, ' +
        '.lsd-masonry-view-wrapper'
    );
}

// Listdom REQUEST PLUGIN
function ListdomRequest(id, settings) {
    this.id = id;
    this.settings = settings;

    this.get = function (request, atts, clearKeys = []) {
        // Get Cached Request
        let cached = listdomRequests[this.id];
        if (!cached) cached = "?";
        const requestFromLocation = request === "";

        if (requestFromLocation) {
            let url = new URL(window.location.href);
            url.searchParams.delete("lsd_search_submit");
            request = url.searchParams.toString();
        }

        lsdHydrateDistanceReferenceFromQuery(request, this.id, requestFromLocation);

        // Render new Request
        const requestClearKeys = [...new Set([
            ...lsdNormalizeQueryKeys(clearKeys),
            ...lsdDistanceReferenceKeys,
        ])];
        let newParameters = [atts, request].filter(Boolean).join("&");
        newParameters = lsdAppendDistanceReferenceQuery(newParameters, this.id);
        let rendered = this.apply(cached, newParameters, requestClearKeys);

        // Push to Object
        const cachedParameters = new URLSearchParams(rendered);
        cachedParameters.delete("lsd_search_submit");
        cachedParameters.delete("map_objects");
        cachedParameters.delete("map_sidebar");
        listdomRequests[this.id] = cachedParameters.toString();

        // Return Rendered Parameters
        return rendered;
    };

    this.search = function (request, atts, clearKeys = []) {
        const parameters = new URLSearchParams(this.get(request, atts, clearKeys));
        parameters.delete("map_objects");
        parameters.delete("map_sidebar");

        // Recalculate for this destination, including connected shortcodes and collapsed maps.
        const skin = document.getElementById("lsd_skin" + this.id);
        const map = new ListdomMaps(this.id).get();
        if (skin || map) {
            parameters.set("map_objects", map || skin.querySelector(".lsd-map-canvas") ? "1" : "0");
            if (skin) parameters.set("map_sidebar", skin.querySelector(".lsd-map-sidebar-listings") ? "1" : "0");
        }

        return parameters.toString();
    };

    this.apply = function (source_qs, new_qs, clearKeys = []) {
        source_qs = decodeURI(source_qs);
        new_qs = decodeURI(new_qs);

        let source_qs_sp = new URLSearchParams(source_qs);
        let new_qs_sp = new URLSearchParams(new_qs);

        lsdClearQueryKeys(source_qs_sp, clearKeys);

        // Remove New Keys from Source Query String
        new_qs_sp.forEach(function (value, key) {
            source_qs_sp.delete(key);
        });

        // Add New Query Strings
        new_qs_sp.forEach(function (value, key) {
            source_qs_sp.append(key, value);
        });

        return source_qs_sp.toString();
    };
}

// Skin Maps
let listdomSkinMaps = {};

// Listdom MAPS PLUGIN
function ListdomMaps(id) {
    this.id = id;

    this.set = function (map) {
        // Push to Object
        listdomSkinMaps[this.id] = map;
    };

    this.get = function () {
        // Get Map
        if (typeof listdomSkinMaps[this.id] !== "undefined")
            return listdomSkinMaps[this.id];
        return false;
    };

    this.load = function (objects) {
        // Get Map
        let map = this.get();

        // Map Not Found
        if (!map) return false;

        map.load(objects);
    };

    this.openListing = function (listingId) {
        let map = this.get();

        if (!map || typeof map.openListing !== "function") return false;

        return map.openListing(listingId);
    };
}

// Listdom DETAILS PLUGIN
function ListdomDetails(id, link, settings) {
    this.id = id;
    this.link = link;
    this.settings = settings;
    this.body = jQuery('body');

    this.lightbox = function () {
        jQuery.featherlight({
            iframe: this.link,
            iframeWidth: 1200,
            iframeHeight: jQuery(window).height() * 0.9,
        });
    };

    this.get = function (selector) {
        return jQuery(selector);
    }

    this.getOverlay = function () {
        // Overlay
        let $overlay = this.get('.lsd-panel-overlay');

        if (!$overlay.length) {
            this.body.append('<div class="lsd-panel-overlay"></div>');

            // Overlay
            $overlay = this.get('.lsd-panel-overlay');
        }

        return $overlay;
    }

    this.getPanel = function (name) {
        // Panel
        let $panel = this.get('.' + name);
        let created = false;

        if (!$panel.length) {
            this.body.append('<div class="lsd-panel ' + name + '"></div>');

            // Panel
            $panel = this.get('.' + name);
            created = true;
        }

        return [$panel, created];
    }

    this.panel = function ($panel, created) {
        this.$panel = $panel;

        // Add Iframe
        $panel.html(`
            <div class="lsd-panel-close"><i class="lsd-icon fa fa-window-close"></i></div>
            <iframe src="${this.link}"></iframe>
        `);

        // Open Panel
        if (created) setTimeout(() => $panel.addClass('lsd-panel-open'), 10);
        else $panel.addClass('lsd-panel-open');

        // Overlay
        const $overlay = this.getOverlay();
        $overlay.addClass('lsd-active');

        // Prevent background scrolling without changing the current scroll position.
        if (
            !$panel.data('lsdPanelOwnsScrollLock') &&
            typeof ListdomPageScroll !== 'undefined' &&
            typeof ListdomPageScroll.stop === 'function' &&
            !ListdomPageScroll.isLocked
        ) {
            ListdomPageScroll.stop();
            $panel.data('lsdPanelOwnsScrollLock', true);
        }

        // Close Panel by Icon
        $panel.find('.lsd-panel-close i')
        .off('click.listdomPanel')
        .on('click.listdomPanel', () => this.closePanel());

        // Close Panel by Overlay
        $overlay
        .off('click.listdomPanel')
        .on('click.listdomPanel', () => this.closePanel());

        // Close Panel by Key
        jQuery(document)
        .off('keydown.listdomPanel')
        .on('keydown.listdomPanel', (event) => {
            if (event.key === 'Escape' && $panel.hasClass('lsd-panel-open')) {
                this.closePanel();
            }
        });
    }

    this.rightPanel = function () {
        // Panel
        let [$panel, created] = this.getPanel('lsd-right-panel');

        this.panel($panel, created);
    };

    this.leftPanel = function () {
        // Panel
        let [$panel, created] = this.getPanel('lsd-left-panel');

        this.panel($panel, created);
    };

    this.bottomPanel = function () {
        // Panel
        let [$panel, created] = this.getPanel('lsd-bottom-panel');

        this.panel($panel, created);
    };

    this.closePanel = function () {
        const $panel = this.$panel;
        if (!$panel || !$panel.length || !$panel.hasClass('lsd-panel-open')) return;

        // Overlay
        const $overlay = this.getOverlay();
        $overlay.removeClass('lsd-active');

        // Panel
        $panel.removeClass('lsd-panel-open');

        // Restore background scrolling.
        if ($panel.data('lsdPanelOwnsScrollLock')) {
            $panel.removeData('lsdPanelOwnsScrollLock');

            if (typeof ListdomPageScroll !== 'undefined' && typeof ListdomPageScroll.start === 'function') {
                ListdomPageScroll.start();
            }
        }
    }
}

// Listdom LIST SKIN PLUGIN
(function ($) {
    $.fn.listdomListSkin = function (options) {
        // Default Options
        let settings = $.extend(
            {
                // These are the defaults.
                id: 0,
                load_more: 0,
                infinite_scroll: 0,
                infinite_locked: false,
                ajax_url: "",
                next_page: 2,
                atts: "",
                limit: 300,
                nonce: "",
            },
            options
        );

        // Listdom Request Plugin
        let req = new ListdomRequest(settings.id, settings);
        req.get("", settings.atts);

        // Wrapper
        let $wrapper = $("#lsd_skin" + settings.id);

        // List Wrapper
        const $list_wrapper = $('.lsd-list-wrapper');

        // Set the listener
        setListeners();

        function setListeners() {
            // Load More
            if (parseInt(settings.load_more)) {
                $("#lsd_skin" + settings.id + " .lsd-load-more").on(
                    "click",
                    function () {
                        loadMore();
                    }
                );
            }

            // Infinite Scroll
            if (parseInt(settings.infinite_scroll)) {
                $(window).on("scroll", function () {
                    let $target = $("#lsd_skin" + settings.id + " .lsd-load-more");

                    let hT = $target.offset().top,
                        hH = $target.outerHeight(),
                        wH = $(window).height(),
                        wS = $(this).scrollTop();

                    if (wS + 100 > hT + hH - wH && !settings.infinite_locked) {
                        settings.infinite_locked = true;
                        loadMore();
                    }
                });
            }

            // Sortbar
            $("#lsd_skin" + settings.id + " .lsd-view-sortbar-wrapper li").on(
                "click",
                function () {
                    let $option = $(this);
                    let orderby = $option.data("orderby");
                    let order = $option.data("order");

                    $("#lsd_skin" + settings.id + " .lsd-view-sortbar-wrapper li").removeClass("lsd-active");
                    $("#lsd_skin" + settings.id + " .lsd-view-sortbar-wrapper li i").remove();

                    $option.addClass("lsd-active");

                    if (order === "DESC") {
                        $option.data("order", "ASC");
                        $option.append(
                            '<i class="lsd-icon fas fa-sort-amount-down" aria-hidden="true"></i>'
                        );
                    } else {
                        $option.data("order", "DESC");
                        $option.append(
                            '<i class="lsd-icon fas fa-sort-amount-up" aria-hidden="true"></i>'
                        );
                    }

                    sort(orderby, order);
                }
            );

            // Sort Dropdown
            $("#lsd_skin" + settings.id + " .lsd-sortbar-dropdown select").on(
                "change",
                function () {
                    let $select = $(this);
                    let orderby = $select.val();
                    let order = $select.find($(":selected")).data("order");

                    sort(orderby, order);
                }
            );

            // Numeric Pagination Click Event
            $(document).on("click", "#lsd_skin" + settings.id + " .lsd-numeric-pagination a", function (e) {
                e.preventDefault();

                let $button = $(this);
                let page = $button.data("page");

                if (!page)
                {
                    page = $("#lsd_skin" + settings.id).data("next-page");

                    // Prev Page
                    if ($button.hasClass('prev'))
                    {
                        page = parseInt(page) - 2;
                        if (page < 1) page = 1;
                    }
                }

                // Add loading class
                $list_wrapper.addClass('lsd-loading');

                lsdPushPaginationHistory(page, settings.id);

                loadMore(false, parseInt(page));
            });

            // Sync
            $('body').on('lsd-sync', function (e, {id, request, clearKeys = []}) {
                if (id !== parseInt(settings.id)) return;

                req.get(request, '', clearKeys);
                $("#lsd_skin" + settings.id).data("next-page", 1);

                loadMore(false, null, lsdSearchSubmitted(request));
            });
        }

        function loadMore(append = true, page = null, submitted = false) {
            if (typeof append === 'undefined') append = true;

            // Get button and wrapper
            let $button = $("#lsd_skin" + settings.id + " .lsd-load-more");
            let $wrapper = $("#lsd_skin" + settings.id + " .lsd-load-more-wrapper");

            // Add loading Class
            $button.addClass("lsd-load-more-loading");

            // Next Page
            let next_page = page || $("#lsd_skin" + settings.id).data("next-page");

            lsdPushPaginationHistory(next_page, settings.id);

            $.ajax({
                url: settings.ajax_url,
                data:
                    "action=lsd_list_load_more&" +
                    req.get("page=" + next_page + (submitted ? "&lsd_search_submit=1" : ""), settings.atts),
                dataType: "json",
                type: "post",
                success: function (response) {
                    if (response.count === 0 && append) {
                        // Adjust Loading Classes
                        $list_wrapper.removeClass('lsd-loading');
                        $button.removeClass("lsd-load-more-loading");
                        $wrapper.addClass("lsd-util-hide");
                    } else {
                        // Adjust Loading Classes
                        $button
                            .removeClass("lsd-util-hide")
                            .removeClass("lsd-load-more-loading");
                        if (parseInt(settings.load_more)) $wrapper.removeClass("lsd-util-hide");
                        $list_wrapper.removeClass('lsd-loading');

                        // Append Items
                        if (!append) $("#lsd_skin" + settings.id + " .lsd-listing-wrapper").html(response.html);
                        else $("#lsd_skin" + settings.id + " .lsd-listing-wrapper").append(response.html);

                        // Update Pagination
                        lsdUpdateNumericPagination($("#lsd_skin" + settings.id), response.pagination);

                        if (response.total <= next_page * settings.limit) {
                            // Adjust Loading Classes
                            $list_wrapper.removeClass('lsd-loading');
                            $button.removeClass("lsd-load-more-loading");
                            $wrapper.addClass("lsd-util-hide");
                        }

                        // Update the Next Page
                        $("#lsd_skin" + settings.id).data("next-page", response.next_page);

                        // Release Lock of Infinite Scroll
                        settings.infinite_locked = false;

                        // Trigger
                        listdom_onload();
                    }
                },
                error: function () {
                },
            });
        }

        function sort(orderby, order) {
            // Loading Style
            $wrapper.fadeTo(200, 0.7);
            lsdPushSortHistory(orderby, order, settings.id);

            $.ajax({
                url: settings.ajax_url,
                data:
                    "action=lsd_list_sort&" +
                    req.get(
                        "orderby=" + orderby + "&order=" + order,
                        settings.atts
                    )+"&page=1",
                dataType: "json",
                type: "post",
                success: function (response) {
                    if (response.success === 1) {
                        // Display New Items
                        $("#lsd_skin" + settings.id + " .lsd-listing-wrapper").html(
                            response.html
                        );

                        // Update Pagination
                        lsdUpdateNumericPagination($("#lsd_skin" + settings.id), response.pagination);

                        if (parseInt(settings.load_more) && response.total > response.count) {
                            // Show Load More
                            $(
                                "#lsd_skin" + settings.id + " .lsd-load-more-wrapper"
                            ).removeClass("lsd-util-hide");
                            $("#lsd_skin" + settings.id + " .lsd-load-more").removeClass(
                                "lsd-util-hide"
                            );

                            // Update the Next Page
                            $("#lsd_skin" + settings.id).data("next-page", 2);
                        }

                        // Update Seed
                        if (typeof response.seed != "undefined" && response.seed)
                            settings.atts += "&atts[seed]=" + response.seed;

                        // Trigger
                        listdom_onload();
                    }

                    // Loading Style
                    $wrapper.fadeTo(200, 1);
                },
                error: function () {
                },
            });
        }
    };
})(jQuery);

// Listdom GRID SKIN PLUGIN
(function ($) {
    $.fn.listdomGridSkin = function (options) {
        // Default Options
        let settings = $.extend(
            {
                // These are the defaults.
                id: 0,
                load_more: 0,
                infinite_scroll: 0,
                infinite_locked: false,
                ajax_url: "",
                next_page: 2,
                atts: "",
                limit: 300,
                nonce: "",
            },
            options
        );

        // Listdom Request Plugin
        let req = new ListdomRequest(settings.id, settings);
        req.get("", settings.atts);

        // Wrapper
        let $wrapper = $("#lsd_skin" + settings.id);

        // List Wrapper
        const $list_wrapper = $('.lsd-list-wrapper');

        // Set the listeners
        setListeners();

        function setListeners() {
            // Set load more listener
            if (parseInt(settings.load_more)) {
                $("#lsd_skin" + settings.id + " .lsd-load-more").on(
                    "click",
                    function () {
                        loadMore();
                    }
                );
            }

            // Infinite Scroll
            if (parseInt(settings.infinite_scroll)) {
                $(window).on("scroll", function () {
                    let $target = $("#lsd_skin" + settings.id + " .lsd-load-more");

                    let hT = $target.offset().top,
                        hH = $target.outerHeight(),
                        wH = $(window).height(),
                        wS = $(this).scrollTop();

                    if (wS + 100 > hT + hH - wH && !settings.infinite_locked) {
                        settings.infinite_locked = true;
                        loadMore();
                    }
                });
            }

            // Sortbar
            $("#lsd_skin" + settings.id + " .lsd-view-sortbar-wrapper li").on(
                "click",
                function () {
                    let $option = $(this);
                    let orderby = $option.data("orderby");
                    let order = $option.data("order");

                    $(
                        "#lsd_skin" + settings.id + " .lsd-view-sortbar-wrapper li"
                    ).removeClass("lsd-active");
                    $(
                        "#lsd_skin" + settings.id + " .lsd-view-sortbar-wrapper li i"
                    ).remove();

                    $option.addClass("lsd-active");

                    if (order === "DESC") {
                        $option.data("order", "ASC");
                        $option.append(
                            '<i class="lsd-icon fas fa-sort-amount-down" aria-hidden="true"></i>'
                        );
                    } else {
                        $option.data("order", "DESC");
                        $option.append(
                            '<i class="lsd-icon fas fa-sort-amount-up" aria-hidden="true"></i>'
                        );
                    }

                    sort(orderby, order);
                }
            );

            // Sort Dropdown
            $("#lsd_skin" + settings.id + " .lsd-sortbar-dropdown select").on(
                "change",
                function () {
                    let $select = $(this);
                    let orderby = $select.val();
                    let order = $select.find(":selected").data("order");

                    sort(orderby, order);
                }
            );

            // Numeric Pagination Click Event
            $(document).on("click", "#lsd_skin" + settings.id + " .lsd-numeric-pagination a", function (e) {
                e.preventDefault();

                let $button = $(this);
                let page = $button.data("page");

                if (!page)
                {
                    page = $("#lsd_skin" + settings.id).data("next-page");

                    // Prev Page
                    if ($button.hasClass('prev'))
                    {
                        page = parseInt(page) - 2;
                        if (page < 1) page = 1;
                    }
                }

                // Add loading class
                $list_wrapper.addClass('lsd-loading');

                lsdPushPaginationHistory(page, settings.id);

                loadMore(false, parseInt(page));
            });

            // Sync
            $('body').on('lsd-sync', function (e, {id, request, clearKeys = []}) {
                if (id !== parseInt(settings.id)) return;

                req.get(request, '', clearKeys);
                $("#lsd_skin" + settings.id).data("next-page", 1);

                loadMore(false, null, lsdSearchSubmitted(request));
            });
        }

        function loadMore(append = true, page = null, submitted = false) {
            if (typeof append === 'undefined') append = true;

            // Get button and wrapper
            let $button = $("#lsd_skin" + settings.id + " .lsd-load-more");
            let $wrapper = $("#lsd_skin" + settings.id + " .lsd-load-more-wrapper");

            // Add loading Class
            $button.addClass("lsd-load-more-loading");

            // Next Page
            let next_page = page || $("#lsd_skin" + settings.id).data("next-page");

            lsdPushPaginationHistory(next_page, settings.id);

            $.ajax({
                url: settings.ajax_url,
                data:
                    "action=lsd_grid_load_more&" +
                    req.get("page=" + next_page + (submitted ? "&lsd_search_submit=1" : ""), settings.atts),
                dataType: "json",
                type: "post",
                success: function (response) {
                    if (response.count === 0 && append) {
                        // Adjust Loading Classes
                        $list_wrapper.removeClass('lsd-loading');
                        $button.removeClass("lsd-load-more-loading");
                        $wrapper.addClass("lsd-util-hide");
                    } else {
                        // Adjust Loading Classes
                        $button
                            .removeClass("lsd-util-hide")
                            .removeClass("lsd-load-more-loading");
                        if (parseInt(settings.load_more)) $wrapper.removeClass("lsd-util-hide");

                        $list_wrapper.removeClass('lsd-loading');

                        // Append Items
                        if (!append) $("#lsd_skin" + settings.id + " .lsd-listing-wrapper").html(response.html);
                        else $("#lsd_skin" + settings.id + " .lsd-listing-wrapper").append(response.html);

                        // Update Pagination
                        lsdUpdateNumericPagination($("#lsd_skin" + settings.id), response.pagination);

                        if (response.total <= next_page * settings.limit) {
                            // Adjust Loading Classes
                            $list_wrapper.removeClass('lsd-loading');
                            $button.removeClass("lsd-load-more-loading");
                            $wrapper.addClass("lsd-util-hide");
                        }

                        // Update the Next Page
                        $("#lsd_skin" + settings.id).data("next-page", response.next_page);

                        // Release Lock of Infinite Scroll
                        settings.infinite_locked = false;

                        // Trigger
                        listdom_onload();
                    }
                },
                error: function () {
                },
            });
        }

        function sort(orderby, order) {
            // Loading Style
            $wrapper.fadeTo(200, 0.7);
            lsdPushSortHistory(orderby, order, settings.id);

            $.ajax({
                url: settings.ajax_url,
                data:
                    "action=lsd_grid_sort&" +
                    req.get(
                        "orderby=" + orderby + "&order=" + order,
                        settings.atts
                    )+"&page=1",
                dataType: "json",
                type: "post",
                success: function (response) {
                    if (response.success === 1) {
                        // Display New Items
                        $("#lsd_skin" + settings.id + " .lsd-listing-wrapper").html(
                            response.html
                        );

                        // Update Pagination
                        lsdUpdateNumericPagination($("#lsd_skin" + settings.id), response.pagination);

                        if (parseInt(settings.load_more) && response.total > response.count) {
                            // Show Load More
                            $("#lsd_skin" + settings.id + " .lsd-load-more-wrapper").removeClass("lsd-util-hide");
                            $("#lsd_skin" + settings.id + " .lsd-load-more").removeClass("lsd-util-hide");

                            // Update the Next Page
                            $("#lsd_skin" + settings.id).data("next-page", 2);
                        }

                        // Update Seed
                        if (typeof response.seed != "undefined" && response.seed)
                            settings.atts += "&atts[seed]=" + response.seed;

                        // Trigger
                        listdom_onload();
                    }

                    // Loading Style
                    $wrapper.fadeTo(200, 1);
                },
                error: function () {
                },
            });
        }
    };
})(jQuery);

// Listdom TABLE SKIN PLUGIN
(function ($) {
    $.fn.listdomTableSkin = function (options) {
        // Default Options
        let settings = $.extend(
            {
                // These are the defaults.
                id: 0,
                load_more: 0,
                infinite_scroll: 0,
                infinite_locked: false,
                ajax_url: "",
                next_page: 2,
                atts: "",
                limit: 300,
                nonce: "",
            },
            options
        );

        // Listdom Request Plugin
        let req = new ListdomRequest(settings.id, settings);
        req.get("", settings.atts);

        // Wrapper
        let $wrapper = $("#lsd_skin" + settings.id);

        // List Wrapper
        const $list_wrapper = $('.lsd-list-wrapper');

        let columnsConfig = settings.columns || null;
        if (columnsConfig && typeof columnsConfig === 'string') {
            try {
                columnsConfig = JSON.parse(columnsConfig);
            } catch (e) {
                columnsConfig = null;
            }
        }

        let currentDevice = null;
        let resizeTimer = null;

        // Set the listeners
        setListeners();

        applyColumns(true);

        $(window).on('resize', function () {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(function () {
                applyColumns();
            }, 150);
        });

        function setListeners() {
            // Set load more listener
            if (parseInt(settings.load_more)) {
                $("#lsd_skin" + settings.id + " .lsd-load-more").on(
                    "click",
                    function () {
                        loadMore();
                    }
                );
            }

            // Infinite Scroll
            if (parseInt(settings.infinite_scroll)) {
                $(window).on("scroll", function () {
                    let $target = $("#lsd_skin" + settings.id + " .lsd-load-more");

                    let hT = $target.offset().top,
                        hH = $target.outerHeight(),
                        wH = $(window).height(),
                        wS = $(this).scrollTop();

                    if (wS + 100 > hT + hH - wH && !settings.infinite_locked) {
                        settings.infinite_locked = true;
                        loadMore();
                    }
                });
            }

            // Sortbar
            $("#lsd_skin" + settings.id + " .lsd-view-sortbar-wrapper li").on(
                "click",
                function () {
                    let $option = $(this);
                    let orderby = $option.data("orderby");
                    let order = $option.data("order");

                    $(
                        "#lsd_skin" + settings.id + " .lsd-view-sortbar-wrapper li"
                    ).removeClass("lsd-active");
                    $(
                        "#lsd_skin" + settings.id + " .lsd-view-sortbar-wrapper li i"
                    ).remove();

                    $option.addClass("lsd-active");

                    if (order === "DESC") {
                        $option.data("order", "ASC");
                        $option.append(
                            '<i class="lsd-icon fas fa-sort-amount-down" aria-hidden="true"></i>'
                        );
                    } else {
                        $option.data("order", "DESC");
                        $option.append(
                            '<i class="lsd-icon fas fa-sort-amount-up" aria-hidden="true"></i>'
                        );
                    }

                    sort(orderby, order);
                }
            );

            // Sort Dropdown
            $("#lsd_skin" + settings.id + " .lsd-sortbar-dropdown select").on(
                "change",
                function () {
                    let $select = $(this);
                    let orderby = $select.val();
                    let order = $select.find(":selected").data("order");

                    sort(orderby, order);
                }
            );

            // Numeric Pagination Click Event
            $(document).on("click", "#lsd_skin" + settings.id + " .lsd-numeric-pagination a", function (e) {
                e.preventDefault();

                let $button = $(this);
                let page = $button.data("page");

                if (!page)
                {
                    page = $("#lsd_skin" + settings.id).data("next-page");

                    // Prev Page
                    if ($button.hasClass('prev'))
                    {
                        page = parseInt(page) - 2;
                        if (page < 1) page = 1;
                    }
                }

                // Add loading class
                $list_wrapper.addClass('lsd-loading');

                lsdPushPaginationHistory(page, settings.id);

                loadMore(false, parseInt(page));
            });

            // Sync
            $('body').on('lsd-sync', function (e, {id, request, clearKeys = []}) {
                if (id !== parseInt(settings.id)) return;

                req.get(request, '', clearKeys);
                $("#lsd_skin" + settings.id).data("next-page", 1);

                loadMore(false, null, lsdSearchSubmitted(request));
            });
        }

        function detectDevice() {
            const width = window.innerWidth || document.documentElement.clientWidth || document.body.clientWidth;
            if (width <= 568) return 'mobile';
            if (width <= 992) return 'tablet';
            return 'desktop';
        }

        function applyColumns(force = false) {
            if (!columnsConfig || !columnsConfig.desktop) return;

            const device = detectDevice();
            if (!force && device === currentDevice) return;
            currentDevice = device;

            const baseConfig = columnsConfig.desktop || { columns: [] };
            const baseColumns = Array.isArray(baseConfig.columns) ? baseConfig.columns : [];

            let deviceConfig = columnsConfig[device] || {};
            const inherit = device !== 'desktop' && (typeof deviceConfig.inherit === 'undefined' || parseInt(deviceConfig.inherit));
            if (inherit) deviceConfig = baseConfig;

            const deviceColumns = Array.isArray(deviceConfig.columns) && deviceConfig.columns.length
                ? deviceConfig.columns
                : baseColumns;

            const baseLabels = {};
            baseColumns.forEach((col) => {
                if (!col || !col.key) return;
                if (typeof col.label !== 'undefined') baseLabels[col.key] = col.label;
            });

            const deviceLabels = {};
            deviceColumns.forEach((col) => {
                if (!col || !col.key) return;
                if (typeof col.label !== 'undefined') deviceLabels[col.key] = col.label;
            });

            const unionKeys = [];
            const addKeys = (columns) => {
                columns.forEach((col) => {
                    if (!col || !col.key) return;
                    if (!unionKeys.includes(col.key)) unionKeys.push(col.key);
                });
            };

            addKeys(baseColumns);
            addKeys(deviceColumns);

            const baseEnabled = {};
            const baseWidth = {};
            baseColumns.forEach((col) => {
                if (!col || !col.key) return;
                baseEnabled[col.key] = parseInt(col.enabled) ? 1 : 0;
                if (typeof col.width !== 'undefined' && col.width !== '') {
                    baseWidth[col.key] = parseInt(col.width, 10);
                }
            });

            const deviceEnabled = {};
            const deviceWidth = {};
            deviceColumns.forEach((col) => {
                if (!col || !col.key) return;
                if (typeof col.enabled !== 'undefined' && col.enabled !== '') deviceEnabled[col.key] = parseInt(col.enabled) ? 1 : 0;
                if (typeof col.width !== 'undefined' && col.width !== '') deviceWidth[col.key] = parseInt(col.width, 10);
            });

            const desiredOrder = [];
            deviceColumns.forEach((col) => {
                if (!col || !col.key) return;
                if (!desiredOrder.includes(col.key)) desiredOrder.push(col.key);
            });
            unionKeys.forEach((key) => {
                if (!desiredOrder.includes(key)) desiredOrder.push(key);
            });

            const $table = $("#lsd_skin" + settings.id + " .lsd-listing-table");
            if (!$table.length) return;

            const $headRow = $table.find('thead tr').first();
            const $bodyRows = $table.find('tbody tr');

            const reorderCells = ($row, selector) => {
                const cells = {};
                $row.find(selector).each(function () {
                    const $cell = $(this);
                    const key = $cell.data('column');
                    if (!key) return;
                    cells[key] = $cell;
                });

                desiredOrder.forEach((key) => {
                    if (cells[key]) $row.append(cells[key]);
                });
            };

            reorderCells($headRow, 'th');
            $bodyRows.each(function () {
                reorderCells($(this), 'td');
            });

            $headRow.find('th').each(function () {
                const $cell = $(this);
                const key = $cell.data('column');
                if (!key) return;

                if (Object.prototype.hasOwnProperty.call(deviceLabels, key)) $cell.text(deviceLabels[key]);
                else if (Object.prototype.hasOwnProperty.call(baseLabels, key)) $cell.text(baseLabels[key]);
            });

            const updateVisibility = ($row, selector) => {
                $row.find(selector).each(function () {
                    const $cell = $(this);
                    const key = $cell.data('column');
                    if (!key) return;

                    const enabled = typeof deviceEnabled[key] !== 'undefined'
                        ? deviceEnabled[key]
                        : (device === 'desktop'
                            ? (baseEnabled[key] || 0)
                            : (typeof baseEnabled[key] !== 'undefined' ? baseEnabled[key] : 0));

                    if (enabled) $cell.removeClass('lsd-table-column-hidden');
                    else $cell.addClass('lsd-table-column-hidden');

                    let width = '';
                    if (typeof deviceWidth[key] !== 'undefined') width = deviceWidth[key];
                    else if (typeof baseWidth[key] !== 'undefined') width = baseWidth[key];

                    width = parseInt(width, 10);
                    if (!width || width <= 0) width = 150;

                    $cell.css('width', width + 'px');
                });
            };

            updateVisibility($headRow, 'th');
            $bodyRows.each(function () {
                updateVisibility($(this), 'td');
            });

            let tableWidth = 0;
            $headRow.find('th:not(.lsd-table-column-hidden)').each(function () {
                tableWidth += parseInt(this.style.width, 10) || 150;
            });
            $table.css({ width: '100%', minWidth: tableWidth + 'px' });
            $table.closest('.lsd-h-scroll-shadow-content').trigger('lsd:update-scroll-shadow');
        }

        function loadMore(append = true, page = null, submitted = false) {
            if (typeof append === 'undefined') append = true;

            // Get button and wrapper
            let $button = $("#lsd_skin" + settings.id + " .lsd-load-more");
            let $wrapper = $("#lsd_skin" + settings.id + " .lsd-load-more-wrapper");

            // Add loading Class
            $button.addClass("lsd-load-more-loading");

            // Next Page
            let next_page = page || $("#lsd_skin" + settings.id).data("next-page");

            lsdPushPaginationHistory(next_page, settings.id);

            $.ajax({
                url: settings.ajax_url,
                data:
                    "action=lsd_table_load_more&" +
                    req.get("page=" + next_page + (submitted ? "&lsd_search_submit=1" : ""), settings.atts),
                dataType: "json",
                type: "post",
                success: function (response) {
                    if (response.count === 0 && append) {
                        // Adjust Loading Classes
                        $button.removeClass("lsd-load-more-loading");
                        $list_wrapper.removeClass('lsd-loading');
                        $wrapper.addClass("lsd-util-hide");
                    } else {
                        // Adjust Button Classes
                        $button
                            .removeClass("lsd-util-hide")
                            .removeClass("lsd-load-more-loading");

                        $list_wrapper.removeClass('lsd-loading');

                        // Append Items
                        if (!append) $("#lsd_skin" + settings.id + " .lsd-listing-wrapper").html(response.html);
                        else $("#lsd_skin" + settings.id + " .lsd-listing-wrapper").append(response.html);

                        // Update Pagination
                        $("#lsd_skin" + settings.id + " .lsd-numeric-pagination-wrapper").replaceWith(response.pagination);

                        if (response.total <= next_page * settings.limit) {
                            // Adjust Button Classes
                            $list_wrapper.removeClass('lsd-loading');
                            $button.removeClass("lsd-load-more-loading");
                            $wrapper.addClass("lsd-util-hide");
                        }

                        // Update the Next Page
                        $("#lsd_skin" + settings.id).data("next-page", response.next_page);

                        // Release Lock of Infinite Scroll
                        settings.infinite_locked = false;

                        // Trigger
                        listdom_onload();
                        applyColumns(true);
                    }
                },
                error: function () {
                },
            });
        }

        function sort(orderby, order) {
            // Loading Style
            $wrapper.fadeTo(200, 0.7);
            lsdPushSortHistory(orderby, order, settings.id);

            $.ajax({
                url: settings.ajax_url,
                data:
                    "action=lsd_table_sort&" +
                    req.get(
                        "orderby=" + orderby + "&order=" + order,
                        settings.atts
                    )+"&page=1",
                dataType: "json",
                type: "post",
                success: function (response) {
                    if (response.success === 1) {
                        // Display New Items
                        $(
                            "#lsd_skin" + settings.id + " .lsd-listing-wrapper"
                        ).html(response.html);

                        // Update Pagination
                        $("#lsd_skin" + settings.id + " .lsd-numeric-pagination-wrapper").replaceWith(response.pagination);

                        if (parseInt(settings.load_more) && response.total > response.count) {
                            // Show Load More
                            $(
                                "#lsd_skin" + settings.id + " .lsd-load-more-wrapper"
                            ).removeClass("lsd-util-hide");
                            $("#lsd_skin" + settings.id + " .lsd-load-more").removeClass(
                                "lsd-util-hide"
                            );

                            // Update the Next Page
                            $("#lsd_skin" + settings.id).data("next-page", 2);
                        }

                        // Update Seed
                        if (typeof response.seed != "undefined" && response.seed)
                            settings.atts += "&atts[seed]=" + response.seed;

                        // Trigger
                        listdom_onload();
                        applyColumns(true);
                    }

                    // Loading Style
                    $wrapper.fadeTo(200, 1);
                },
                error: function () {
                },
            });
        }
    };
})(jQuery);

// Listdom Accordion SKIN PLUGIN
(function ($) {
    $.fn.listdomAccordionSkin = function (options) {
        // Default Options
        let settings = $.extend(
            {
                // These are the defaults.
                id: 0,
                load_more: 0,
                infinite_scroll: 0,
                infinite_locked: false,
                ajax_url: "",
                next_page: 2,
                atts: "",
                limit: 300,
                nonce: "",
            },
            options
        );

        // Listdom Request Plugin
        let req = new ListdomRequest(settings.id, settings);
        req.get("", settings.atts);

        // Wrapper
        let $wrapper = $("#lsd_skin" + settings.id);

        // List Wrapper
        const $list_wrapper = $('.lsd-list-wrapper');

        // Set the listener
        setListeners();

        function setListeners() {
            // Load More
            if (parseInt(settings.load_more)) {
                $("#lsd_skin" + settings.id + " .lsd-load-more").on(
                    "click",
                    function () {
                        loadMore();
                    }
                );
            }

            // Infinite Scroll
            if (parseInt(settings.infinite_scroll)) {
                $(window).on("scroll", function () {
                    let $target = $("#lsd_skin" + settings.id + " .lsd-load-more");

                    let hT = $target.offset().top,
                        hH = $target.outerHeight(),
                        wH = $(window).height(),
                        wS = $(this).scrollTop();

                    if (wS + 100 > hT + hH - wH && !settings.infinite_locked) {
                        settings.infinite_locked = true;
                        loadMore();
                    }
                });
            }

            // Sortbar
            $("#lsd_skin" + settings.id + " .lsd-view-sortbar-wrapper li").on(
                "click",
                function () {
                    let $option = $(this);
                    let orderby = $option.data("orderby");
                    let order = $option.data("order");

                    $("#lsd_skin" + settings.id + " .lsd-view-sortbar-wrapper li").removeClass("lsd-active");
                    $("#lsd_skin" + settings.id + " .lsd-view-sortbar-wrapper li i").remove();

                    $option.addClass("lsd-active");

                    if (order === "DESC") {
                        $option.data("order", "ASC");
                        $option.append(
                            '<i class="lsd-icon fas fa-sort-amount-down" aria-hidden="true"></i>'
                        );
                    } else {
                        $option.data("order", "DESC");
                        $option.append(
                            '<i class="lsd-icon fas fa-sort-amount-up" aria-hidden="true"></i>'
                        );
                    }

                    sort(orderby, order);
                }
            );

            // Sort Dropdown
            $("#lsd_skin" + settings.id + " .lsd-sortbar-dropdown select").on(
                "change",
                function () {
                    let $select = $(this);
                    let orderby = $select.val();
                    let order = $select.find($(":selected")).data("order");

                    sort(orderby, order);
                }
            );

            // Numeric Pagination Click Event
            $(document).on("click", "#lsd_skin" + settings.id + " .lsd-numeric-pagination a", function (e) {
                e.preventDefault();

                let $button = $(this);
                let page = $button.data("page");

                if (!page)
                {
                    page = $("#lsd_skin" + settings.id).data("next-page");

                    // Prev Page
                    if ($button.hasClass('prev'))
                    {
                        page = parseInt(page) - 2;
                        if (page < 1) page = 1;
                    }
                }

                // Add loading class
                $list_wrapper.addClass('lsd-loading');

                lsdPushPaginationHistory(page, settings.id);

                loadMore(false, parseInt(page));
            });

            // Sync
            $('body').on('lsd-sync', function (e, {id, request, clearKeys = []}) {
                if (id !== parseInt(settings.id)) return;

                req.get(request, '', clearKeys);
                $("#lsd_skin" + settings.id).data("next-page", 1);

                loadMore(false, null, lsdSearchSubmitted(request));
            });

            $wrapper.find('.lsd-accordion-body').hide();
            $wrapper.find('.lsd-accordion-header').attr('aria-expanded', 'false').find('.accordion-arrow').removeClass('rotated');

            const accordionEvents = 'click.listdomAccordion' + settings.id + ' keydown.listdomAccordion' + settings.id;
            const accordionHeader = "#lsd_skin" + settings.id + ' .lsd-accordion-header';

            $(document)
                .off(accordionEvents, accordionHeader)
                .on(accordionEvents, accordionHeader, function (e) {
                    if ($(e.target).closest('a, button, input, select, textarea').length) return;
                    if (e.type === 'keydown' && (e.target !== this || e.repeat || (e.key !== 'Enter' && e.key !== ' '))) return;

                    e.preventDefault();

                    const $header = $(this);
                    const $body = $header.next('.lsd-accordion-body');
                    const expanded = $header.attr('aria-expanded') !== 'true';
                    const $siblings = $wrapper.find('.lsd-accordion-header').not($header);

                    $siblings.attr('aria-expanded', 'false').find('.accordion-arrow').removeClass('rotated');
                    $siblings.next('.lsd-accordion-body').stop(true, true).slideUp();

                    $body.stop(true, true);
                    $header.attr('aria-expanded', expanded ? 'true' : 'false');
                    $header.find('.accordion-arrow').toggleClass('rotated', expanded);

                    if (expanded) {
                        $body.slideDown(400, function () {
                            if ($body.is(':visible') && typeof listdom_image_slider === 'function') {
                                listdom_image_slider();
                            }
                        });
                    } else {
                        $body.slideUp(400);
                    }
                });
        }

        function loadMore(append = true, page = null, submitted = false) {
            if (typeof append === 'undefined') append = true;

            // Get button and wrapper
            let $button = $("#lsd_skin" + settings.id + " .lsd-load-more");
            let $wrapper = $("#lsd_skin" + settings.id + " .lsd-load-more-wrapper");

            // Add loading Class
            $button.addClass("lsd-load-more-loading");

            // Next Page
            let next_page = page || $("#lsd_skin" + settings.id).data("next-page");

            lsdPushPaginationHistory(next_page, settings.id);

            $.ajax({
                url: settings.ajax_url,
                data:
                    "action=lsd_accordion_load_more&" +
                    req.get("page=" + next_page + (submitted ? "&lsd_search_submit=1" : ""), settings.atts),
                dataType: "json",
                type: "post",
                success: function (response) {
                    if (response.count === 0 && append) {
                        // Adjust Loading Classes
                        $list_wrapper.removeClass('lsd-loading');
                        $button.removeClass("lsd-load-more-loading");
                        $wrapper.addClass("lsd-util-hide");
                    } else {
                        // Adjust Loading Classes
                        $button
                        .removeClass("lsd-util-hide")
                        .removeClass("lsd-load-more-loading");
                        $list_wrapper.removeClass('lsd-loading');

                        // Append Items
                        if (!append) $("#lsd_skin" + settings.id + " .lsd-listing-wrapper").html(response.html);
                        else $("#lsd_skin" + settings.id + " .lsd-listing-wrapper").append(response.html);

                        // Update Pagination
                        $("#lsd_skin" + settings.id + " .lsd-numeric-pagination-wrapper").replaceWith(response.pagination);

                        if (response.total <= next_page * settings.limit) {
                            // Adjust Loading Classes
                            $list_wrapper.removeClass('lsd-loading');
                            $button.removeClass("lsd-load-more-loading");
                            $wrapper.addClass("lsd-util-hide");
                        }

                        // Update the Next Page
                        $("#lsd_skin" + settings.id).data("next-page", response.next_page);

                        // Release Lock of Infinite Scroll
                        settings.infinite_locked = false;

                        // Trigger
                        listdom_onload();
                    }
                },
                error: function () {
                },
            });
        }

        function sort(orderby, order) {
            // Loading Style
            $wrapper.fadeTo(200, 0.7);
            lsdPushSortHistory(orderby, order, settings.id);

            $.ajax({
                url: settings.ajax_url,
                data:
                    "action=lsd_accordion_sort&" +
                    req.get(
                        "orderby=" + orderby + "&order=" + order,
                        settings.atts
                    )+"&page=1",
                dataType: "json",
                type: "post",
                success: function (response) {
                    if (response.success === 1) {
                        // Display New Items
                        $("#lsd_skin" + settings.id + " .lsd-listing-wrapper").html(
                            response.html
                        );

                        // Update Pagination
                        $("#lsd_skin" + settings.id + " .lsd-numeric-pagination-wrapper").replaceWith(response.pagination);

                        if (parseInt(settings.load_more) && response.total > response.count) {
                            // Show Load More
                            $(
                                "#lsd_skin" + settings.id + " .lsd-load-more-wrapper"
                            ).removeClass("lsd-util-hide");
                            $("#lsd_skin" + settings.id + " .lsd-load-more").removeClass(
                                "lsd-util-hide"
                            );

                            // Update the Next Page
                            $("#lsd_skin" + settings.id).data("next-page", 2);
                        }

                        // Update Seed
                        if (typeof response.seed != "undefined" && response.seed)
                            settings.atts += "&atts[seed]=" + response.seed;

                        // Trigger
                        listdom_onload();
                    }

                    // Loading Style
                    $wrapper.fadeTo(200, 1);
                },
                error: function () {
                },
            });
        }
    };
})(jQuery);

// Listdom GALLERY SKIN PLUGIN
(function ($) {
    $.fn.listdomGallerySkin = function (options) {
        // Default Options
        let settings = $.extend(
            {
                // These are the defaults.
                id: 0,
                load_more: 0,
                infinite_scroll: 0,
                infinite_locked: false,
                ajax_url: "",
                next_page: 2,
                atts: "",
                limit: 300,
                nonce: "",
                masonry: 0,
                rtl: false,
                duration: 400,
            },
            options
        );

        const $wrapper = $("#lsd_skin" + settings.id);
        let masonry = null;
        if (parseInt(settings.masonry)) {
            masonry = $("#lsd_skin" + settings.id + " .lsd-listing-wrapper");
        }

        // Listdom Request Plugin
        let req = new ListdomRequest(settings.id, settings);
        req.get("", settings.atts);

        setListeners();
        listdom_enable_listing_container_clicks($wrapper);

        function setListeners() {
            if (masonry) {
                masonry.isotope({
                    filter: "*",
                    transitionDuration: settings.duration,
                    originLeft: !settings.rtl,
                    masonry: {
                        gutter: 0
                    }
                });
            }

            // Set load more listener
            if (parseInt(settings.load_more)) {
                $("#lsd_skin" + settings.id + " .lsd-load-more").on("click", function () {
                    loadMore();
                });
            }

            // Infinite Scroll
            if (parseInt(settings.infinite_scroll)) {
                $(window).on("scroll", function () {
                    let $target = $("#lsd_skin" + settings.id + " .lsd-load-more");

                    let hT = $target.offset().top,
                        hH = $target.outerHeight(),
                        wH = $(window).height(),
                        wS = $(this).scrollTop();

                    if (wS + 100 > hT + hH - wH && !settings.infinite_locked) {
                        settings.infinite_locked = true;
                        loadMore();
                    }
                });
            }

            // Sortbar
            $("#lsd_skin" + settings.id + " .lsd-view-sortbar-wrapper li").on("click", function () {
                let $option = $(this);
                let orderby = $option.data("orderby");
                let order = $option.data("order");

                $("#lsd_skin" + settings.id + " .lsd-view-sortbar-wrapper li").removeClass("lsd-active");
                $("#lsd_skin" + settings.id + " .lsd-view-sortbar-wrapper li i").remove();

                $option.addClass("lsd-active");

                if (order === "DESC") {
                    $option.data("order", "ASC");
                    $option.append('<i class="lsd-icon fas fa-sort-amount-down" aria-hidden="true"></i>');
                } else {
                    $option.data("order", "DESC");
                    $option.append('<i class="lsd-icon fas fa-sort-amount-up" aria-hidden="true"></i>');
                }

                sort(orderby, order);
            });

            // Sort Dropdown
            $("#lsd_skin" + settings.id + " .lsd-sortbar-dropdown select").on("change", function () {
                let $select = $(this);
                let orderby = $select.val();
                let order = $select.find(":selected").data("order");

                sort(orderby, order);
            });

            // Numeric Pagination Click Event
            $(document).on("click", "#lsd_skin" + settings.id + " .lsd-numeric-pagination a", function (e) {
                e.preventDefault();

                let $button = $(this);
                let page = $button.data("page");

                if (!page) {
                    page = $("#lsd_skin" + settings.id).data("next-page");

                    // Prev Page
                    if ($button.hasClass('prev')) {
                        page = parseInt(page) - 2;
                        if (page < 1) page = 1;
                    }
                }

                // Add loading class
                $('.lsd-list-wrapper').addClass('lsd-loading');

                lsdPushPaginationHistory(page, settings.id);

                loadMore(false, parseInt(page));
            });

            // Sync
            $('body').on('lsd-sync', function (e, {id, request, clearKeys = []}) {
                if (id !== parseInt(settings.id)) return;

                req.get(request, '', clearKeys);
                $("#lsd_skin" + settings.id).data("next-page", 1);

                loadMore(false, null, lsdSearchSubmitted(request));
            });
        }

        function loadMore(append = true, page = null, submitted = false) {
            // Get button and wrapper
            let $button = $("#lsd_skin" + settings.id + " .lsd-load-more");
            let $loadMoreWrapper = $("#lsd_skin" + settings.id + " .lsd-load-more-wrapper");

            // Add loading Class
            $button.addClass("lsd-load-more-loading");

            // Next Page
            let next_page = page || $("#lsd_skin" + settings.id).data("next-page");

            lsdPushPaginationHistory(next_page, settings.id);

            $.ajax({
                url: settings.ajax_url,
                data: "action=lsd_gallery_load_more&" + req.get("page=" + next_page + (submitted ? "&lsd_search_submit=1" : ""), settings.atts),
                dataType: "json",
                type: "post",
                success: function (response) {
                    if (response.count === 0 && append) {
                        // Adjust Button Classes
                        $button.removeClass("lsd-load-more-loading");
                        $loadMoreWrapper.addClass("lsd-util-hide");
                        $('.lsd-list-wrapper').removeClass('lsd-loading');
                    } else {
                        // Adjust Button Classes
                        $button
                        .removeClass("lsd-util-hide")
                        .removeClass("lsd-load-more-loading");
                        $('.lsd-list-wrapper').removeClass('lsd-loading');

                        // Append Items
                        if (!append) $("#lsd_skin" + settings.id + " .lsd-listing-wrapper").html(response.html);
                        else $("#lsd_skin" + settings.id + " .lsd-listing-wrapper").append(response.html);

                        listdom_enable_listing_container_clicks($wrapper);

                        // Update Pagination
                        $("#lsd_skin" + settings.id + " .lsd-numeric-pagination-wrapper").replaceWith(response.pagination);

                        if (response.total <= next_page * settings.limit) {
                            // Adjust Button Classes
                            $button.removeClass("lsd-load-more-loading");
                            $loadMoreWrapper.addClass("lsd-util-hide");
                        }

                        // Update the Next Page
                        $("#lsd_skin" + settings.id).data("next-page", response.next_page);

                        // Release Lock of Infinite Scroll
                        settings.infinite_locked = false;

                        // Trigger
                        listdom_onload();

                        if (masonry) masonry.isotope('reloadItems').isotope();
                    }
                },
                error: function () {
                    $('.lsd-list-wrapper').removeClass('lsd-loading');
                },
            });
        }

        function sort(orderby, order) {
            // Loading Style
            $('.lsd-list-wrapper').addClass('lsd-loading');
            lsdPushSortHistory(orderby, order, settings.id);

            $.ajax({
                url: settings.ajax_url,
                data:
                    "action=lsd_gallery_sort&" +
                    req.get(
                        "orderby=" + orderby + "&order=" + order,
                        settings.atts
                    ) +
                    "&page=1",
                dataType: "json",
                type: "post",
                success: function (response) {
                    $("#lsd_skin" + settings.id + " .lsd-listing-wrapper").html(response.html);

                    // Update Pagination
                    $("#lsd_skin" + settings.id + " .lsd-numeric-pagination-wrapper").replaceWith(response.pagination);

                    // Update the Next Page
                    $("#lsd_skin" + settings.id).data("next-page", response.next_page);

                    // Release Lock of Infinite Scroll
                    settings.infinite_locked = false;

                    // Loading Style
                    $('.lsd-list-wrapper').removeClass('lsd-loading');

                    // Trigger
                    listdom_onload();

                    if (masonry) masonry.isotope('reloadItems').isotope();
                },
                error: function () {
                    $('.lsd-list-wrapper').removeClass('lsd-loading');
                },
            });
        }
    };
})(jQuery);

// Listdom Timeline SKIN PLUGIN
(function ($) {
    $.fn.listdomTimelineSkin = function (options) {
        // Default Options
        let settings = $.extend(
            {
                // These are the defaults.
                id: 0,
                load_more: 0,
                infinite_scroll: 0,
                infinite_locked: false,
                ajax_url: "",
                next_page: 2,
                atts: "",
                limit: 300,
                pagination: "loadmore",
                horizontal: 0,
                autoplay: 0,
                columns: 1,
                vertical_alignment: "zigzag",
                horizontal_alignment: "zigzag",
                style: "",
            },
            options
        );

        // Listdom Request Plugin
        let req = new ListdomRequest(settings.id, settings);
        req.get("", settings.atts);

        // Wrapper
        let $wrapper = $("#lsd_skin" + settings.id);

        // List Wrapper
        const $list_wrapper = $wrapper.find('.lsd-list-wrapper');
        let $items_wrapper = $wrapper.find('.lsd-timeline-items');
        const isHorizontal = parseInt(settings.horizontal) === 1;
        const autoplay = parseInt(settings.autoplay) === 1;
        const parsedColumns = parseInt(settings.columns, 10);
        const parsedLimit = parseInt(settings.limit, 10);
        const normalizedLimit = Math.max(1, isNaN(parsedLimit) ? 1 : parsedLimit);
        const columns = Math.max(1, isNaN(parsedColumns) ? normalizedLimit : parsedColumns);
        settings.limit = normalizedLimit;
        const horizontalAlignment = (settings.horizontal_alignment || 'zigzag').toString().toLowerCase();

        // Set the listener
        setListeners();
        rebuildHorizontalCarousel(true);
        if (isHorizontal) {
            $(window).on('resize orientationchange', function () {
                window.requestAnimationFrame(syncHorizontalTimeline);
            });
        }
        listdom_image_slider();

        $(window).on('lsd-search-success', function (event) {
            const detail = event.originalEvent ? event.originalEvent.detail : event.detail;
            if (!detail || parseInt(detail.shortcode) !== parseInt(settings.id)) return;

            const $currentWrapper = setItemsWrapper();
            if (!$currentWrapper.find('.lsd-timeline-item').length) {
                if ($currentWrapper.children().length || $currentWrapper.text().trim()) {
                    $wrapper.find('.lsd-timeline-empty').empty().append($currentWrapper.contents());
                }
                $currentWrapper.addClass('lsd-util-hide');
                return;
            }

            $wrapper.find('.lsd-timeline-empty').empty();
            $currentWrapper.removeClass('lsd-util-hide');
            rebuildHorizontalCarousel(true);
        });

        $(document).on('listdom:onload', function () {
            rebuildHorizontalCarousel();
        });

        function setListeners() {
            // Load More
            if (parseInt(settings.load_more)) {
                $("#lsd_skin" + settings.id + " .lsd-load-more").on(
                    "click",
                    function () {
                        loadMore();
                    }
                );
            }

            // Infinite Scroll
            if (parseInt(settings.infinite_scroll)) {
                $(window).on("scroll", function () {
                    let $target = $("#lsd_skin" + settings.id + " .lsd-load-more");

                    let hT = $target.offset().top,
                        hH = $target.outerHeight(),
                        wH = $(window).height(),
                        wS = $(this).scrollTop();

                    if (wS + 100 > hT + hH - wH && !settings.infinite_locked) {
                        settings.infinite_locked = true;
                        loadMore();
                    }
                });
            }

            // Sortbar
            $("#lsd_skin" + settings.id + " .lsd-view-sortbar-wrapper li").on(
                "click",
                function () {
                    let $option = $(this);
                    let orderby = $option.data("orderby");
                    let order = $option.data("order");

                    $("#lsd_skin" + settings.id + " .lsd-view-sortbar-wrapper li").removeClass("lsd-active");
                    $("#lsd_skin" + settings.id + " .lsd-view-sortbar-wrapper li i").remove();

                    $option.addClass("lsd-active");

                    if (order === "DESC") {
                        $option.data("order", "ASC");
                        $option.append(
                            '<i class="lsd-icon fas fa-sort-amount-down" aria-hidden="true"></i>'
                        );
                    } else {
                        $option.data("order", "DESC");
                        $option.append(
                            '<i class="lsd-icon fas fa-sort-amount-up" aria-hidden="true"></i>'
                        );
                    }

                    sort(orderby, order);
                }
            );

            // Sort Dropdown
            $("#lsd_skin" + settings.id + " .lsd-sortbar-dropdown select").on(
                "change",
                function () {
                    let $select = $(this);
                    let orderby = $select.val();
                    let order = $select.find($(":selected")).data("order");

                    sort(orderby, order);
                }
            );

            // Numeric Pagination Click Event
            $(document).on("click", "#lsd_skin" + settings.id + " .lsd-numeric-pagination a", function (e) {
                e.preventDefault();

                let $button = $(this);
                let page = $button.data("page");

                if (!page)
                {
                    page = $("#lsd_skin" + settings.id).data("next-page");

                    // Prev Page
                    if ($button.hasClass('prev'))
                    {
                        page = parseInt(page) - 2;
                        if (page < 1) page = 1;
                    }
                }

                // Add loading class
                $list_wrapper.addClass('lsd-loading');

                lsdPushPaginationHistory(page, settings.id);

                loadMore(false, parseInt(page));
            });

            // Sync
            $('body').on('lsd-sync', function (e, {id, request, clearKeys = []}) {
                if (id !== parseInt(settings.id)) return;

                req.get(request, '', clearKeys);
                $("#lsd_skin" + settings.id).data("next-page", 1);

                loadMore(false, null, lsdSearchSubmitted(request));
            });
        }

        function setItemsWrapper() {
            const $currentWrapper = $wrapper.find('.lsd-timeline-items');
            if ($currentWrapper.length) $items_wrapper = $currentWrapper;
            return $items_wrapper;
        }

        function rebuildHorizontalCarousel(forceSync = false) {
            const $currentWrapper = setItemsWrapper();
            if (!isHorizontal || !$items_wrapper.length || !$items_wrapper.find('.lsd-timeline-item').length) return;

            const needsInit = !$items_wrapper.hasClass('owl-loaded');
            if (needsInit) initCarousel();

            if (!needsInit || forceSync) {
                window.requestAnimationFrame(syncHorizontalTimeline);
            }
        }

        function syncHorizontalTimeline() {
            const $currentWrapper = setItemsWrapper();
            if (!isHorizontal || !$items_wrapper.length) return;

            const alignmentClasses = [
                'lsd-timeline-align-top',
                'lsd-timeline-align-bottom',
                'lsd-timeline-align-zigzag',
            ];

            $items_wrapper.removeClass(alignmentClasses.join(' '));

            let wrapperAlignment = 'lsd-timeline-align-zigzag';
            if (horizontalAlignment === 'top') wrapperAlignment = 'lsd-timeline-align-top';
            else if (horizontalAlignment === 'bottom') wrapperAlignment = 'lsd-timeline-align-bottom';

            $items_wrapper.addClass(wrapperAlignment);
            updateHorizontalPadding();
        }

        function updateHorizontalPadding() {
            const $currentWrapper = setItemsWrapper();
            const $stageOuter = $items_wrapper.closest('.lsd-listing-wrapper').find('.owl-stage-outer');
            if (!$stageOuter.length) return;

            const measureHeight = function (selector) {
                let maxHeight = 0;
                $items_wrapper.find(selector).each(function () {
                    const height = $(this).outerHeight(true);
                    if (!isNaN(height)) maxHeight = Math.max(maxHeight, height);
                });
                return maxHeight;
            };

            const topHeight = measureHeight('.lsd-timeline-top');
            const bottomHeight = measureHeight('.lsd-timeline-bottom');
            const buffer = 80;

            const topPadding = Math.ceil(topHeight + buffer);
            const bottomPadding = Math.ceil(bottomHeight + buffer);

            $stageOuter.css({
                'padding-top': topPadding + 'px',
                'padding-bottom': bottomPadding + 'px',
            });
        }

        function initCarousel() {
            const $currentWrapper = setItemsWrapper();
            if (!isHorizontal || !$items_wrapper.length || $items_wrapper.hasClass('owl-loaded')) return;
            if (typeof $.fn === 'undefined' || typeof $.fn.owlCarousel === 'undefined') return;

            const responsive = {
                0: { items: Math.min(columns, 1) },
                480: { items: Math.min(columns, 2) },
                768: { items: Math.min(columns, 2) },
                1024: { items: Math.min(columns, 3) },
                1280: { items: columns },
            };

            $items_wrapper.owlCarousel({
                items: columns,
                loop: false,
                autoplay: autoplay,
                autoplayHoverPause: true,
                dots: true,
                nav: false,
                margin: 10,
                responsiveClass: true,
                autoHeight: false,
                responsive: responsive,
            });

            window.requestAnimationFrame(syncHorizontalTimeline);
        }

        function updatePagination(html) {
            if (settings.pagination !== 'numeric') return;

            const $pagination = $wrapper.find('.lsd-numeric-pagination-wrapper');
            if ($pagination.length) $pagination.replaceWith(html);
            else if (html) $wrapper.find('.lsd-timeline-view-listings-wrapper').after(html);
        }

        function renderListings(html, append = true) {
            const $content = $($.parseHTML(html, document, true) || []);
            listdom_mount_fragment_assets($content);
            const $items = $content
            .filter('.lsd-timeline-item')
            .add($content.find('.lsd-timeline-item'));

            setItemsWrapper();
            const hasOwl = isHorizontal && $items_wrapper.hasClass('owl-loaded');

            // Replace mode
            if (!append) {
                if (!$items.length) {
                    lsdResetTimelineCarousel($wrapper);
                    $items_wrapper.empty().addClass('lsd-util-hide');
                    $wrapper.find('.lsd-timeline-empty').html(html);
                    listdom_onload();
                    return;
                }

                $wrapper.find('.lsd-timeline-empty').empty();
                $items_wrapper.removeClass('lsd-util-hide');
                if (hasOwl) {
                    $items_wrapper
                    .trigger('replace.owl.carousel', [$items])
                    .trigger('refresh.owl.carousel');
                } else {
                    $items_wrapper.html($items);
                    if (isHorizontal) initCarousel();
                }

                if (isHorizontal) requestAnimationFrame(syncHorizontalTimeline);
                listdom_onload();
                return;
            }

            // Append mode
            if (hasOwl) {
                $items.each(function () {
                    $items_wrapper.trigger('add.owl.carousel', [$(this)]);
                });
                $items_wrapper.trigger('refresh.owl.carousel');
            } else {
                $items_wrapper.append($items);
                if (isHorizontal) initCarousel();
            }

            if (isHorizontal) requestAnimationFrame(syncHorizontalTimeline);
            listdom_onload();
        }

        function loadMore(append = true, page = null, submitted = false) {
            if (typeof append === 'undefined') append = true;

            // Get button and wrapper
            let $button = $("#lsd_skin" + settings.id + " .lsd-load-more");
            let $loadMoreWrapper = $("#lsd_skin" + settings.id + " .lsd-load-more-wrapper");

            // Add loading Class
            $button.addClass("lsd-load-more-loading");

            // Next Page
            let next_page = page || $("#lsd_skin" + settings.id).data("next-page");

            lsdPushPaginationHistory(next_page, settings.id);

            $.ajax({
                url: settings.ajax_url,
                data:
                    "action=lsd_timeline_load_more&" +
                    req.get(
                        "page=" + next_page + "&limit=" + settings.limit + (submitted ? "&lsd_search_submit=1" : ""),
                        settings.atts
                    ),
                dataType: "json",
                type: "post",
                success: function (response) {
                    if (response.count === 0 && append) {
                        // Adjust Loading Classes
                        $list_wrapper.removeClass('lsd-loading');
                        $button.removeClass("lsd-load-more-loading");
                        $loadMoreWrapper.addClass("lsd-util-hide");
                    } else {
                        // Adjust Loading Classes
                        $button
                        .removeClass("lsd-util-hide")
                        .removeClass("lsd-load-more-loading");
                        $list_wrapper.removeClass('lsd-loading');

                        console.log(response);
                        // Append Items
                        renderListings(response.html, append);

                        // Update Pagination
                        updatePagination(response.pagination);

                        if (response.total <= next_page * settings.limit) {
                            // Adjust Loading Classes
                            $list_wrapper.removeClass('lsd-loading');
                            $button.removeClass("lsd-load-more-loading");
                            $loadMoreWrapper.addClass("lsd-util-hide");
                        } else $loadMoreWrapper.removeClass("lsd-util-hide");

                        // Update the Next Page
                        $("#lsd_skin" + settings.id).data("next-page", response.next_page);

                        // Release Lock of Infinite Scroll
                        settings.infinite_locked = false;
                    }
                },
                error: function () {
                },
            });
        }

        function sort(orderby, order) {
            // Loading Style
            $wrapper.fadeTo(200, 0.7);
            lsdPushSortHistory(orderby, order, settings.id);

            $.ajax({
                url: settings.ajax_url,
                data:
                    "action=lsd_timeline_sort&" +
                    req.get(
                        "orderby=" +
                            orderby +
                            "&order=" +
                            order +
                            "&limit=" +
                            settings.limit,
                        settings.atts
                    ) +
                    "&page=1",
                dataType: "json",
                type: "post",
                success: function (response) {
                    if (response.success === 1) {
                        // Display New Items
                        renderListings(response.html, false);

                        // Update Pagination
                        updatePagination(response.pagination);

                        const $loadMoreWrapper = $wrapper.find('.lsd-load-more-wrapper');
                        $loadMoreWrapper.toggleClass('lsd-util-hide', response.total <= response.count);
                        if (response.total > response.count) $loadMoreWrapper.find('.lsd-load-more').removeClass('lsd-util-hide');

                        // Update the Next Page
                        $wrapper.data('next-page', response.next_page);

                        // Update Seed
                        if (typeof response.seed != "undefined" && response.seed)
                            settings.atts += "&atts[seed]=" + response.seed;
                    }

                    // Loading Style
                    $wrapper.fadeTo(200, 1);
                },
                error: function () {
                },
            });
        }
    };
})(jQuery);

// Listdom Mosaic SKIN PLUGIN
(function ($) {
    $.fn.listdomMosaicSkin = function (options) {
        // Default Options
        let settings = $.extend(
            {
                // These are the defaults.
                id: 0,
                load_more: 0,
                infinite_scroll: 0,
                infinite_locked: false,
                ajax_url: "",
                next_page: 2,
                atts: "",
                limit: 300,
                nonce: "",
            },
            options
        );

        // Listdom Request Plugin
        let req = new ListdomRequest(settings.id, settings);
        req.get("", settings.atts);

        // Wrapper
        let $wrapper = $("#lsd_skin" + settings.id);

        // List Wrapper
        const $list_wrapper = $('.lsd-list-wrapper');

        // Set the listener
        setListeners();

        function setListeners() {
            // Load More
            if (parseInt(settings.load_more)) {
                $("#lsd_skin" + settings.id + " .lsd-load-more").on(
                    "click",
                    function () {
                        loadMore();
                    }
                );
            }

            // Infinite Scroll
            if (parseInt(settings.infinite_scroll)) {
                $(window).on("scroll", function () {
                    let $target = $("#lsd_skin" + settings.id + " .lsd-load-more");

                    let hT = $target.offset().top,
                        hH = $target.outerHeight(),
                        wH = $(window).height(),
                        wS = $(this).scrollTop();

                    if (wS + 100 > hT + hH - wH && !settings.infinite_locked) {
                        settings.infinite_locked = true;
                        loadMore();
                    }
                });
            }

            // Sortbar
            $("#lsd_skin" + settings.id + " .lsd-view-sortbar-wrapper li").on(
                "click",
                function () {
                    let $option = $(this);
                    let orderby = $option.data("orderby");
                    let order = $option.data("order");

                    $("#lsd_skin" + settings.id + " .lsd-view-sortbar-wrapper li").removeClass("lsd-active");
                    $("#lsd_skin" + settings.id + " .lsd-view-sortbar-wrapper li i").remove();

                    $option.addClass("lsd-active");

                    if (order === "DESC") {
                        $option.data("order", "ASC");
                        $option.append(
                            '<i class="lsd-icon fas fa-sort-amount-down" aria-hidden="true"></i>'
                        );
                    } else {
                        $option.data("order", "DESC");
                        $option.append(
                            '<i class="lsd-icon fas fa-sort-amount-up" aria-hidden="true"></i>'
                        );
                    }

                    sort(orderby, order);
                }
            );

            // Sort Dropdown
            $("#lsd_skin" + settings.id + " .lsd-sortbar-dropdown select").on(
                "change",
                function () {
                    let $select = $(this);
                    let orderby = $select.val();
                    let order = $select.find($(":selected")).data("order");

                    sort(orderby, order);
                }
            );

            // Numeric Pagination Click Event
            $(document).on("click", "#lsd_skin" + settings.id + " .lsd-numeric-pagination a", function (e) {
                e.preventDefault();

                let $button = $(this);
                let page = $button.data("page");

                if (!page)
                {
                    page = $("#lsd_skin" + settings.id).data("next-page");

                    // Prev Page
                    if ($button.hasClass('prev'))
                    {
                        page = parseInt(page) - 2;
                        if (page < 1) page = 1;
                    }
                }

                // Add loading class
                $list_wrapper.addClass('lsd-loading');

                lsdPushPaginationHistory(page, settings.id);

                loadMore(false, parseInt(page));
            });

            // Sync
            $('body').on('lsd-sync', function (e, {id, request, clearKeys = []}) {
                if (id !== parseInt(settings.id)) return;

                req.get(request, '', clearKeys);
                $("#lsd_skin" + settings.id).data("next-page", 1);

                loadMore(false, null, lsdSearchSubmitted(request));
            });
        }

        function loadMore(append = true, page = null, submitted = false) {
            if (typeof append === 'undefined') append = true;

            // Get button and wrapper
            let $button = $("#lsd_skin" + settings.id + " .lsd-load-more");
            let $wrapper = $("#lsd_skin" + settings.id + " .lsd-load-more-wrapper");

            // Add loading Class
            $button.addClass("lsd-load-more-loading");

            // Next Page
            let next_page = page || $("#lsd_skin" + settings.id).data("next-page");

            lsdPushPaginationHistory(next_page, settings.id);

            $.ajax({
                url: settings.ajax_url,
                data:
                    "action=lsd_mosaic_load_more&" +
                    req.get("page=" + next_page + (submitted ? "&lsd_search_submit=1" : ""), settings.atts),
                dataType: "json",
                type: "post",
                success: function (response) {
                    if (response.count === 0 && append) {
                        // Adjust Loading Classes
                        $list_wrapper.removeClass('lsd-loading');
                        $button.removeClass("lsd-load-more-loading");
                        $wrapper.addClass("lsd-util-hide");
                    } else {
                        // Adjust Loading Classes
                        $button
                        .removeClass("lsd-util-hide")
                        .removeClass("lsd-load-more-loading");
                        $list_wrapper.removeClass('lsd-loading');

                        // Append Items
                        if (!append) $("#lsd_skin" + settings.id + " .lsd-listing-wrapper").html(response.html);
                        else $("#lsd_skin" + settings.id + " .lsd-listing-wrapper").append(response.html);

                        // Update Pagination
                        $("#lsd_skin" + settings.id + " .lsd-numeric-pagination-wrapper").replaceWith(response.pagination);

                        if (response.total <= next_page * settings.limit) {
                            // Adjust Loading Classes
                            $list_wrapper.removeClass('lsd-loading');
                            $button.removeClass("lsd-load-more-loading");
                            $wrapper.addClass("lsd-util-hide");
                        }

                        // Update the Next Page
                        $("#lsd_skin" + settings.id).data("next-page", response.next_page);

                        // Release Lock of Infinite Scroll
                        settings.infinite_locked = false;

                        // Trigger
                        listdom_onload();
                    }
                },
                error: function () {
                },
            });
        }

        function sort(orderby, order) {
            // Loading Style
            $wrapper.fadeTo(200, 0.7);
            lsdPushSortHistory(orderby, order, settings.id);

            $.ajax({
                url: settings.ajax_url,
                data:
                    "action=lsd_mosaic_sort&" +
                    req.get(
                        "orderby=" + orderby + "&order=" + order,
                        settings.atts
                    )+"&page=1",
                dataType: "json",
                type: "post",
                success: function (response) {
                    if (response.success === 1) {
                        // Display New Items
                        $("#lsd_skin" + settings.id + " .lsd-listing-wrapper").html(
                            response.html
                        );

                        // Update Pagination
                        $("#lsd_skin" + settings.id + " .lsd-numeric-pagination-wrapper").replaceWith(response.pagination);

                        if (parseInt(settings.load_more) && response.total > response.count) {
                            // Show Load More
                            $(
                                "#lsd_skin" + settings.id + " .lsd-load-more-wrapper"
                            ).removeClass("lsd-util-hide");
                            $("#lsd_skin" + settings.id + " .lsd-load-more").removeClass(
                                "lsd-util-hide"
                            );

                            // Update the Next Page
                            $("#lsd_skin" + settings.id).data("next-page", 2);
                        }

                        // Update Seed
                        if (typeof response.seed != "undefined" && response.seed)
                            settings.atts += "&atts[seed]=" + response.seed;

                        // Trigger
                        listdom_onload();
                    }

                    // Loading Style
                    $wrapper.fadeTo(200, 1);
                },
                error: function () {
                },
            });
        }
    };
})(jQuery);

// Listdom SIDE SKIN PLUGIN
(function ($) {
    $.fn.listdomSideSkin = function (options) {
        // Default Options
        let settings = $.extend(
            {
                // These are the defaults.
                id: 0,
                load_more: 0,
                infinite_scroll: 0,
                infinite_locked: false,
                ajax_url: "",
                single_listing_style: "",
                next_page: 2,
                atts: "",
                limit: 300,
                nonce: "",
            },
            options
        );

        // Listdom Request Plugin
        let req = new ListdomRequest(settings.id, settings);
        req.get("", settings.atts);

        // Wrapper
        const $wrapper = $("#lsd_skin" + settings.id);

        // Current Listing
        let currentListing;

        // Body
        const $body = $('body');

        // Set the listeners
        setListeners();

        function setListeners() {
            // Load More
            if (parseInt(settings.load_more)) {
                $("#lsd_skin" + settings.id + " .lsd-load-more").on(
                    "click",
                    function () {
                        loadMore();
                    }
                );
            }

            // Infinite Scroll
            if (parseInt(settings.infinite_scroll)) {
                $wrapper.find($("#lsd_skin" + settings.id + " .lsd-side-listings")).on("scroll", function () {
                    let $target = $("#lsd_skin" + settings.id + " .lsd-load-more");

                    let hT = $target.offset().top,
                        hH = $target.outerHeight(),
                        wH = $(window).height(),
                        wS = $(this).scrollTop();

                    if (wS + 100 > hT + hH - wH && !settings.infinite_locked) {
                        settings.infinite_locked = true;
                        loadMore();
                    }
                });
            }

            // Sortbar
            $("#lsd_skin" + settings.id + " .lsd-view-sortbar-wrapper li").on(
                "click",
                function () {
                    let $option = $(this);
                    let orderby = $option.data("orderby");
                    let order = $option.data("order");

                    $("#lsd_skin" + settings.id + " .lsd-view-sortbar-wrapper li").removeClass("lsd-active");
                    $("#lsd_skin" + settings.id + " .lsd-view-sortbar-wrapper li i").remove();

                    $option.addClass("lsd-active");

                    if (order === "DESC") {
                        $option.data("order", "ASC");
                        $option.append('<i class="lsd-icon fas fa-sort-amount-down" aria-hidden="true"></i>');
                    } else {
                        $option.data("order", "DESC");
                        $option.append('<i class="lsd-icon fas fa-sort-amount-up" aria-hidden="true"></i>');
                    }

                    sort(orderby, order);
                }
            );

            // Sort Dropdown
            $("#lsd_skin" + settings.id + " .lsd-sortbar-dropdown select").on(
                "change",
                function () {
                    let $select = $(this);
                    let orderby = $select.val();
                    let order = $select.find($(":selected")).data("order");

                    sort(orderby, order);
                }
            );

            // Close Icon
            $("#lsd_skin" + settings.id + " .lsd-side-details-close").off('click').on('click', function () {
                let $details = $wrapper.find(jQuery("#lsd_skin" + settings.id + " .lsd-side-details"));

                $details.removeClass('lsd-display');
                $body.removeClass('lsd-small-not-scrollable');
            });

            // Listing Pages
            singlePages();

            // After Search
            $(window).on('lsd-search-success', () => {
                currentListing = null;
                singlePages();
            });

            // Numeric Pagination Click Event
            $(document).on("click", "#lsd_skin" + settings.id + " .lsd-numeric-pagination a", function (e) {
                e.preventDefault();

                let $button = $(this);
                let page = $button.data("page");

                if (!page)
                {
                    page = $("#lsd_skin" + settings.id).data("next-page");

                    // Prev Page
                    if ($button.hasClass('prev'))
                    {
                        page = parseInt(page) - 2;
                        if (page < 1) page = 1;
                    }
                }

                // Add loading class
                $('.lsd-list-wrapper').addClass('lsd-loading');

                lsdPushPaginationHistory(page, settings.id);

                loadMore(false, parseInt(page));
            });

            // Sync
            $('body').on('lsd-sync', function (e, {id, request, clearKeys = []}) {
                if (id !== parseInt(settings.id)) return;

                req.get(request, '', clearKeys);
                $("#lsd_skin" + settings.id).data("next-page", 1);

                loadMore(false, null, lsdSearchSubmitted(request));
            });
        }

        function singlePages() {
            let $wrapper = $("#lsd_skin" + settings.id);

            // Single Listing
            $wrapper.find($(".lsd-listing"))
            .off('click')
            .on('click', function (e) {
                e.preventDefault();

                // Next Listing
                const next = jQuery(this).next();
                if (next.length) {
                    // Load Next Listing
                    loadSingle(next, true);

                    const twoNext = next.next();
                    if (twoNext.length) {
                        // Load Two Next Listing
                        loadSingle(twoNext, true);
                    }
                }

                // Load Next Listing
                loadSingle(jQuery(this), false);
            });

            // Load First Listing Automatically
            if (!currentListing && window.innerWidth > 1024) jQuery("#lsd_skin" + settings.id + " .lsd-listing:first").trigger('click');
        }

        function loadSingle(element, in_background) {
            if (typeof in_background === 'undefined') in_background = false;

            let $details = $wrapper.find(jQuery("#lsd_skin" + settings.id + " .lsd-side-details"));
            let $iframe_wrapper = $details.find(jQuery(".lsd-side-details-iframe"));

            // Listing ID
            const id = element.data('listing-id');

            // Iframe HTML ID
            const html_id = `lsd_${settings.id}_listing_raw_iframe_${id}`;

            // Listing URL
            let url = element.attr('href');
            if (!url) url = element.data('url');

            // Add Raw to the URL
            if (url.includes('?')) url += '&raw&lsd-side=1&lsd-style=' + settings.single_listing_style;
            else url += '?raw&lsd-side=1&lsd-style=' + settings.single_listing_style;

            let html_class = '';

            if (in_background) {
                let $iframe = jQuery(`#${html_id}`);
                if ($iframe.length) {
                    return;
                }

                html_class = 'lsd-util-hide';
            } else {
                // Don't load Current Listing Again
                if (id && currentListing === id && window.innerWidth > 1024) return;

                // Set Current Listing
                currentListing = id;

                // Hide all Iframes
                jQuery("#lsd_skin" + settings.id + " .lsd-listing-raw-iframe").addClass('lsd-util-hide');

                let $iframe = jQuery(`#${html_id}`);
                if ($iframe.length) {
                    $iframe.removeClass('lsd-util-hide');

                    // Show Details
                    $details.addClass('lsd-display');
                    $body.addClass('lsd-small-not-scrollable');

                    return;
                }
            }

            // New Content
            $iframe_wrapper.append(`<iframe
                class="lsd-listing-raw-iframe ${html_class}"
                id="${html_id}"
                src="${url}"
            ></iframe>`);

            // Show Details
            $details.addClass('lsd-display');
            $body.addClass('lsd-small-not-scrollable');
        }

        function loadMore(append = true, page = null, submitted = false) {
            if (typeof append === 'undefined') append = true;

            // Get button and wrapper
            let $button = $("#lsd_skin" + settings.id + " .lsd-load-more");
            let $loadMore = $("#lsd_skin" + settings.id + " .lsd-load-more-wrapper");

            // Add loading Class
            $button.addClass("lsd-load-more-loading");

            // Next Page
            let next_page = page || $("#lsd_skin" + settings.id).data("next-page");

            lsdPushPaginationHistory(next_page, settings.id);

            $.ajax({
                url: settings.ajax_url,
                data: "action=lsd_side_load_more&" + req.get("page=" + next_page + (submitted ? "&lsd_search_submit=1" : ""), settings.atts),
                dataType: "json",
                type: "post",
                success: function (response) {
                    if (response.count === 0 && append) {
                        // Adjust Button Classes
                        $button.removeClass("lsd-load-more-loading");
                        $loadMore.addClass("lsd-util-hide");
                        $('.lsd-list-wrapper').removeClass('lsd-loading');
                    } else {
                        // Adjust Button Classes
                        $button.removeClass("lsd-util-hide").removeClass("lsd-load-more-loading");
                        $('.lsd-list-wrapper').removeClass('lsd-loading');

                        // Append Items
                        if (!append) $("#lsd_skin" + settings.id + " .lsd-listing-wrapper").html(response.html);
                        else $("#lsd_skin" + settings.id + " .lsd-listing-wrapper").append(response.html);

                        // Update Pagination
                        $("#lsd_skin" + settings.id + " .lsd-numeric-pagination-wrapper").replaceWith(response.pagination);

                        if (response.total <= next_page * settings.limit) {
                            // Adjust Button Classes
                            $button.removeClass("lsd-load-more-loading");
                            $loadMore.addClass("lsd-util-hide");
                        }

                        // Update the Next Page
                        $("#lsd_skin" + settings.id).data("next-page", response.next_page);

                        // Release Lock of Infinite Scroll
                        settings.infinite_locked = false;

                        // Listing Pages
                        singlePages();

                        // Trigger
                        listdom_onload();
                    }
                },
                error: function () {
                },
            });
        }

        function sort(orderby, order) {
            // Loading Style
            $wrapper.fadeTo(200, 0.7);
            lsdPushSortHistory(orderby, order, settings.id);

            $.ajax({
                url: settings.ajax_url,
                data: "action=lsd_side_sort&" + req.get("orderby=" + orderby + "&order=" + order, settings.atts)+"&page=1",
                dataType: "json",
                type: "post",
                success: function (response) {
                    if (response.success === 1) {
                        // Display New Items
                        $("#lsd_skin" + settings.id + " .lsd-listing-wrapper").html(
                            response.html
                        );

                        // Update Pagination
                        $("#lsd_skin" + settings.id + " .lsd-numeric-pagination-wrapper").replaceWith(response.pagination);

                        if (parseInt(settings.load_more) && response.total > response.count) {
                            // Show Load More
                            $("#lsd_skin" + settings.id + " .lsd-load-more-wrapper").removeClass("lsd-util-hide");
                            $("#lsd_skin" + settings.id + " .lsd-load-more").removeClass("lsd-util-hide");

                            // Update the Next Page
                            $("#lsd_skin" + settings.id).data("next-page", 2);
                        }

                        // Update Seed
                        if (typeof response.seed != "undefined" && response.seed)
                            settings.atts += "&atts[seed]=" + response.seed;

                        // Clear Current Listing
                        currentListing = null;

                        // Listing Pages
                        singlePages();

                        // Trigger
                        listdom_onload();
                    }

                    // Loading Style
                    $wrapper.fadeTo(200, 1);
                },
                error: function () {
                },
            });
        }
    };
})(jQuery);

// Listdom LIST + GRID SKIN PLUGIN
(function ($) {
    $.fn.listdomListGridSkin = function (options) {
        // Default Options
        let settings = $.extend(
            {
                // These are the defaults.
                id: 0,
                load_more: 0,
                infinite_scroll: 0,
                infinite_locked: false,
                ajax_url: "",
                next_page: 2,
                atts: "",
                limit: 300,
                nonce: "",
                view: "grid",
                columns: 3,
            },
            options
        );

        // Wrapper
        let $wrapper = $("#lsd_skin" + settings.id);

        // Listdom Request Plugin
        let req = new ListdomRequest(settings.id, settings);
        req.get("", settings.atts);

        // Set the listeners
        setListeners();

        function setListeners() {
            // Set load more listener
            if (parseInt(settings.load_more)) {
                $("#lsd_skin" + settings.id + " .lsd-load-more").on(
                    "click",
                    function () {
                        loadMore();
                    }
                );
            }

            // Infinite Scroll
            if (parseInt(settings.infinite_scroll)) {
                $(window).on("scroll", function () {
                    let $target = $("#lsd_skin" + settings.id + " .lsd-load-more");

                    let hT = $target.offset().top,
                        hH = $target.outerHeight(),
                        wH = $(window).height(),
                        wS = $(this).scrollTop();

                    if (wS + 100 > hT + hH - wH && !settings.infinite_locked) {
                        settings.infinite_locked = true;
                        loadMore();
                    }
                });
            }

            $("#lsd_skin" + settings.id + " .lsd-view-switcher-buttons li").on(
                "click",
                function () {
                    let view = $(this).data("view");

                    $(
                        "#lsd_skin" + settings.id + " .lsd-view-switcher-buttons li"
                    ).removeClass("lsd-active lsd-color-m-txt");
                    $(this).addClass("lsd-active lsd-color-m-txt");

                    switchView(view);
                }
            );

            // Sortbar
            $("#lsd_skin" + settings.id + " .lsd-view-sortbar-wrapper li").on(
                "click",
                function () {
                    let $option = $(this);
                    let orderby = $option.data("orderby");
                    let order = $option.data("order");

                    $(
                        "#lsd_skin" + settings.id + " .lsd-view-sortbar-wrapper li"
                    ).removeClass("lsd-active");
                    $(
                        "#lsd_skin" + settings.id + " .lsd-view-sortbar-wrapper li i"
                    ).remove();

                    $option.addClass("lsd-active");

                    if (order === "DESC") {
                        $option.data("order", "ASC");
                        $option.append(
                            '<i class="lsd-icon fas fa-sort-amount-down" aria-hidden="true"></i>'
                        );
                    } else {
                        $option.data("order", "DESC");
                        $option.append(
                            '<i class="lsd-icon fas fa-sort-amount-up" aria-hidden="true"></i>'
                        );
                    }

                    sort(orderby, order);
                }
            );

            // Sort Dropdown
            $("#lsd_skin" + settings.id + " .lsd-sortbar-dropdown select").on(
                "change",
                function () {
                    let $select = $(this);
                    let orderby = $select.val();
                    let order = $select.find(":selected").data("order");

                    sort(orderby, order);
                }
            );

            // Numeric Pagination Click Event
            $(document).on("click", "#lsd_skin" + settings.id + " .lsd-numeric-pagination a", function (e) {
                e.preventDefault();

                let $button = $(this);
                let page = $button.data("page");

                if (!page)
                {
                    page = $("#lsd_skin" + settings.id).data("next-page");

                    // Prev Page
                    if ($button.hasClass('prev'))
                    {
                        page = parseInt(page) - 2;
                        if (page < 1) page = 1;
                    }
                }

                // Add loading class
                $('.lsd-list-wrapper').addClass('lsd-loading');

                lsdPushPaginationHistory(page, settings.id);

                loadMore(false, parseInt(page));
            });

            // Sync
            $('body').on('lsd-sync', function (e, {id, request, clearKeys = []}) {
                if (id !== parseInt(settings.id)) return;

                req.get(request, '', clearKeys);
                $("#lsd_skin" + settings.id).data("next-page", 1);

                loadMore(false, null, lsdSearchSubmitted(request));
            });
        }

        function loadMore(append = true, page = null, submitted = false) {
            if (typeof append === 'undefined') append = true;

            // Get button and wrapper
            let $button = $("#lsd_skin" + settings.id + " .lsd-load-more");
            let $loadMoreWrapper = $(
                "#lsd_skin" + settings.id + " .lsd-load-more-wrapper"
            );

            // Add loading Class
            $button.addClass("lsd-load-more-loading");

            // Next Page
            let next_page = page || $("#lsd_skin" + settings.id).data("next-page");

            lsdPushPaginationHistory(next_page, settings.id);

            $.ajax({
                url: settings.ajax_url,
                data:
                    "action=lsd_listgrid_load_more&" +
                    req.get(
                        "page=" + next_page + "&view=" + $wrapper.data("view") + (submitted ? "&lsd_search_submit=1" : ""),
                        settings.atts
                    ),
                dataType: "json",
                type: "post",
                success: function (response) {
                    if (response.count === 0 && append) {
                        // Adjust Button Classes
                        $button.removeClass("lsd-load-more-loading");
                        $loadMoreWrapper.addClass("lsd-util-hide");
                        $('.lsd-list-wrapper').removeClass('lsd-loading');
                    } else {
                        // Adjust Button Classes
                        $button
                        .removeClass("lsd-util-hide")
                        .removeClass("lsd-load-more-loading");
                        $('.lsd-list-wrapper').removeClass('lsd-loading');

                        // Append Items
                        if (!append) $("#lsd_skin" + settings.id + " .lsd-listing-wrapper").html(response.html);
                        else $("#lsd_skin" + settings.id + " .lsd-listing-wrapper").append(response.html);

                        // Update Pagination
                        $("#lsd_skin" + settings.id + " .lsd-numeric-pagination-wrapper").replaceWith(response.pagination);

                        if (response.total <= next_page * settings.limit) {
                            // Adjust Button Classes
                            $button.removeClass("lsd-load-more-loading");
                            $loadMoreWrapper.addClass("lsd-util-hide");
                        }

                        // Update the Next Page
                        $("#lsd_skin" + settings.id).data("next-page", response.next_page);

                        // Release Lock of Infinite Scroll
                        settings.infinite_locked = false;

                        // Trigger
                        listdom_onload();
                    }
                },
                error: function () {
                    $('.lsd-list-wrapper').removeClass('lsd-loading');
                },
            });
        }

        function switchView(view) {
            // Do nothing if the view is currently active
            if ($wrapper.data("view") === view) return;

            if (view === "grid") {
                $("#lsd_skin" + settings.id + " .lsd-listgrid-view-listings-wrapper")
                .removeClass("lsd-viewstyle-list")
                .addClass("lsd-viewstyle-grid");
                $("#lsd_skin" + settings.id + " .lsd-listing-wrapper > .lsd-row > div")
                .removeClass("lsd-col-12")
                .addClass("lsd-col-" + 12 / settings.columns);
            } else {
                $("#lsd_skin" + settings.id + " .lsd-listgrid-view-listings-wrapper")
                .removeClass("lsd-viewstyle-grid")
                .addClass("lsd-viewstyle-list");
                $("#lsd_skin" + settings.id + " .lsd-listing-wrapper > .lsd-row > div")
                .removeClass("lsd-col-" + 12 / settings.columns)
                .addClass("lsd-col-12");
            }

            // Update the view
            $wrapper.data("view", view);

            // Slider
            listdom_image_slider();
        }

        function sort(orderby, order) {
            // Loading Style
            $wrapper.fadeTo(200, 0.7);
            lsdPushSortHistory(orderby, order, settings.id);
            let view = $wrapper.data("view");

            $.ajax({
                url: settings.ajax_url,
                data:
                    "action=lsd_listgrid_sort&" +
                    req.get(
                        "orderby=" + orderby + "&order=" + order + "&view=" + view,
                        settings.atts
                    )+"&page=1",
                dataType: "json",
                type: "post",
                success: function (response) {
                    if (response.success === 1) {
                        // Display New Items
                        $("#lsd_skin" + settings.id + " .lsd-listing-wrapper").html(
                            response.html
                        );

                        // Update Pagination
                        $("#lsd_skin" + settings.id + " .lsd-numeric-pagination-wrapper").replaceWith(response.pagination);

                        if (parseInt(settings.load_more) && response.total > response.count) {
                            // Show Load More
                            $(
                                "#lsd_skin" + settings.id + " .lsd-load-more-wrapper"
                            ).removeClass("lsd-util-hide");
                            $("#lsd_skin" + settings.id + " .lsd-load-more").removeClass(
                                "lsd-util-hide"
                            );

                            // Update the Next Page
                            $("#lsd_skin" + settings.id).data("next-page", 2);
                        }

                        // Update Seed
                        if (typeof response.seed != "undefined" && response.seed)
                            settings.atts += "&atts[seed]=" + response.seed;

                        // Trigger
                        listdom_onload();
                    }

                    // Loading Style
                    $wrapper.fadeTo(200, 1);
                },
                error: function () {
                },
            });
        }
    };
})(jQuery);

// Listdom HALF MAP SKIN PLUGIN
(function ($) {
    $.fn.listdomHalfMapSkin = function (options) {
        // Default Options
        let settings = $.extend(
            {
                // These are the defaults.
                id: 0,
                load_more: 0,
                infinite_scroll: 0,
                infinite_locked: false,
                ajax_url: "",
                next_page: 2,
                atts: "",
                limit: 300,
                nonce: "",
                view: "grid",
                columns: 3,
            },
            options
        );

        // Wrapper
        let $wrapper = $("#lsd_skin" + settings.id);

        // Listdom Request Plugin
        let req = new ListdomRequest(settings.id, settings);
        req.get("", settings.atts);

        // Set the listeners
        setListeners();

        function setMapTop() {
            let top = 0;

            $("#wpadminbar, .site-header").filter(":visible").each(function () {
                const $header = $(this);
                const position = $header.css("position");
                if (position !== "fixed" && position !== "sticky") return;

                top = Math.max(top, $header.outerHeight() + (parseFloat($header.css("top")) || 0));
            });

            $wrapper.css("--lsd-halfmap-sticky-top", top + "px");
        }

        function setListeners() {
            // Keep the map controls below sticky theme headers and the admin bar.
            setMapTop();
            $(window).on("resize", setMapTop);

            // Set load more listener
            if (parseInt(settings.load_more)) {
                $("#lsd_skin" + settings.id + " .lsd-load-more").on(
                    "click",
                    function () {
                        loadMore();
                    }
                );
            }

            // Infinite Scroll
            if (parseInt(settings.infinite_scroll)) {
                $(window).on("scroll", function () {
                    let $target = $("#lsd_skin" + settings.id + " .lsd-load-more");

                    let hT = $target.offset().top,
                        hH = $target.outerHeight(),
                        wH = $(window).height(),
                        wS = $(this).scrollTop();

                    if (wS + 100 > hT + hH - wH && !settings.infinite_locked) {
                        settings.infinite_locked = true;
                        loadMore();
                    }
                });
            }

            $("#lsd_skin" + settings.id + " .lsd-view-switcher-buttons li").on(
                "click",
                function () {
                    let view = $(this).data("view");

                    $(
                        "#lsd_skin" + settings.id + " .lsd-view-switcher-buttons li"
                    ).removeClass("lsd-active lsd-color-m-txt");
                    $(this).addClass("lsd-active lsd-color-m-txt");

                    switchView(view);
                }
            );

            // Numeric Pagination Click Event
            $(document).on("click", "#lsd_skin" + settings.id + " .lsd-numeric-pagination a", function (e) {
                e.preventDefault();

                let $button = $(this);
                let page = $button.data("page");

                if (!page)
                {
                    page = $("#lsd_skin" + settings.id).data("next-page");

                    // Prev Page
                    if ($button.hasClass('prev'))
                    {
                        page = parseInt(page) - 2;
                        if (page < 1) page = 1;
                    }
                }

                // Add loading class
                $('.lsd-list-wrapper').addClass('lsd-loading');

                lsdPushPaginationHistory(page, settings.id);

                loadMore(false, parseInt(page));
            });

            // Sortbar
            $("#lsd_skin" + settings.id + " .lsd-view-sortbar-wrapper li").on(
                "click",
                function () {
                    let $option = $(this);
                    let orderby = $option.data("orderby");
                    let order = $option.data("order");

                    $(
                        "#lsd_skin" + settings.id + " .lsd-view-sortbar-wrapper li"
                    ).removeClass("lsd-active");
                    $(
                        "#lsd_skin" + settings.id + " .lsd-view-sortbar-wrapper li i"
                    ).remove();

                    $option.addClass("lsd-active");

                    if (order === "DESC") {
                        $option.data("order", "ASC");
                        $option.append(
                            '<i class="lsd-icon fas fa-sort-amount-down" aria-hidden="true"></i>'
                        );
                    } else {
                        $option.data("order", "DESC");
                        $option.append(
                            '<i class="lsd-icon fas fa-sort-amount-up" aria-hidden="true"></i>'
                        );
                    }

                    sort(orderby, order);
                }
            );

            // Sort Dropdown
            $("#lsd_skin" + settings.id + " .lsd-sortbar-dropdown select").on(
                "change",
                function () {
                    let $select = $(this);
                    let orderby = $select.val();
                    let order = $select.find(":selected").data("order");

                    sort(orderby, order);
                }
            );
        }

        function loadMore(append = true, page = null) {
            if (typeof append === 'undefined') append = true;

            // Get button and wrapper
            let $button = $("#lsd_skin" + settings.id + " .lsd-load-more");
            let $loadMoreWrapper = $(
                "#lsd_skin" + settings.id + " .lsd-load-more-wrapper"
            );

            // Add loading Class
            $button.addClass("lsd-load-more-loading");

            // Next Page
            let next_page = page || $("#lsd_skin" + settings.id).data("next-page");

            lsdPushPaginationHistory(next_page, settings.id);

            $.ajax({
                url: settings.ajax_url,
                data:
                    "action=lsd_halfmap_load_more&" +
                    req.get(
                        "page=" + next_page + "&view=" + $wrapper.data("view"),
                        settings.atts
                    ),
                dataType: "json",
                type: "post",
                success: function (response) {
                    if (response.count === 0 && append) {
                        // Adjust Button Classes
                        $button.removeClass("lsd-load-more-loading");
                        $loadMoreWrapper.addClass("lsd-util-hide");
                        $('.lsd-list-wrapper').removeClass('lsd-loading');
                    } else {
                        // Adjust Button Classes
                        $button
                        .removeClass("lsd-util-hide")
                        .removeClass("lsd-load-more-loading");
                        $('.lsd-list-wrapper').removeClass('lsd-loading');

                        // Append Items
                        if (!append) $("#lsd_skin" + settings.id + " .lsd-listing-wrapper").html(response.html);
                        else $("#lsd_skin" + settings.id + " .lsd-listing-wrapper").append(response.html);

                        // Update Pagination
                        $("#lsd_skin" + settings.id + " .lsd-numeric-pagination-wrapper").replaceWith(response.pagination);

                        if (response.total <= next_page * settings.limit) {
                            // Adjust Button Classes
                            $button.removeClass("lsd-load-more-loading");
                            $loadMoreWrapper.addClass("lsd-util-hide");
                        }

                        // Update the Next Page
                        $("#lsd_skin" + settings.id).data("next-page", response.next_page);

                        // Release Lock of Infinite Scroll
                        settings.infinite_locked = false;

                        // Trigger
                        listdom_onload();
                    }
                },
                error: function () {
                    $('.lsd-list-wrapper').removeClass('lsd-loading');
                },
            });
        }

        function switchView(view) {
            // Do nothing if the view is currently active
            if ($wrapper.data("view") === view) return;

            if (view === "grid") {
                $("#lsd_skin" + settings.id + " .lsd-halfmap-view-listings-wrapper")
                .removeClass("lsd-viewstyle-list")
                .addClass("lsd-viewstyle-grid");
                $("#lsd_skin" + settings.id + " .lsd-listing-wrapper > .lsd-row > div")
                .removeClass("lsd-col-12")
                .addClass("lsd-col-" + 12 / settings.columns);
            } else {
                $("#lsd_skin" + settings.id + " .lsd-halfmap-view-listings-wrapper")
                .removeClass("lsd-viewstyle-grid")
                .addClass("lsd-viewstyle-list");
                $("#lsd_skin" + settings.id + " .lsd-listing-wrapper > .lsd-row > div")
                .removeClass("lsd-col-" + 12 / settings.columns)
                .addClass("lsd-col-12");
            }

            // Update the view
            $wrapper.data("view", view);

            if (typeof listdom_image_slider === "function") {
                listdom_image_slider();
            }
        }

        function sort(orderby, order) {
            // Loading Style
            $wrapper.fadeTo(200, 0.7);
            lsdPushSortHistory(orderby, order, settings.id);

            $.ajax({
                url: settings.ajax_url,
                data:
                    "action=lsd_halfmap_sort&" +
                    req.get(
                        "&orderby=" + orderby + "&order=" + order,
                        settings.atts
                    )+"&page=1",
                dataType: "json",
                type: "post",
                success: function (response) {
                    if (response.success === 1) {
                        // Display New Items
                        $("#lsd_skin" + settings.id + " .lsd-listing-wrapper").html(
                            response.html
                        );

                        // Update Pagination
                        $("#lsd_skin" + settings.id + " .lsd-numeric-pagination-wrapper").replaceWith(response.pagination);

                        if (parseInt(settings.load_more) && response.total > response.count) {
                            // Show Load More
                            $(
                                "#lsd_skin" + settings.id + " .lsd-load-more-wrapper"
                            ).removeClass("lsd-util-hide");
                            $("#lsd_skin" + settings.id + " .lsd-load-more").removeClass(
                                "lsd-util-hide"
                            );

                            // Update the Next Page
                            $("#lsd_skin" + settings.id).data("next-page", 2);
                        }

                        // Update Seed
                        if (typeof response.seed != "undefined" && response.seed)
                            settings.atts += "&atts[seed]=" + response.seed;

                        // Trigger
                        listdom_onload();
                    }

                    // Loading Style
                    $wrapper.fadeTo(200, 1);
                },
                error: function () {
                },
            });
        }
    };
})(jQuery);

// Listdom CAROUSEL SKIN PLUGIN
(function ($) {
    $.fn.listdomCarouselSkin = function (options) {
        // Default Options
        let settings = $.extend(
            {
                // These are the defaults.
                id: 0,
                ajax_url: "",
                atts: "",
                nonce: "",
                loop: true,
                autoplay: true,
                autoplayHoverPause: true,
                dots: true,
                nav: true,
                navText: [
                    '<i class="lsd-icon fa fa-chevron-right" aria-hidden="true"></i>',
                    '<i class="lsd-icon fa fa-chevron-left" aria-hidden="true"></i>',
                ],
                responsiveClass: false,
                responsive: {},
            },
            options
        );

        // Set the listeners
        setListeners();

        function setListeners() {
            const $carousel = $(".lsd-skin-" + settings.id + "-carousel");

            $carousel.on(
                "initialized.owl.carousel changed.owl.carousel",
                function () {
                    if (typeof listdom_image_slider === "function") listdom_image_slider();
                    if (typeof listdom_trigger_compare_modal === "function") listdom_trigger_compare_modal();
                    if (typeof listdom_trigger_compare === "function") listdom_trigger_compare();
                }
            );

            $carousel.owlCarousel({
                items: settings.items,
                loop: parseInt(settings.loop) === 1,
                autoplay: settings.autoplay,
                autoplayHoverPause: settings.autoplayHoverPause,
                dots: settings.dots,
                nav: settings.nav,
                navText: settings.navText,
                responsiveClass: settings.responsiveClass,
                responsive: settings.responsive,
            });
        }
    };
})(jQuery);

// Listdom SLIDER SKIN PLUGIN
(function ($) {
    $.fn.listdomGallerySlider = function (options) {
        // Default Options
        let settings = $.extend(
            {
                ajax_url: "",
                atts: "",
                nonce: "",
                loop: false,
                autoplay: true,
                autoplayHoverPause: true,
                dots: true,
                nav: false,
                items: 1,
                autoHeight: true
            },
            options
        );

        // Set the listeners
        setListeners();

        function setListeners() {
            // Initialize the main slider
            let mainSlider = $(".lsd-gallery-slider").owlCarousel({
                items: settings.items,
                loop: settings.loop,
                autoplay: settings.autoplay,
                autoplayHoverPause: settings.autoplayHoverPause,
                dots: settings.dots,
                nav: settings.nav,
                autoHeight: settings.autoHeight,
            });

            // Synchronization Callback
            mainSlider.on("changed.owl.carousel", function (event) {
                syncThumbnails(event.item.index);
            });

            // Sync Thumbnails
            function syncThumbnails(index) {
                $(".lsd-gallery-slider-thumbs").trigger('to.owl.carousel', [index, 300, true]);
            }
        }
    };

    $.fn.listdomGallerySliderThumbnail = function (options) {
        // Default Options
        let settings = $.extend(
            {
                loop: false,
                autoplay: false,
                autoplayHoverPause: false,
                dots: false,
                nav: true,
                mouseDrag: true,
                touchDrag: true,
                items: 4,
            },
            options
        );

        // Set the listeners
        setListeners();

        function setListeners() {
            // Initialize the thumbnail slider
            let thumbSlider = $(".lsd-gallery-slider-thumbs").owlCarousel({
                items: settings.items,
                loop: parseInt(settings.loop) === 1,
                autoplay: settings.autoplay,
                autoplayHoverPause: settings.autoplayHoverPause,
                dots: settings.dots,
                nav: settings.nav,
                stagePadding: settings.stagePadding,
                mouseDrag: settings.mouseDrag,
                touchDrag: settings.touchDrag,
            });

            // Add click event listener for thumbnails
            thumbSlider.on("click", ".owl-item", function () {
                const index = $(this).index();
                $(".lsd-gallery-slider").trigger('to.owl.carousel', [index, 300, true]);
            });

            // Add synchronization callback
            thumbSlider.on("changed.owl.carousel", function (event) {
                $(".lsd-gallery-slider").trigger('to.owl.carousel', [event.item.index, 300, true]);
            });
        }
    };
})(jQuery);

// Listdom SLIDER SKIN PLUGIN
(function ($) {
    $.fn.listdomSliderSkin = function (options) {
        // Default Options
        let settings = $.extend(
            {
                // These are the defaults.
                id: 0,
                ajax_url: "",
                atts: "",
                nonce: "",
                loop: true,
                autoplay: true,
                autoplayHoverPause: true,
                dots: false,
                nav: true,
            },
            options
        );

        // Set the listeners
        setListeners();

        function setListeners() {
            $(".lsd-skin-" + settings.id + "-slider").owlCarousel({
                items: settings.items,
                loop: parseInt(settings.loop) === 1,
                autoplay: settings.autoplay,
                autoplayHoverPause: settings.autoplayHoverPause,
                dots: settings.dots,
                nav: settings.nav,
                navText: [
                    '<i class="lsd-icon fa fa-chevron-left" aria-hidden="true"></i>',
                    '<i class="lsd-icon fa fa-chevron-right" aria-hidden="true"></i>',
                ],
                autoHeight: true,
            });
        }
    };
})(jQuery);

// Listdom MASONRY SKIN PLUGIN
(function ($) {
    $.fn.listdomMasonrySkin = function (options) {
        // Default Options
        let settings = $.extend(
            {
                // These are the defaults.
                id: 0,
                ajax_url: "",
                atts: "",
                duration: 400,
                load_more: 0,
                infinite_scroll: 0,
                next_page: 2,
                limit: 300,
                nonce: "",
            },
            options
        );

        // Listdom Request Plugin
        let req = new ListdomRequest(settings.id, settings);
        req.get("", settings.atts);

        // Masonry Wrapper
        let masonry = $("#lsd_skin" + settings.id + " .lsd-listing-wrapper");

        // List Wrapper
        const $list_wrapper = $('.lsd-list-wrapper');

        // Set the listeners
        setListeners();

        function bindFilterClicks() {
            $("#lsd_skin" + settings.id)
            .off("click", ".lsd-masonry-filters a")
            .on("click", ".lsd-masonry-filters a", function () {
                let e = $(this);
                let f = e.attr("data-filter");

                masonry.isotope({
                    filter: f,
                });

                if (e.hasClass("lsd-selected")) return false;

                e.closest(".lsd-masonry-filters")
                .find(".lsd-selected")
                .removeClass("lsd-selected");
                e.addClass("lsd-selected");

                return false;
            });
        }

        function setListeners() {
            const observeWidth = typeof ResizeObserver !== "undefined";
            masonry.isotope({
                filter: "*",
                transitionDuration: settings.duration,
                originLeft: !settings.rtl,
                resize: !observeWidth,
            });

            // Update the columns when the wrapper changes width, including in a background tab.
            if (observeWidth) {
                masonry.each(function () {
                    const wrapper = this;
                    const $wrapper = $(wrapper);
                    if ($wrapper.data("lsd-masonry-resize-observer")) return;

                    let width = wrapper.clientWidth;
                    const observer = new ResizeObserver(function () {
                        if (!wrapper.isConnected) {
                            observer.disconnect();
                            $wrapper.removeData("lsd-masonry-resize-observer");
                            return;
                        }

                        const currentWidth = wrapper.clientWidth;
                        if (currentWidth === width) return;

                        width = currentWidth;
                        if (width) $wrapper.isotope("layout");
                    });

                    $wrapper.data("lsd-masonry-resize-observer", observer);
                    observer.observe(wrapper);
                });
            }

            // Set load more listener
            if (parseInt(settings.load_more)) {
                $("#lsd_skin" + settings.id + " .lsd-load-more").on(
                    "click",
                    function () {
                        loadMore();
                    }
                );
            }

            // Infinite Scroll
            if (parseInt(settings.infinite_scroll)) {
                $(window).on("scroll", function () {
                    let $target = $("#lsd_skin" + settings.id + " .lsd-load-more");

                    let hT = $target.offset().top,
                        hH = $target.outerHeight(),
                        wH = $(window).height(),
                        wS = $(this).scrollTop();

                    if (wS + 100 > hT + hH - wH && !settings.infinite_locked) {
                        settings.infinite_locked = true;
                        loadMore();
                    }
                });
            }

            // Numeric Pagination Click Event
            $(document).on("click", "#lsd_skin" + settings.id + " .lsd-numeric-pagination a", function (e) {
                e.preventDefault();

                let $button = $(this);
                let page = $button.data("page");

                if (!page)
                {
                    page = $("#lsd_skin" + settings.id).data("next-page");

                    // Prev Page
                    if ($button.hasClass('prev'))
                    {
                        page = parseInt(page) - 2;
                        if (page < 1) page = 1;
                    }
                }

                // Add loading class
                $list_wrapper.addClass('lsd-loading');

                lsdPushPaginationHistory(page, settings.id);

                loadMore(false, parseInt(page));
            });

            bindFilterClicks();

            // After Search
            $(window).on('lsd-search-success', (event) => {
                const detail = event.originalEvent ? event.originalEvent.detail : event.detail;
                if (!detail || parseInt(detail.shortcode) !== parseInt(settings.id)) return;

                masonry.isotope('reloadItems').isotope();
            });

            $('body').on('lsd-sync', function (e, data = {}) {
                const {id, request, clearKeys = []} = data;
                if (parseInt(id) !== parseInt(settings.id)) return;

                const requestString = typeof request === "string" ? request : "";
                const attsString = typeof settings.atts === "string" ? settings.atts : "";

                req.get(requestString, attsString, clearKeys);
                $("#lsd_skin" + settings.id).data("next-page", 1);
                $list_wrapper.addClass('lsd-loading');

                loadMore(false, null, lsdSearchSubmitted(requestString));
            });
        }

        function loadMore(append, page = null, submitted = false) {
            if (typeof append === 'undefined') append = true;

            // Get button and wrapper
            let $skin = $("#lsd_skin" + settings.id);
            let $button = $("#lsd_skin" + settings.id + " .lsd-load-more");
            let $wrapper = $("#lsd_skin" + settings.id + " .lsd-load-more-wrapper");

            // Add loading Class
            $button.addClass("lsd-load-more-loading");

            // Next Page
            let next_page = page || $skin.data("next-page");

            lsdPushPaginationHistory(next_page, settings.id);

            $.ajax({
                url: settings.ajax_url,
                data:
                    "action=lsd_masonry_load_more&" +
                    req.get("page=" + next_page + (submitted ? "&lsd_search_submit=1" : ""), settings.atts),
                dataType: "json",
                type: "post",
                success: function (response) {
                    if (response.count === 0 && append) {
                        // Adjust Button Classes
                        $button.removeClass("lsd-load-more-loading");
                        $wrapper.addClass("lsd-util-hide");
                        $list_wrapper.removeClass('lsd-loading');
                    } else {
                        // Adjust Button Classes
                        $button
                            .removeClass("lsd-util-hide")
                            .removeClass("lsd-load-more-loading");
                        $list_wrapper.removeClass('lsd-loading');

                        // Append Items
                        if (!append) {
                            // Replace listings and filters (initial load)
                            $skin.find(".lsd-listing-wrapper").html(response.html);
                            $skin.find(".lsd-masonry-filters").replaceWith(response.filters);

                            bindFilterClicks();
                        } else {
                            // Append listings
                            $skin.find(".lsd-listing-wrapper").append(response.html);

                            // Append new filters, avoiding duplicates
                            let $existingFilters = $skin.find(".lsd-masonry-filters");
                            let $newFilters = $(response.filters).find("a[data-filter]");

                            $newFilters.each(function () {
                                let filter = $(this);
                                let filterValue = filter.attr("data-filter");
                                // Only append if this filter doesn't already exist
                                if ($existingFilters.find('a[data-filter="' + filterValue + '"]').length === 0) {
                                    $existingFilters.append(filter);
                                }
                            });
                        }

                        // Update Pagination
                        $("#lsd_skin" + settings.id + " .lsd-numeric-pagination-wrapper").replaceWith(response.pagination);

                        if (response.total <= next_page * settings.limit) {
                            // Adjust Button Classes
                            $button.removeClass("lsd-load-more-loading");
                            $wrapper.addClass("lsd-util-hide");
                            $list_wrapper.removeClass('lsd-loading');
                        }

                        // Update the Next Page
                        $("#lsd_skin" + settings.id).data("next-page", response.next_page);

                        // Release Lock of Infinite Scroll
                        settings.infinite_locked = false;

                        // Trigger
                        listdom_onload();

                        masonry.isotope('reloadItems').isotope();
                    }
                },
                error: function () {
                },
            });
        }
    };
})(jQuery);

// Listdom SINGLEMAP SKIN PLUGIN
(function ($) {
    $.fn.listdomSinglemapSkin = function (options) {
        // Default Options
        let settings = $.extend(
            {
                // These are the defaults.
                id: 0,
                sidebar: 0,
                ajax_url: "",
                atts: "",
                nonce: "",
            },
            options
        );

        // Listdom Request Plugin
        let req = new ListdomRequest(settings.id, settings);
        req.get("", settings.atts);

        // Single Map Wrapper
        const $wrapper = $("#lsd_skin" + settings.id);

        // Sidebar Wrapper
        const $sidebar = $wrapper.find($('.lsd-map-sidebar-wrapper'));

        // Set the listeners
        setListeners();

        function setListeners() {
            $wrapper.find($('.lsd-map-sidebar-toggle')).on('click', function () {
                $sidebar.toggleClass('lsd-map-sidebar-open');
            });
        }
    };
})(jQuery);

// Listdom Leaflet PLUGIN
(function ($) {
    $.fn.listdomLeaflet = function (options) {
        // Default Options
        let settings = $.extend(
            {
                // These are the defaults.
                latitude: 0,
                longitude: 0,
                zoom: 14,
                icon: "../img/m-01.png",
                clustering: false,
                clustering_images: "",
                clustering_color: "#3f51b5",
                richmarker: "",
                objects: {},
                styles: "",
                mapcontrols: {},
                fill_color: "#1e90ff",
                fill_opacity: 0.3,
                stroke_color: "#1e74c7",
                stroke_opacity: 0.6,
                stroke_weight: 1,
                mapsearch: false,
                autoGPS: false,
                display_infowindow: true,
                infowindow_trigger: "click",
                geo_request: false,
                mousewheel_zoom: false,
                gps_zoom: {
                    zl: 13,
                    current: 7,
                },
                gps: false,
                access_token: "",
                connected_shortcodes: [],
                layers: [],
            },
            options
        );

        // Listdom Request Plugin
        let req = new ListdomRequest(settings.id, settings);
        req.get("", settings.args + (settings.args && settings.atts ? "&" : "") + settings.atts);
        const distanceReferenceScopes = lsdResolveDistanceReferenceScopes(settings.id, settings.connected_shortcodes);

        // Load More Wrapper
        let $loadMoreWrapper = $("#lsd_skin" + settings.id + " .lsd-load-more-wrapper");

        // Wrapper
        let $wrapper = $("#lsd_skin" + settings.id);

        let mapsearchFreez = false;
        let autoGpsMovePending = false;

        // Disable clustering if undefined
        if (settings.clustering && typeof L.markerClusterGroup === "undefined")
        {
            settings.clustering = false;
        }

        let canvas = this;
        let DOM = canvas[0];
        let updateBounds = true;

        // Map Options
        let mapOptions = {
            scrollWheelZoom: settings.mousewheel_zoom,
            dragging: !L.Browser.mobile,
        };

        // Restrict Bounds
        if (settings.max_bounds && settings.max_bounds.ne && settings.max_bounds.sw)
        {
            if (
                settings.max_bounds.ne.lat !== "" &&
                settings.max_bounds.ne.lng !== "" &&
                settings.max_bounds.sw.lat !== "" &&
                settings.max_bounds.sw.lng !== "" &&
                settings.max_bounds.ne.lat != null &&
                settings.max_bounds.ne.lng != null &&
                settings.max_bounds.sw.lat != null &&
                settings.max_bounds.sw.lng != null
            ) {
                mapOptions.maxBounds = L.latLngBounds(
                    L.latLng(settings.max_bounds.sw.lat, settings.max_bounds.sw.lng),
                    L.latLng(settings.max_bounds.ne.lat, settings.max_bounds.ne.lng)
                );

                mapOptions.minZoom = 3;
                mapOptions.maxZoom = 18;
            }
        }

        // Init map
        let map = L.map(DOM, mapOptions).setView(
            [settings.latitude, settings.longitude],
            settings.zoom
        );

        // Refresh tiles when a hidden tab reveals the map.
        if (typeof ResizeObserver !== "undefined") {
            let observedWidth = DOM.clientWidth;
            let observedHeight = DOM.clientHeight;
            const mapResizeObserver = new ResizeObserver(function () {
                const width = DOM.clientWidth;
                const height = DOM.clientHeight;
                if (!width || !height || (width === observedWidth && height === observedHeight)) return;

                observedWidth = width;
                observedHeight = height;
                map.invalidateSize({animate: false, pan: false});
            });

            mapResizeObserver.observe(DOM);
            map.on("unload", function () {
                mapResizeObserver.disconnect();
            });
        }

        let clustering;

        // Load Clustering
        if (settings.clustering) {
            const clusterColor = lsdGetClusterColor(settings.clustering_images, settings.clustering_color);
            const clusterTextColor = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(settings.clustering_text_color || "") ? settings.clustering_text_color : "";
            clustering = L.markerClusterGroup({
                chunkedLoading: true,
                spiderfyOnMaxZoom: true,
                iconCreateFunction: clusterColor ? function (cluster) {
                    const count = cluster.getChildCount();
                    const clusterSizes = [53, 56, 66, 78, 90];
                    const clusterSize = clusterSizes[Math.min(String(count).length, clusterSizes.length) - 1];
                    const clusterInnerSize = Math.round(clusterSize * 0.65);
                    const textColor = clusterTextColor || lsdGetClusterTextColor(clusterColor);

                    return new L.DivIcon({
                        html: '<div class="lsd-cluster-color-ring" style="--lsd-fe-cluster-size:' + clusterSize + 'px;--lsd-fe-cluster-inner-size:' + clusterInnerSize + 'px;border-color:' + clusterColor + ';background-color:' + clusterColor + '38;"><div style="background-color:' + clusterColor + ';color:' + textColor + ';">' + count + '</div></div>',
                        className: "marker-cluster lsd-marker-cluster-color",
                        iconSize: new L.Point(clusterSize, clusterSize),
                    });
                } : null,
            });
            if (!clusterColor && clusterTextColor) {
                const createIcon = clustering.options.iconCreateFunction;
                clustering.options.iconCreateFunction = function (cluster) {
                    const icon = createIcon.call(this, cluster);
                    icon.options.html = icon.options.html.replace('<span>', '<span style="color:' + clusterTextColor + ';">');
                    return icon;
                };
            }
        }

        // Tile Server
        if (typeof settings.tileserver === "function") {
            settings.tileserver(map);
        }
        // Mapbox Tile Server
        else if (settings.access_token) {
            L.tileLayer(
                "https://api.mapbox.com/styles/v1/{id}/tiles/512/{z}/{x}/{y}?access_token={accessToken}",
                {
                    attribution:
                        'Map data &copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a> contributors, <a href="https://creativecommons.org/licenses/by-sa/2.0/">CC-BY-SA</a>, Imagery © <a href="https://www.mapbox.com/">Mapbox</a>',
                    maxZoom: 18,
                    id: "mapbox/streets-v12",
                    tileSize: 512,
                    zoomOffset: -1,
                    accessToken: settings.access_token,
                }
            ).addTo(map);
        }
        // OSM (OpenStreetMaps)
        else {
            L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
                attribution:
                    'Map data © <a href="https://openstreetmap.org">OpenStreetMap</a> contributors',
                maxZoom: 18,
            }).addTo(map);
        }

        // Popup Options
        let popupOptions = {
            minWidth: 300,
            maxWidth: 600,
            className: "listdom-leaflet-popup",
        };

        const infowindowTrigger = settings.infowindow_trigger === "hover" ? "hover" : "click";

        // Extend Shapes
        extend();

        // Loaded Objects
        let loadedObjects = [];
        let loadedObjectsById = {};
        let openListingTimer = null;

        // Bounds
        let bounds = L.latLngBounds();

        // Load Layers
        loadLayers(settings.layers);

        // Load Objects
        loadObjects(settings.objects);

        // Init Map Search
        if (settings.mapsearch) mapsearch();

        // Init Auto GPS
        if (settings.autoGPS && !settings.geo_request) autoGPS();

        // Sync
        $('body').on('lsd-sync', function (e, { id, request, clearKeys = [] }) {
            if (id !== parseInt(settings.id)) return;

            // The listing request records this submission when the skin also has a map.
            if (lsdHasListingSync(settings.id)) request = request.replace(/(^|&)lsd_search_submit=1(?=&|$)/, "");
            mapsearch_request(request, clearKeys);
        });

        function loadObjects(objects) {
            let f = 0;
            let dataObject;

            const $sidebar = $('#lsd_skin' + settings.id + ' .lsd-map-sidebar-listings');
            if ($sidebar.length) $sidebar.html('');

            // If clustering enabled, clear previous cluster layers (safety)
            if (settings.clustering && clustering) clustering.clearLayers();

            for (let i in objects) {
                f++;
                dataObject = objects[i];

                if (dataObject.type === "marker") loadMarker(dataObject);
                else if (dataObject.type === "circle") loadCircle(dataObject);
                else if (dataObject.type === "polygon") loadPolygon(dataObject);
                else if (dataObject.type === "polyline") loadPolyline(dataObject);
                else if (dataObject.type === "rectangle") loadRectangle(dataObject);

                if (dataObject.card && $sidebar.length) {
                    $sidebar.append(dataObject.card);
                }
            }

            // Fit the map to the boundaries
            if (updateBounds && (f > 1 || (f === 1 && dataObject.type !== "marker")))
            {
                map.fitBounds(bounds);
            } else if (updateBounds && f === 1 && dataObject.type === "marker") {
                map.setView([dataObject.latitude, dataObject.longitude], settings.zoom);
            }

            // Apply Clustering
            if (settings.clustering && clustering && !map.hasLayer(clustering)) map.addLayer(clustering);

            // Mobile Sidebar
            if ($sidebar.length && !$sidebar.is(':empty') && $(window).width() <= 1024) {
                // Load More Button
                const $loadmore = $('.lsd-map-sidebar-loadmore .lsd-loadmore-button');

                // Display First Cards
                displayCards();

                // Load More
                $loadmore
                .off('click')
                .on('click', displayCards);

                function displayCards() {
                    const limit = $sidebar.data('limit');
                    const selector = '.lsd-map-card-wrapper:hidden';

                    const $all = $sidebar.find($(selector));
                    $all.slice(0, limit).removeClass('lsd-tablet-hidden');

                    const remaining = $sidebar.find($(selector)).length;

                    if (remaining === 0) $loadmore.parent().addClass('lsd-util-hide');
                    else if (remaining > 0) $loadmore.parent().removeClass('lsd-util-hide');
                }
            }
        }

        function loadMarker(markerData) {
            // HTML Marker
            let icon = L.divIcon({
                className: "lsd-marker",
                html: markerData.marker,
                iconSize: [40, 40],
                iconAnchor: [20, 40],
            });

            let marker = L.marker([markerData.latitude, markerData.longitude], {
                icon: icon,
            });

            marker.listing_id = markerData.id;
            marker.is_marker = true;
            marker.lsd_infowindow = markerData.infowindow;
            marker.on("click", function () {
                listdom_stats_map_event("map_marker_click", markerData.id);
            });

            if (settings.display_infowindow) {
                // InfoWindow
                if (markerData.onclick === "infowindow") {
                    marker.bindPopup(markerData.infowindow, popupOptions);
                    marker.on("popupopen", listdom_bricks_infowindow_onload);

                    if (infowindowTrigger === "hover") {
                        marker.on("mouseover", function () {
                            marker.openPopup();
                        });

                        marker.on("mouseout", function (event) {
                            const icon = marker.getElement();
                            if (icon && event && event.originalEvent) {
                                const relatedTarget = event.originalEvent.relatedTarget;
                                if (relatedTarget && icon.contains(relatedTarget)) return;
                            }

                            const popup = marker.getPopup();
                            if (popup && popup.getElement() && event && event.originalEvent) {
                                const relatedTarget = event.originalEvent.relatedTarget;
                                if (relatedTarget && popup.getElement().contains(relatedTarget)) return;
                            }

                            marker.closePopup();
                        });

                        marker.on("popupopen", function (event) {
                            if (marker._lsdHoverPopupBound) return;
                            marker._lsdHoverPopupBound = true;

                            const popupElement = event.popup.getElement();
                            if (!popupElement) return;

                            popupElement.addEventListener("mouseleave", function () {
                                marker.closePopup();
                            });
                        });
                    }
                }
                // Redirect
                else if (markerData.onclick === "redirect") {
                    marker.on("click", function () {
                        window.location = markerData.link;
                    });
                } else if (markerData.onclick === "lightbox") {
                    marker.on("click", function () {
                        // Listdom Details Plugin
                        new ListdomDetails(
                            markerData.id,
                            markerData.raw,
                            settings
                        ).lightbox();
                    });
                }
            }

            // Add to clustering or map
            if (settings.clustering && clustering) clustering.addLayer(marker);
            else marker.addTo(map);

            // Extend the bounds to include each marker's position
            bounds.extend([markerData.latitude, markerData.longitude]);

            // Add to Loaded Objects
            registerLoadedObject(marker);
        }

        function loadCircle(shapeData) {
            let shape = L.circle([shapeData.center.lat, shapeData.center.lng], {
                color: shapeData.stroke_color,
                weight: shapeData.stroke_weight,
                opacity: shapeData.stroke_opacity,
                fill: true,
                fillColor: shapeData.fill_color,
                fillOpacity: shapeData.fill_opacity,
                radius: shapeData.radius,
            });

            shape.listing_id = shapeData.id;
            shape.is_marker = false;
            shape.lsd_infowindow = shapeData.infowindow;

            if (settings.display_infowindow) {
                // InfoWindow
                if (shapeData.onclick === "infowindow") {
                    shape.bindPopup(shapeData.infowindow, popupOptions);
                    shape.on("popupopen", listdom_bricks_infowindow_onload);
                }
                // Redirect
                else if (shapeData.onclick === "redirect") {
                    shape.on("click", function () {
                        window.location = shapeData.link;
                    });
                } else if (shapeData.onclick === "lightbox") {
                    shape.on("click", function () {
                        // Listdom Details Plugin
                        new ListdomDetails(shapeData.id, shapeData.raw, settings).lightbox();
                    });
                }
            }

            // Add to clustering or map
            if (settings.clustering && clustering) clustering.addLayer(shape);
            else shape.addTo(map);

            // Extend the bounds to include each shape's position
            bounds.extend(shape.getBounds());

            // Add to Loaded Objects
            registerLoadedObject(shape);
        }

        function loadPolygon(shapeData) {
            let shape = new L.PolygonClusterable(shapeData.boundaries, {
                color: shapeData.stroke_color,
                weight: shapeData.stroke_weight,
                opacity: shapeData.stroke_opacity,
                fill: true,
                fillColor: shapeData.fill_color,
                fillOpacity: shapeData.fill_opacity,
            });

            shape.listing_id = shapeData.id;
            shape.is_marker = false;
            shape.lsd_infowindow = shapeData.infowindow;

            if (settings.display_infowindow) {
                // InfoWindow
                if (shapeData.onclick === "infowindow") {
                    shape.bindPopup(shapeData.infowindow, popupOptions);
                    shape.on("popupopen", listdom_bricks_infowindow_onload);
                }
                // Redirect
                else if (shapeData.onclick === "redirect") {
                    shape.on("click", function () {
                        window.location = shapeData.link;
                    });
                } else if (shapeData.onclick === "lightbox") {
                    shape.on("click", function () {
                        // Listdom Details Plugin
                        new ListdomDetails(shapeData.id, shapeData.raw, settings).lightbox();
                    });
                }
            }

            // Add to clustering or map
            if (settings.clustering && clustering) clustering.addLayer(shape);
            else shape.addTo(map);

            // Extend the bounds to include each shape's position
            bounds.extend(shape.getBounds());

            // Add to Loaded Objects
            registerLoadedObject(shape);
        }

        function loadPolyline(shapeData) {
            let points = [];

            for (let p in shapeData.boundaries) {
                let point = shapeData.boundaries[p];
                points.push(new L.LatLng(point.lat, point.lng));
            }

            let shape = new L.PolylineClusterable(points, {
                color: shapeData.stroke_color,
                weight: shapeData.stroke_weight,
                opacity: shapeData.stroke_opacity,
                smoothFactor: 1,
            });

            shape.listing_id = shapeData.id;
            shape.is_marker = false;
            shape.lsd_infowindow = shapeData.infowindow;

            if (settings.display_infowindow) {
                // InfoWindow
                if (shapeData.onclick === "infowindow") {
                    shape.bindPopup(shapeData.infowindow, popupOptions);
                    shape.on("popupopen", listdom_bricks_infowindow_onload);
                }
                // Redirect
                else if (shapeData.onclick === "redirect") {
                    shape.on("click", function () {
                        window.location = shapeData.link;
                    });
                } else if (shapeData.onclick === "lightbox") {
                    shape.on("click", function () {
                        // Listdom Details Plugin
                        new ListdomDetails(shapeData.id, shapeData.raw, settings).lightbox();
                    });
                }
            }

            // Add to clustering or map
            if (settings.clustering && clustering) clustering.addLayer(shape);
            else shape.addTo(map);

            // Extend the bounds to include each shape's position
            bounds.extend(shape.getBounds());

            // Add to Loaded Objects
            registerLoadedObject(shape);
        }

        function loadRectangle(shapeData) {
            let points = [
                [shapeData.north, shapeData.west],
                [shapeData.north, shapeData.east],
                [shapeData.south, shapeData.east],
                [shapeData.south, shapeData.west],
            ];

            let shape = new L.RectangleClusterable(points, {
                color: shapeData.stroke_color,
                weight: shapeData.stroke_weight,
                opacity: shapeData.stroke_opacity,
                fill: true,
                fillColor: shapeData.fill_color,
                fillOpacity: shapeData.fill_opacity,
            });

            shape.listing_id = shapeData.id;
            shape.is_marker = false;
            shape.lsd_infowindow = shapeData.infowindow;

            if (settings.display_infowindow) {
                // InfoWindow
                if (shapeData.onclick === "infowindow") {
                    shape.bindPopup(shapeData.infowindow, popupOptions);
                    shape.on("popupopen", listdom_bricks_infowindow_onload);
                }
                // Redirect
                else if (shapeData.onclick === "redirect") {
                    shape.on("click", function () {
                        window.location = shapeData.link;
                    });
                } else if (shapeData.onclick === "lightbox") {
                    shape.on("click", function () {
                        // Listdom Details Plugin
                        new ListdomDetails(shapeData.id, shapeData.raw, settings).lightbox();
                    });
                }
            }

            // Add to clustering or map
            if (settings.clustering && clustering) clustering.addLayer(shape);
            else shape.addTo(map);

            // Extend the bounds to include each shape's position
            bounds.extend(shape.getBounds());

            // Add to Loaded Objects
            registerLoadedObject(shape);
        }

        function removeObjects(objects) {
            for (let i in objects) {
                let object = objects[i];

                if (settings.clustering && clustering && clustering.hasLayer(object)) clustering.removeLayer(object);
                else if (map.hasLayer(object)) map.removeLayer(object);
            }
        }

        function reloadObjects(objects) {
            // Remove Existing Objects
            removeObjects(loadedObjects);
            loadedObjects = [];
            loadedObjectsById = {};

            // Add New Objects
            loadObjects(objects);
        }

        function registerLoadedObject(object) {
            loadedObjects.push(object);

            if (typeof object.listing_id !== "undefined") {
                loadedObjectsById[String(object.listing_id)] = object;
            }
        }

        function freezeMapsearchTemporarily() {
            mapsearchFreez = true;

            if (openListingTimer) clearTimeout(openListingTimer);
            openListingTimer = setTimeout(function () {
                mapsearchFreez = false;
            }, 2000);
        }

        function isolateMarker(object) {
            if (!object || !object.is_marker || !object.getLatLng || typeof object.getLatLng !== "function") return;

            const latLng = object.getLatLng();
            const maxZoom = typeof map.getMaxZoom === "function" && map.getMaxZoom() ? map.getMaxZoom() : 18;
            let zoom = typeof map.getZoom === "function" ? map.getZoom() : 0;

            while (zoom < maxZoom) {
                const visibleMarkers = loadedObjects.filter(function (item) {
                    return item && item.is_marker && item.getLatLng && map.getBounds().contains(item.getLatLng());
                }).length;

                if (visibleMarkers <= 1) break;

                zoom += 1;
                map.setView(latLng, zoom, {
                    animate: false,
                });
            }
        }

        function openObjectPopup(object) {
            if (!object || !object.lsd_infowindow) return false;

            freezeMapsearchTemporarily();

            if (!object.getPopup || !object.getPopup()) {
                object.bindPopup(object.lsd_infowindow, popupOptions);
                object.on("popupopen", listdom_bricks_infowindow_onload);
            }

            if (object.getBounds && typeof object.getBounds === "function") {
                map.fitBounds(object.getBounds());
            } else if (object.getLatLng && typeof object.getLatLng === "function") {
                const latLng = object.getLatLng();
                const targetZoom = parseInt(settings.zoom, 10);

                if (!isNaN(targetZoom) && map.getZoom() < targetZoom) map.setView(latLng, targetZoom);
                else map.panTo(latLng);
            }

            if (settings.clustering && clustering && typeof clustering.zoomToShowLayer === "function") {
                clustering.zoomToShowLayer(object, function () {
                    if (object.getLatLng && typeof object.getLatLng === "function") {
                        const latLng = object.getLatLng();
                        const targetZoom = parseInt(settings.zoom, 10);

                        if (!isNaN(targetZoom) && map.getZoom() < targetZoom) map.setView(latLng, targetZoom);
                    }

                    isolateMarker(object);
                    object.openPopup();
                });
            } else {
                isolateMarker(object);
                object.openPopup();
            }

            return true;
        }

        function extend() {
            // Extend Rectangle
            L.RectangleClusterable = L.Rectangle.extend({
                _originalInitialize: L.Rectangle.prototype.initialize,
                initialize: function (bounds, options) {
                    this._originalInitialize(bounds, options);
                    this._latlng = this.getBounds().getCenter();
                },
                getLatLng: function () {
                    return this._latlng;
                },
                setLatLng: function () { },
            });

            // Extend Polygon
            L.PolygonClusterable = L.Polygon.extend({
                _originalInitialize: L.Polygon.prototype.initialize,
                initialize: function (bounds, options) {
                    this._originalInitialize(bounds, options);
                    this._latlng = this.getBounds().getCenter();
                },
                getLatLng: function () {
                    return this._latlng;
                },
                setLatLng: function () { },
            });

            // Extend Polyline
            L.PolylineClusterable = L.Polyline.extend({
                _originalInitialize: L.Polyline.prototype.initialize,
                initialize: function (bounds, options) {
                    this._originalInitialize(bounds, options);
                    this._latlng = this.getBounds().getCenter();
                },
                getLatLng: function () {
                    return this._latlng;
                },
                setLatLng: function () { },
            });
        }

        function mapsearch() {
            let initialized = false;
            let userMoved = false;
            let pendingInput = null;
            let touchInput = false;
            let pendingTimer = null;
            let resizeTimer = null;
            let resizePending = false;
            let resizeInputTimer = null;
            let touchClickPending = false;
            let lastTouchClick = 0;
            const container = map.getContainer();

            function expectMovement(type, delay) {
                pendingInput = type;
                if (pendingTimer) clearTimeout(pendingTimer);

                // Wheel zoom and animated zoom can start after the input event.
                if (typeof delay === 'number') {
                    pendingTimer = setTimeout(function () {
                        pendingInput = null;
                        pendingTimer = null;
                    }, delay);
                }
            }

            function confirmMovement(type) {
                if (pendingInput !== type && !touchInput) return;

                pendingInput = null;
                touchInput = false;
                if (pendingTimer) clearTimeout(pendingTimer);
                pendingTimer = null;
                userMoved = true;
            }

            map.whenReady(function () {
                initialized = true;
            });

            function expectResize() {
                resizePending = true;
                if (resizeInputTimer) clearTimeout(resizeInputTimer);
                resizeInputTimer = setTimeout(function () {
                    resizePending = false;
                    resizeInputTimer = null;
                }, 500);
            }

            window.addEventListener('resize', expectResize, true);
            window.addEventListener('orientationchange', expectResize, true);

            map.on('zoomstart', function () {
                confirmMovement('zoom');
            });
            map.on('movestart', function () {
                confirmMovement('pan');
            });

            map.on('dragstart', function () {
                userMoved = true;
            });
            map.on('boxzoomstart', function () {
                userMoved = true;
            });
            document.addEventListener('keydown', function (event) {
                if (event.key === 'Escape' && map.boxZoom.moved()) userMoved = false;
            }, true);

            container.addEventListener('wheel', function (event) {
                if (!map.scrollWheelZoom.enabled()) return;
                if (event.deltaY < 0 && map.getZoom() >= map.getMaxZoom()) return;
                if (event.deltaY > 0 && map.getZoom() <= map.getMinZoom()) return;
                if (!event.deltaY) return;

                expectMovement('zoom', map.options.wheelDebounceTime + 250);
            }, true);
            container.addEventListener('dblclick', function (event) {
                if (event.shiftKey && map.getZoom() <= map.getMinZoom()) return;
                if (!event.shiftKey && map.getZoom() >= map.getMaxZoom()) return;

                expectMovement('zoom', 250);
            }, true);
            container.addEventListener('touchstart', function (event) {
                touchClickPending = false;
                if (event.touches.length > 1) {
                    touchInput = true;
                    lastTouchClick = 0;
                }
            }, true);
            container.addEventListener('touchend', function (event) {
                if (!event.touches.length) {
                    touchClickPending = true;
                    setTimeout(function () { touchInput = false; }, 0);
                }
            }, true);
            container.addEventListener('touchcancel', function () {
                touchInput = false;
                touchClickPending = false;
                lastTouchClick = 0;
            }, true);
            container.addEventListener('keydown', function (event) {
                if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key) ||
                    (event.key === 'Enter' && event.target.closest('.marker-cluster'))) expectMovement('pan', 250);
                else if (['+', '-', '=', '_'].includes(event.key)) expectMovement('zoom', 250);
            }, true);
            container.addEventListener('click', function (event) {
                const touchClick = touchClickPending || event.pointerType === 'touch' ||
                    (event.sourceCapabilities && event.sourceCapabilities.firesTouchEvents);
                touchClickPending = false;
                if (touchClick) {
                    const now = Date.now();
                    if (event.detail === 1 && lastTouchClick && now - lastTouchClick <= 200 && map.doubleClickZoom.enabled())
                        expectMovement('zoom', 250);
                    lastTouchClick = event.detail === 1 ? now : 0;
                }

                if (event.target.closest('.marker-cluster')) expectMovement('pan', 250);
                else if (event.target.closest('.leaflet-control-zoom') && !event.target.closest('.leaflet-disabled')) expectMovement('zoom', 250);
            }, true);

            map.on('moveend', function () {
                const shouldSearch = initialized && (userMoved || autoGpsMovePending) && !mapsearchFreez;
                userMoved = false;
                autoGpsMovePending = false;

                if (shouldSearch) {
                    if (resizeTimer) clearTimeout(resizeTimer);
                    resizeTimer = null;
                    mapsearch_boundary();
                }
            });
            map.on('resize', function () {
                // Ignore map-only invalidations during setup.
                if (!resizePending) return;
                resizePending = false;
                if (resizeInputTimer) clearTimeout(resizeInputTimer);
                resizeInputTimer = null;
                if (resizeTimer) clearTimeout(resizeTimer);
                resizeTimer = setTimeout(function () {
                    resizeTimer = null;
                    if (initialized && !mapsearchFreez) mapsearch_boundary();
                }, 200);
            });
        }

        function mapsearch_boundary() {
            // Calculating Bounds
            let bounds = map.getBounds();
            let ne = bounds.getNorthEast();
            let sw = bounds.getSouthWest();

            let lat_max = ne.lat;
            let lat_min = sw.lat;
            let lng_min = sw.lng;
            let lng_max = ne.lng;

            // Min/Max values for Longitude
            if (lng_min > lng_max) {
                lng_min = -180;
                lng_max = 180;
            }

            // Min/Max values for Latitude
            if (lat_min > lat_max) {
                lat_max = 90;
                lat_min = -90;
            }

            // Trigger Event
            $("body").trigger("lsd-mapsearch", {
                ne: {
                    lat: lat_max,
                    lng: lng_max,
                },
                sw: {
                    lat: lat_min,
                    lng: lng_min,
                },
            });

            // Boundary Parameters
            let request =
                "sf[min_latitude]=" + lat_min +
                "&sf[max_latitude]=" + lat_max +
                "&sf[min_longitude]=" + lng_min +
                "&sf[max_longitude]=" + lng_max;

            mapsearch_request(request);
        }

        function mapsearch_request(request, clearKeys = []) {
            // Freez the Map Search
            mapsearchFreez = true;

            // Page Reset
            request += "&page=1";

            // View
            request +=
                "&view=" +
                (typeof $wrapper.data("view") === "undefined"
                    ? ""
                    : $wrapper.data("view"));

            // Push to History
            new ListdomPageHistory().push(
                "?" + request,
                lsdShouldUpdateAddressBar(settings.id),
                clearKeys,
                settings.id
            );

            // Loading Style
            $wrapper.fadeTo(200, 0.7);

            $.ajax({
                url: settings.ajax_url,
                data: "action=lsd_ajax_search&" + req.search(request, settings.args, clearKeys),
                dataType: "json",
                type: "post",
                success: function (response) {
                    // Don't Update Boundary
                    updateBounds = false;

                    // Reload Objects
                    reloadObjects(response.objects);

                    // Release the Map Search
                    setTimeout(function () {
                        mapsearchFreez = false;
                    }, 1000);

                    // Update Listings
                    const $skin = $("#lsd_skin" + settings.id);
                    lsdResetTimelineCarousel($skin);
                    $skin.find('.lsd-listing-wrapper').html(response.listings);

                    // Update Pagination
                    lsdUpdateNumericPagination($skin, response.pagination);

                    // Hide or Show Load More
                    if (response.count === 0 || response.total <= response.count)
                        $loadMoreWrapper.addClass("lsd-util-hide");
                    else if (response.total > response.count)
                        $loadMoreWrapper.removeClass("lsd-util-hide");

                    // Loading Style
                    $wrapper.fadeTo(200, 1);

                    // Update the Next Page
                    $("#lsd_skin" + settings.id).data('next-page', response.next_page);

                    // Search Success Event
                    response.shortcode = settings.id;
                    window.dispatchEvent(new CustomEvent('lsd-search-success', {
                        detail: response
                    }));

                    // Trigger
                    listdom_onload();

                    // Trigger Connected Shortcodes Sync
                    if (typeof settings.connected_shortcodes !== 'undefined') {
                        for (const i in settings.connected_shortcodes) {
                            const shortcode_id = settings.connected_shortcodes[i];
                            $('body').trigger('lsd-sync', {
                                id: shortcode_id,
                                request: request.replace(/(^|&)lsd_search_submit=1(?=&|$)/, ""),
                                clearKeys: clearKeys
                            });
                        }
                    }
                },
                error: function () { },
            });
        }

        function loadLayers(layers) {
            for (let i in layers) {
                let layer = layers[i];

                if (layer.type === "KML") omnivore.kml(layer.src).addTo(map);
                else if (layer.type === "GPX") omnivore.gpx(layer.src).addTo(map);
            }
        }

        function autoGPS() {
            if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(function (position) {
                    lsdSetDistanceReference({
                        source: "gps",
                        lat: position.coords.latitude,
                        lng: position.coords.longitude,
                    }, distanceReferenceScopes);

                    const previousCenter = map.getCenter();
                    const previousZoom = map.getZoom();
                    autoGpsMovePending = settings.mapsearch;
                    map.setView(
                        [position.coords.latitude, position.coords.longitude],
                        map.getZoom() <= settings.gps_zoom.current
                            ? settings.gps_zoom.zl
                            : map.getZoom()
                    );
                    if (autoGpsMovePending && previousCenter.equals(map.getCenter()) && previousZoom === map.getZoom())
                        autoGpsMovePending = false;

                    if (!settings.mapsearch) lsdRefreshDistanceReference(settings.id, settings.id);
                    lsdSyncDistanceReference(settings.connected_shortcodes, settings.id);
                });
            }
        }

        return {
            id: settings.id,
            element: DOM,
            load: function (objects) {
                reloadObjects(objects);
            },
            openListing: function (listingId) {
                const object = loadedObjectsById[String(listingId)];
                if (!object) return false;

                return openObjectPopup(object);
            },
        };
    };
})(jQuery);

// Listdom GOOGLE MAPS PLUGIN
(function ($) {
    $.fn.listdomGoogleMaps = function (options) {
        // Default Options
        let settings = $.extend(
            {
                // These are the defaults.
                latitude: 0,
                longitude: 0,
                zoom: 14,
                icon: "../img/m-01.png",
                clustering: false,
                clustering_images: "",
                clustering_color: "#3f51b5",
                richmarker: "",
                objects: {},
                styles: "",
                mapcontrols: {},
                fill_color: "#1e90ff",
                fill_opacity: 0.3,
                stroke_color: "#1e74c7",
                stroke_opacity: 0.6,
                stroke_weight: 1,
                mapsearch: false,
                autoGPS: false,
                display_infowindow: true,
                infowindow_trigger: "click",
                geo_request: false,
                max_bounds: {},
                mousewheel_zoom: false,
                gps_zoom: {
                    zl: 13,
                    current: 7,
                },
                gps: false,
                gplaces: false,
                connected_shortcodes: [],
                direction: {
                    status: false,
                },
                layers: [],
            },
            options
        );

        // Load More Wrapper
        let $loadMoreWrapper = $(
            "#lsd_skin" + settings.id + " .lsd-load-more-wrapper"
        );

        // Wrapper
        let $wrapper = $("#lsd_skin" + settings.id);

        // Head of Page
        let $head = $("head");

        // Load Rich Marker
        $head.append(
            '<script type="text/javascript" src="' +
            settings.richmarker +
            '"></script>'
        );

        // Load InfoBox
        $head.append(
            '<script type="text/javascript" src="' + settings.infobox + '"></script>'
        );

        // Listdom Request Plugin
        let req = new ListdomRequest(settings.id, settings);
        req.get("", settings.args + (settings.args && settings.atts ? "&" : "") + settings.atts);
        const distanceReferenceScopes = lsdResolveDistanceReferenceScopes(settings.id, settings.connected_shortcodes);

        // Create the options
        let bounds = new google.maps.LatLngBounds();
        let center = new google.maps.LatLng(settings.latitude, settings.longitude);

        let canvas = this;
        let DOM = canvas[0];
        let updateBounds = true;

        // Google Maps Options
        let mapOptions = $.extend(
            {
                scrollwheel: settings.mousewheel_zoom,
                mapTypeId: google.maps.MapTypeId.ROADMAP,
                center: center,
                zoom: settings.zoom,
                styles: settings.styles,
            },
            getMapControlOptions()
        );

        // Restrict Bounds
        if (
            settings.max_bounds &&
            settings.max_bounds.ne &&
            settings.max_bounds.sw
        ) {
            if (
                settings.max_bounds.ne.lat !== "" &&
                settings.max_bounds.ne.lng !== "" &&
                settings.max_bounds.sw.lat !== "" &&
                settings.max_bounds.sw.lng !== ""
            ) {
                mapOptions.restriction = {
                    latLngBounds: {
                        north: settings.max_bounds.ne.lat,
                        south: settings.max_bounds.sw.lat,
                        west: settings.max_bounds.sw.lng,
                        east: settings.max_bounds.ne.lng,
                    },
                    strictBounds: true,
                };

                // Disable Clustering
                settings.clustering = false;
            }
        }

        // Init map
        let map = new google.maps.Map(DOM, mapOptions);

        const infowindowTrigger = settings.infowindow_trigger === "hover" ? "hover" : "click";
        let infowindowHover = false;
        let infowindowCloseTimer = null;

        // Init Infowindow
        let infowindow = new InfoBox({
            alignBottom: true,
        });

        // Loaded Objects
        let loadedObjects = [];
        let loadedObjectsById = {};
        let openListingTimer = null;
        let markerCluster;
        let gpsMovePending = false;

        // Load Layers
        loadLayers(settings.layers);

        // Load Objects
        loadObjects(settings.objects);

        // Load Clustering
        if (settings.clustering) {
            const clusterColor = lsdGetClusterColor(settings.clustering_images, settings.clustering_color);
            $head.append(
                '<script type="text/javascript" src="' +
                settings.clustering +
                '"></script>'
            );

            const clusterSizes = [53, 56, 66, 78, 90];

            const clusterStyles = clusterSizes.map(function (size, index) {
                return {
                    url: clusterColor ? lsdGetClusterSvgUrl(clusterColor, size) : settings.clustering_images + (index + 1) + ".png",
                    height: size,
                    width: size,
                    textColor: /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(settings.clustering_text_color || "") ? settings.clustering_text_color : (clusterColor ? lsdGetClusterTextColor(clusterColor) : "#ffffff"),
                    textSize: 11,
                };
            });

            markerCluster = new MarkerClusterer(map, loadedObjects, {
                imagePath: settings.clustering_images,
                styles: clusterStyles,
            });
        }

        // Init Map Search
        if (settings.mapsearch) mapsearch();

        // Init GPS
        if (settings.mapcontrols.gps) gps();

        // Init Auto GPS
        if (settings.autoGPS && !settings.geo_request) autoGPS();

        // Init Draw Search
        if (settings.mapcontrols.draw && hasGoogleDrawing()) drawsearch();

        // Init Google Places
        if (settings.gplaces) gplaces();

        // Init Direction
        if (settings.direction.status) direction();

        // Sync
        $('body').on('lsd-sync', function (e, {id, request, clearKeys = []}) {
            if (id !== parseInt(settings.id)) return;

            // The listing request records this submission when the skin also has a map.
            if (lsdHasListingSync(settings.id)) request = request.replace(/(^|&)lsd_search_submit=1(?=&|$)/, "");
            mapsearch_request(request, clearKeys);
        });

        function loadObjects(objects) {
            let f = 0;
            let dataObject;

            const $sidebar = $('#lsd_skin' + settings.id + ' .lsd-map-sidebar-listings');
            if ($sidebar.length) $sidebar.html('');

            for (let i in objects) {
                f++;
                dataObject = objects[i];

                if (dataObject.type === "marker") loadMarker(dataObject);
                else if (dataObject.type === "circle") loadCircle(dataObject);
                else if (dataObject.type === "polygon") loadPolygon(dataObject);
                else if (dataObject.type === "polyline") loadPolyline(dataObject);
                else if (dataObject.type === "rectangle") loadRectangle(dataObject);

                if (dataObject.card && $sidebar.length) {
                    $sidebar.append(dataObject.card);
                }
            }

            // Fit the map to the boundaries
            if (
                updateBounds &&
                (f > 1 || (f === 1 && dataObject.type !== "marker"))
            ) {
                map.fitBounds(bounds);
            } else if (updateBounds && f === 1 && dataObject.type === "marker") {
                map.setCenter(
                    new google.maps.LatLng(dataObject.latitude, dataObject.longitude)
                );
                map.setZoom(settings.zoom);
            }

            // Mobile Sidebar
            if ($sidebar.length && !$sidebar.is(':empty') && $(window).width() <= 1024) {
                // Load More Button
                const $loadmore = $('.lsd-map-sidebar-loadmore .lsd-loadmore-button');

                // Display First Cards
                displayCards();

                // Load More
                $loadmore
                    .off('click')
                    .on('click', displayCards);

                function displayCards() {
                    const limit = $sidebar.data('limit');
                    const selector = '.lsd-map-card-wrapper:hidden';

                    const $all = $sidebar.find($(selector));
                    $all.slice(0, limit).removeClass('lsd-tablet-hidden');

                    const remaining = $sidebar.find($(selector)).length;

                    if (remaining === 0) $loadmore.parent().addClass('lsd-util-hide');
                    else if (remaining > 0) $loadmore.parent().removeClass('lsd-util-hide');
                }
            }
        }

        function loadMarker(markerData) {
            let marker = new RichMarker({
                position: new google.maps.LatLng(
                    markerData.latitude,
                    markerData.longitude
                ),
                map: map,
                content: markerData.marker,
                infowindow: markerData.infowindow,
                lsd_onclick: markerData.onclick,
                lsd_link: markerData.link,
                raw_link: markerData.raw,
                lsd: markerData.lsd,
                listing_id: markerData.id,
                shadow: "none",
            });

            marker.lsd_infowindow = markerData.infowindow;
            marker.is_marker = true;
            google.maps.event.addListener(marker, "click", function () {
                listdom_stats_map_event("map_marker_click", markerData.id);
            });

            // Marker Info-Window
            if (settings.display_infowindow) {
                const cancelInfowindowClose = function () {
                    if (infowindowCloseTimer) {
                        clearTimeout(infowindowCloseTimer);
                        infowindowCloseTimer = null;
                    }
                };

                const scheduleInfowindowClose = function () {
                    cancelInfowindowClose();
                    infowindowCloseTimer = setTimeout(function () {
                        if (!infowindowHover) infowindow.close();
                    }, 150);
                };

                const bindInfowindowHover = function () {
                    const infoBoxElement = DOM.querySelector(".infoBox");
                    if (!infoBoxElement || infoBoxElement._lsdHoverBound) return;

                    infoBoxElement._lsdHoverBound = true;
                    infoBoxElement.addEventListener("mouseenter", function () {
                        infowindowHover = true;
                        cancelInfowindowClose();
                    });

                    infoBoxElement.addEventListener("mouseleave", function () {
                        infowindowHover = false;
                        scheduleInfowindowClose();
                    });
                };

                const openMarkerInfowindow = function () {
                    infowindow.close();
                    infowindow.setContent(this.infowindow);

                    // Infowindow Offset
                    if (typeof marker.lsd.y_offset !== 'undefined')
                        infowindow.setOptions({
                            pixelOffset: new google.maps.Size(
                                marker.lsd.x_offset,
                                marker.lsd.y_offset
                            ),
                        });
                    else
                        infowindow.setOptions({
                            pixelOffset: new google.maps.Size(0, -35),
                        });

                    infowindow.open(map, this);
                    google.maps.event.addListenerOnce(infowindow, "domready", listdom_bricks_infowindow_onload);

                    if (infowindowTrigger === "hover") {
                        infowindowHover = true;
                        cancelInfowindowClose();
                        google.maps.event.addListenerOnce(infowindow, "domready", bindInfowindowHover);
                    }
                };

                if (marker.lsd_onclick === 'infowindow') {
                    if (infowindowTrigger === 'hover') {
                        google.maps.event.addListener(marker, 'mouseover', function () {
                            infowindowHover = true;
                            cancelInfowindowClose();
                            openMarkerInfowindow.call(this);
                        });
                        google.maps.event.addListener(marker, 'mouseout', function () {
                            infowindowHover = false;
                            scheduleInfowindowClose();
                        });
                        google.maps.event.addListener(marker, 'click', openMarkerInfowindow);
                    } else {
                        google.maps.event.addListener(marker, 'click', openMarkerInfowindow);
                    }
                } else if (marker.lsd_onclick === 'redirect') {
                    google.maps.event.addListener(marker, 'click', function () {
                        window.location = this.lsd_link;
                    });
                } else if (marker.lsd_onclick === 'lightbox') {
                    google.maps.event.addListener(marker, 'click', function () {
                        // Listdom Details Plugin
                        new ListdomDetails(
                            this.listing_id,
                            this.raw_link,
                            settings
                        ).lightbox();
                    });
                }
            }

            if (markerData.infowindow) {
                marker._lsdOpenInfowindow = function () {
                    infowindow.close();
                    infowindow.setContent(marker.infowindow);

                    if (typeof marker.lsd.y_offset !== 'undefined') {
                        infowindow.setOptions({
                            pixelOffset: new google.maps.Size(
                                marker.lsd.x_offset,
                                marker.lsd.y_offset
                            ),
                        });
                    } else {
                        infowindow.setOptions({
                            pixelOffset: new google.maps.Size(0, -35),
                        });
                    }

                    infowindow.open(map, marker);
                    google.maps.event.addListenerOnce(infowindow, "domready", listdom_bricks_infowindow_onload);
                };
            }

            // Extend the bounds to include each marker's position
            bounds.extend(marker.position);

            // Add to Loaded Objects
            registerLoadedObject(marker);
        }

        function loadCircle(shapeData) {
            let shape = new google.maps.Circle({
                map: map,
                fillColor: shapeData.fill_color,
                fillOpacity: shapeData.fill_opacity,
                strokeOpacity: shapeData.stroke_opacity,
                strokeColor: shapeData.stroke_color,
                strokeWeight: shapeData.stroke_weight,
                clickable: true,
                center: shapeData.center,
                radius: shapeData.radius,
                infowindow: shapeData.infowindow,
                lsd_onclick: shapeData.onclick,
                lsd_link: shapeData.link,
                raw_link: shapeData.raw,
                listing_id: shapeData.id,
            });

            shape.lsd_infowindow = shapeData.infowindow;
            shape.is_marker = false;

            shape.getPosition = function () {
                return shape.getCenter();
            };

            // Shape Info-Window
            if (settings.display_infowindow) {
                const openShapeInfowindow = function (event) {
                    infowindow.close();
                    infowindow.setContent(this.infowindow);
                    infowindow.setPosition(event && event.latLng ? event.latLng : this.getPosition());
                    infowindow.open(map, this);
                    google.maps.event.addListenerOnce(infowindow, "domready", listdom_bricks_infowindow_onload);
                };


                if (shape.lsd_onclick === "infowindow") {
                    google.maps.event.addListener(shape, "click", openShapeInfowindow);
                } else if (shape.lsd_onclick === "redirect") {
                    google.maps.event.addListener(shape, "click", function () {
                        window.location = this.lsd_link;
                    });
                } else if (shape.lsd_onclick === "lightbox") {
                    google.maps.event.addListener(shape, "click", function () {
                        // Listdom Details Plugin
                        new ListdomDetails(
                            this.listing_id,
                            this.raw_link,
                            settings
                        ).lightbox();
                    });
                }
            }

            if (shapeData.infowindow) {
                shape._lsdOpenInfowindow = function () {
                    infowindow.close();
                    infowindow.setContent(shape.infowindow);
                    infowindow.setPosition(shape.getPosition());
                    infowindow.open(map, shape);
                    google.maps.event.addListenerOnce(infowindow, "domready", listdom_bricks_infowindow_onload);
                };
            }

            // Extend the bounds to include each shape's position
            bounds.union(shape.getBounds());

            // Add to Loaded Objects
            registerLoadedObject(shape);
        }

        function loadPolygon(shapeData) {
            let shape = new google.maps.Polygon({
                map: map,
                paths: shapeData.boundaries,
                strokeOpacity: shapeData.stroke_opacity,
                strokeColor: shapeData.stroke_color,
                strokeWeight: shapeData.stroke_weight,
                clickable: true,
                fillColor: shapeData.fill_color,
                fillOpacity: shapeData.fill_opacity,
                infowindow: shapeData.infowindow,
                lsd_onclick: shapeData.onclick,
                lsd_link: shapeData.link,
                raw_link: shapeData.raw,
                listing_id: shapeData.id,
            });

            shape.lsd_infowindow = shapeData.infowindow;
            shape.is_marker = false;

            let lastPath;
            let lastCenter;
            shape.getPosition = function () {
                let path = this.getPath();
                if (lastPath === path) return lastCenter;

                lastPath = path;
                let bounds = new google.maps.LatLngBounds();
                path.forEach(function (latlng) {
                    bounds.extend(latlng);
                });

                lastCenter = bounds.getCenter();
                return lastCenter;
            };

            // Shape Info-Window
            if (settings.display_infowindow) {
                const openShapeInfowindow = function (event) {
                    infowindow.close();
                    infowindow.setContent(this.infowindow);
                    infowindow.setPosition(event && event.latLng ? event.latLng : this.getPosition());
                    infowindow.open(map, this);
                    google.maps.event.addListenerOnce(infowindow, "domready", listdom_bricks_infowindow_onload);
                };


                if (shape.lsd_onclick === "infowindow") {
                    google.maps.event.addListener(shape, "click", openShapeInfowindow);
                } else if (shape.lsd_onclick === "redirect") {
                    google.maps.event.addListener(shape, "click", function () {
                        window.location = this.lsd_link;
                    });
                } else if (shape.lsd_onclick === "lightbox") {
                    google.maps.event.addListener(shape, "click", function () {
                        // Listdom Details Plugin
                        new ListdomDetails(
                            this.listing_id,
                            this.raw_link,
                            settings
                        ).lightbox();
                    });
                }
            }

            if (shapeData.infowindow) {
                shape._lsdOpenInfowindow = function () {
                    infowindow.close();
                    infowindow.setContent(shape.infowindow);
                    infowindow.setPosition(shape.getPosition());
                    infowindow.open(map, shape);
                    google.maps.event.addListenerOnce(infowindow, "domready", listdom_bricks_infowindow_onload);
                };
            }

            // Extend the bounds to include each shape's position
            shape.getPaths().forEach(function (path) {
                let points = path.getArray();
                for (let p in points) bounds.extend(points[p]);
            });

            // Add to Loaded Objects
            registerLoadedObject(shape);
        }

        function loadPolyline(shapeData) {
            let shape = new google.maps.Polyline({
                map: map,
                path: shapeData.boundaries,
                strokeOpacity: shapeData.stroke_opacity,
                strokeColor: shapeData.stroke_color,
                strokeWeight: shapeData.stroke_weight,
                clickable: true,
                infowindow: shapeData.infowindow,
                lsd_onclick: shapeData.onclick,
                lsd_link: shapeData.link,
                raw_link: shapeData.raw,
                listing_id: shapeData.id,
            });

            shape.lsd_infowindow = shapeData.infowindow;
            shape.is_marker = false;

            // Shape Info-Window
            if (settings.display_infowindow) {
                const openShapeInfowindow = function (event) {
                    infowindow.close();
                    infowindow.setContent(this.infowindow);
                    infowindow.setPosition(event && event.latLng ? event.latLng : this.getPosition());
                    infowindow.open(map, this);
                    google.maps.event.addListenerOnce(infowindow, "domready", listdom_bricks_infowindow_onload);
                };


                if (shape.lsd_onclick === "infowindow") {
                    google.maps.event.addListener(shape, "click", openShapeInfowindow);
                } else if (shape.lsd_onclick === "redirect") {
                    google.maps.event.addListener(shape, "click", function () {
                        window.location = this.lsd_link;
                    });
                } else if (shape.lsd_onclick === "lightbox") {
                    google.maps.event.addListener(shape, "click", function () {
                        // Listdom Details Plugin
                        new ListdomDetails(
                            this.listing_id,
                            this.raw_link,
                            settings
                        ).lightbox();
                    });
                }
            }

            // Extend the bounds to include each shape's position
            let path = shape.getPath();

            let slat, blat, slng, blng;

            slat = blat = path.getAt(0).lat();
            slng = blng = path.getAt(0).lng();

            for (let i = 1; i < path.getLength(); i++) {
                let e = path.getAt(i);
                slat = slat < e.lat() ? slat : e.lat();
                blat = blat > e.lat() ? blat : e.lat();
                slng = slng < e.lng() ? slng : e.lng();
                blng = blng > e.lng() ? blng : e.lng();
            }

            bounds.extend(new google.maps.LatLng(slat, slng));
            bounds.extend(new google.maps.LatLng(blat, blng));

            shape.getPosition = function () {
                return new google.maps.LatLng((slat + blat) / 2, (slng + blng) / 2);
            };

            if (shapeData.infowindow) {
                shape._lsdOpenInfowindow = function () {
                    infowindow.close();
                    infowindow.setContent(shape.infowindow);
                    infowindow.setPosition(shape.getPosition());
                    infowindow.open(map, shape);
                    google.maps.event.addListenerOnce(infowindow, "domready", listdom_bricks_infowindow_onload);
                };
            }

            // Add to Loaded Objects
            registerLoadedObject(shape);
        }

        function loadRectangle(shapeData) {
            let shape = new google.maps.Rectangle({
                map: map,
                strokeOpacity: shapeData.stroke_opacity,
                strokeColor: shapeData.stroke_color,
                strokeWeight: shapeData.stroke_weight,
                clickable: true,
                fillColor: shapeData.fill_color,
                fillOpacity: shapeData.fill_opacity,
                bounds: {
                    north: shapeData.north,
                    south: shapeData.south,
                    east: shapeData.east,
                    west: shapeData.west,
                },
                infowindow: shapeData.infowindow,
                lsd_onclick: shapeData.onclick,
                lsd_link: shapeData.link,
                raw_link: shapeData.raw,
                listing_id: shapeData.id,
            });

            shape.lsd_infowindow = shapeData.infowindow;
            shape.is_marker = false;

            shape.getPosition = function () {
                return shape.getBounds().getCenter();
            };

            // Shape Info-Window
            if (settings.display_infowindow) {
                const openShapeInfowindow = function (event) {
                    infowindow.close();
                    infowindow.setContent(this.infowindow);
                    infowindow.setPosition(event && event.latLng ? event.latLng : this.getPosition());
                    infowindow.open(map, this);
                    google.maps.event.addListenerOnce(infowindow, "domready", listdom_bricks_infowindow_onload);
                };


                if (shape.lsd_onclick === "infowindow") {
                    google.maps.event.addListener(shape, "click", openShapeInfowindow);
                } else if (shape.lsd_onclick === "redirect") {
                    google.maps.event.addListener(shape, "click", function () {
                        window.location = this.lsd_link;
                    });
                } else if (shape.lsd_onclick === "lightbox") {
                    google.maps.event.addListener(shape, "click", function () {
                        // Listdom Details Plugin
                        new ListdomDetails(
                            this.listing_id,
                            this.raw_link,
                            settings
                        ).lightbox();
                    });
                }
            }

            if (shapeData.infowindow) {
                shape._lsdOpenInfowindow = function () {
                    infowindow.close();
                    infowindow.setContent(shape.infowindow);
                    infowindow.setPosition(shape.getPosition());
                    infowindow.open(map, shape);
                    google.maps.event.addListenerOnce(infowindow, "domready", listdom_bricks_infowindow_onload);
                };
            }

            // Extend the bounds to include each shape's position
            bounds.union(shape.getBounds());

            // Add to Loaded Objects
            registerLoadedObject(shape);
        }

        function removeObjects(objects) {
            for (let i in objects) {
                let object = objects[i];
                object.setMap(null);
            }
        }

        function reloadObjects(objects) {
            // Remove Existing Objects
            removeObjects(loadedObjects);
            loadedObjects = [];
            loadedObjectsById = {};

            // Empty Bounds
            bounds = new google.maps.LatLngBounds();

            // Add New Objects
            loadObjects(objects);

            // Redraw Clustering
            if (settings.clustering && markerCluster) {
                markerCluster.clearMarkers();
                markerCluster.addMarkers(loadedObjects, false);
                markerCluster.redraw();
            }
        }

        function registerLoadedObject(object) {
            loadedObjects.push(object);

            if (typeof object.listing_id !== "undefined") {
                loadedObjectsById[String(object.listing_id)] = object;
            }
        }

        function freezeMapsearchTemporarily() {
            mapsearchFreez = true;

            if (openListingTimer) clearTimeout(openListingTimer);
            openListingTimer = setTimeout(function () {
                mapsearchFreez = false;
            }, 2000);
        }

        function isolateMarker(object, callback) {
            if (!object || !object.is_marker || !object.position) {
                callback();
                return;
            }

            const bounds = map.getBounds();
            const zoom = typeof map.getZoom === "function" ? map.getZoom() : 0;
            const maxZoom = typeof map.maxZoom === "number" ? map.maxZoom : 21;

            if (!bounds) {
                callback();
                return;
            }

            const visibleMarkers = loadedObjects.filter(function (item) {
                return item && item.is_marker && item.position && bounds.contains(item.position);
            }).length;

            if (visibleMarkers <= 1 || zoom >= maxZoom) {
                callback();
                return;
            }

            google.maps.event.addListenerOnce(map, "idle", function () {
                isolateMarker(object, callback);
            });

            map.setZoom(zoom + 1);
        }

        function openListingInfowindow(object) {
            if (!object || typeof object._lsdOpenInfowindow !== "function") return false;

            freezeMapsearchTemporarily();

            const position = typeof object.getPosition === "function" ? object.getPosition() : null;
            const targetZoom = parseInt(settings.zoom, 10);

            if (position) {
                if (!isNaN(targetZoom) && map.getZoom() < targetZoom) map.setZoom(targetZoom);
                map.panTo(position);
            }

            google.maps.event.addListenerOnce(map, "idle", function () {
                isolateMarker(object, function () {
                    object._lsdOpenInfowindow();
                });
            });
            return true;
        }

        function getMapControlPosition(lsdPosition) {
            let position;

            if (lsdPosition === "TOP_LEFT")
                position = google.maps.ControlPosition.TOP_LEFT;
            else if (lsdPosition === "TOP_CENTER")
                position = google.maps.ControlPosition.TOP_CENTER;
            else if (lsdPosition === "TOP_RIGHT")
                position = google.maps.ControlPosition.TOP_RIGHT;
            else if (lsdPosition === "RIGHT_TOP")
                position = google.maps.ControlPosition.RIGHT_TOP;
            else if (lsdPosition === "RIGHT_CENTER")
                position = google.maps.ControlPosition.RIGHT_CENTER;
            else if (lsdPosition === "RIGHT_BOTTOM")
                position = google.maps.ControlPosition.RIGHT_BOTTOM;
            else if (lsdPosition === "LEFT_TOP")
                position = google.maps.ControlPosition.LEFT_TOP;
            else if (lsdPosition === "LEFT_CENTER")
                position = google.maps.ControlPosition.LEFT_CENTER;
            else if (lsdPosition === "LEFT_BOTTOM")
                position = google.maps.ControlPosition.LEFT_BOTTOM;
            else if (lsdPosition === "BOTTOM_RIGHT")
                position = google.maps.ControlPosition.BOTTOM_RIGHT;
            else if (lsdPosition === "BOTTOM_CENTER")
                position = google.maps.ControlPosition.BOTTOM_CENTER;
            else if (lsdPosition === "BOTTOM_LEFT")
                position = google.maps.ControlPosition.BOTTOM_LEFT;

            return position;
        }

        function getMapControlOptions() {
            let options = {};

            // Zoom Control
            if (settings.mapcontrols.zoom === 0) options.zoomControl = false;
            else {
                options.zoomControl = true;
                options.zoomControlOptions = {
                    position: getMapControlPosition(settings.mapcontrols.zoom),
                };
            }

            // Map Type Control
            if (settings.mapcontrols.maptype === 0) options.mapTypeControl = false;
            else {
                options.mapTypeControl = true;
                options.mapTypeControlOptions = {
                    position: getMapControlPosition(settings.mapcontrols.maptype),
                };
            }

            // Street View Control
            if (settings.mapcontrols.streetview === 0)
                options.streetViewControl = false;
            else {
                options.streetViewControl = true;
                options.streetViewControlOptions = {
                    position: getMapControlPosition(settings.mapcontrols.streetview),
                };
            }

            // Scale Control
            options.scaleControl = settings.mapcontrols.scale !== 0;

            // Fullscreen Control
            options.fullscreenControl = settings.mapcontrols.fullscreen !== 0;

            // Camera Control
            options.cameraControl = typeof settings.mapcontrols.camera !== 'undefined' && settings.mapcontrols.camera !== 0;

            return options;
        }

        function gplaces() {
            let request = {
                location: map.getCenter(),
                radius: 1000,
            };

            let service = new google.maps.places.PlacesService(map);
            service.search(request, function (results, status) {
                if (status === google.maps.places.PlacesServiceStatus.OK) {
                    for (let i = 0; i < results.length; i++) gplaces_marker(results[i]);
                }
            });
        }

        function gplaces_marker(place) {
            let geoPoint = place.geometry.location;
            let image = new google.maps.MarkerImage(
                place.icon,
                new google.maps.Size(51, 51),
                new google.maps.Point(0, 0),
                new google.maps.Point(17, 34),
                new google.maps.Size(25, 25)
            );

            let marker = new google.maps.Marker({
                map: map,
                icon: image,
                title: place.name,
                position: geoPoint,
            });

            // Extend the Bounds
            bounds.extend(geoPoint);

            google.maps.event.addListener(marker, "click", function () {
                infowindow.setContent(
                    '<div class="lsd-gplaces-infowindow"><a href="https://www.google.com/maps/place/?q=place_id:' +
                    place.id +
                    '" target="_blank">' +
                    place.name +
                    "</a>" +
                    (typeof place.plus_code !== "undefined" &&
                    typeof place.plus_code.compound_code !== "undefined"
                        ? "<p>" + place.plus_code.compound_code + "</p>"
                        : "") +
                    "</div>"
                );
                infowindow.setOptions({pixelOffset: new google.maps.Size(0, -35)});
                infowindow.open(map, this);
            });
        }

        function direction() {
            let directionsDisplay;
            let directionsService;
            let start_marker;
            let end_marker;

            // Elements
            let $form = $("#lsd_direction_form" + settings.id);
            let $message = $form.data('message');
            let $gps = $("#lsd_direction_gps" + settings.id);
            let $address = $("#lsd_direction_address" + settings.id);
            let $reset = $("#lsd_direction_reset" + settings.id);
            let $latitude = $("#lsd_direction_latitude" + settings.id);
            let $longitude = $("#lsd_direction_longitude" + settings.id);
            let $gpsWrapper = $gps.closest('.lsd-direction-position-wrapper');

            // Disable native validation so we can allow GPS-only submissions
            $form.attr("novalidate", "novalidate");

            $form.on("submit", function (event) {
                event.preventDefault();

                let dest = new google.maps.LatLng(
                    settings.direction.destination.latitude,
                    settings.direction.destination.longitude
                );

                let latitude = $latitude.val();
                let longitude = $longitude.val();
                let addressValue = ($address.val() || "").trim();
                let hasCoordinates = latitude && longitude;
                let hasAddress = addressValue.length > 0;

                // Require either a typed address or coordinates from GPS
                if (!hasAddress && !hasCoordinates) {
                    if ($address[0] && typeof $address[0].reportValidity === "function") {
                        $address[0].reportValidity();
                    } else {
                        $address.focus();
                    }

                    return;
                }

                // Start Point By Address
                let from = hasCoordinates
                    ? new google.maps.LatLng(latitude, longitude)
                    : addressValue;


                // Reset The Direction
                if (typeof directionsDisplay !== "undefined") {
                    directionsDisplay.setMap(null);

                    if (start_marker) start_marker.setMap(null);
                    if (end_marker) end_marker.setMap(null);
                }

                // Fade Google Maps Canvas
                $(canvas).fadeTo(300, 0.4);

                directionsService = new google.maps.DirectionsService();
                directionsDisplay = new google.maps.DirectionsRenderer({
                    suppressMarkers: true,
                });

                document.dispatchEvent(new CustomEvent("lsd_stats_action", {
                    detail: { action: "direction_request", listing: settings.direction.listing_id }
                }));
                directionsService.route(
                    {
                        origin: from,
                        destination: dest,
                        travelMode: google.maps.DirectionsTravelMode.DRIVING,
                    },
                    function (response, status) {
                        // No result or error
                        if (status !== google.maps.DirectionsStatus.OK || !response.routes || !response.routes.length)
                        {
                            listdom_notify($message, 'lsd-warning');

                            // Fade Google Maps Canvas back
                            $(canvas).fadeTo(300, 1);

                            return;
                        }

                        if (status === google.maps.DirectionsStatus.OK) {
                            directionsDisplay.setDirections(response);
                            directionsDisplay.setMap(map);

                            let leg = response.routes[0].legs[0];
                            start_marker = new google.maps.Marker({
                                position: leg.start_location,
                                map: map,
                                icon: settings.direction.start_marker,
                            });

                            end_marker = new google.maps.Marker({
                                position: leg.end_location,
                                map: map,
                                icon: settings.direction.end_marker,
                            });
                        }

                        // Fade Google Maps Canvas
                        $(canvas).fadeTo(300, 1);
                    }
                );

                // Show Reset Button
                $reset.removeClass("lsd-util-hide");
                $gpsWrapper.addClass("lsd-util-hide");
            });

            $reset.on("click", function () {
                $address.val("");
                $latitude.val("");
                $longitude.val("");

                // Reset The Direction
                if (
                    typeof directionsDisplay !== "undefined" &&
                    typeof start_marker !== "undefined" &&
                    typeof end_marker !== "undefined"
                ) {
                    directionsDisplay.setMap(null);
                    start_marker.setMap(null);
                    end_marker.setMap(null);
                }

                // Hide Reset Button and show GPS wrapper
                $reset.addClass("lsd-util-hide");
                $gpsWrapper.removeClass("lsd-util-hide");
            });

            $address.on("input", function() {
                if ($address.val()) {
                    $latitude.val("");
                    $longitude.val("");
                } else {
                    $reset.addClass("lsd-util-hide");
                    $gpsWrapper.removeClass("lsd-util-hide");
                }
            });

            $gps.on("click", function () {
                if (navigator.geolocation) {
                    navigator.geolocation.getCurrentPosition(function (position) {
                        let lat = position.coords.latitude;
                        let lng = position.coords.longitude;

                        $latitude.val(lat);
                        $longitude.val(lng);

                        // Create Geocoder instance
                        let geocoder = new google.maps.Geocoder();
                        let latlng = new google.maps.LatLng(lat, lng);

                        geocoder.geocode({ location: latlng }, function(results, status) {
                            if (status === google.maps.GeocoderStatus.OK) {
                                if (results[0]) $address.val(results[0].formatted_address);
                            }

                            $form.submit();
                        });
                    });
                }
            });
        }

        function gps() {
            let gpsWrapper = document.createElement("div");
            gpsWrapper.className = "lsd-gps";

            let gpsButton = document.createElement("button");
            gpsButton.style.backgroundColor = "rgb(255, 255, 255)";
            gpsButton.style.border = "none";
            gpsButton.style.outline = "none";
            gpsButton.style.width = "40px";
            gpsButton.style.height = "40px";
            gpsButton.style.borderRadius = "0";
            gpsButton.style.boxShadow = "rgba(0, 0, 0, 0.3) 0px 1px 4px -1px";
            gpsButton.style.cursor = "pointer";
            gpsButton.style.marginTop = "10px";
            gpsButton.style.marginRight = "10px";
            gpsButton.style.marginBottom = "10px";
            gpsButton.style.marginLeft = "10px";
            gpsButton.style.padding = "0px";
            gpsButton.title = "Your Location";
            gpsWrapper.appendChild(gpsButton);

            let gpsInner = document.createElement("div");
            gpsInner.style.margin = "0 auto";
            gpsInner.style.width = "18px";
            gpsInner.style.height = "18px";
            gpsInner.style.backgroundImage =
                "url(https://maps.gstatic.com/tactile/mylocation/mylocation-sprite-1x.png)";
            gpsInner.style.backgroundSize = "180px 18px";
            gpsInner.style.backgroundPosition = "0px 0px";
            gpsInner.style.backgroundRepeat = "no-repeat";
            gpsInner.id = "lsd_gps_button_inner" + settings.id;
            gpsButton.appendChild(gpsInner);

            google.maps.event.addListener(map, "dragstart", function () {
                $("#lsd_gps_button_inner" + settings.id).css(
                    "background-position",
                    "0px 0px"
                );
            });

            gpsButton.addEventListener("click", function () {
                let imgX = "0";
                let gpsAnimation = setInterval(function () {
                    if (imgX === "-18") imgX = "0";
                    else imgX = "-18";

                    $("#lsd_gps_button_inner" + settings.id).css(
                        "background-position",
                        imgX + "px 0px"
                    );
                }, 500);

                // Clear the Interval after 10 seconds
                setTimeout(function () {
                    if (gpsAnimation) {
                        clearInterval(gpsAnimation);
                        $("#lsd_gps_button_inner" + settings.id).css(
                            "background-position",
                            "0px 0px"
                        );
                    }
                }, 10000);

                if (navigator.geolocation) {
                    navigator.geolocation.getCurrentPosition(function (position) {
                        lsdSetDistanceReference({
                            source: "gps",
                            lat: position.coords.latitude,
                            lng: position.coords.longitude,
                        }, distanceReferenceScopes);

                        const previousCenter = map.getCenter();
                        const previousZoom = map.getZoom();
                        gpsMovePending = settings.mapsearch;

                        // Set the Map Center
                        map.setCenter(
                            new google.maps.LatLng(
                                position.coords.latitude,
                                position.coords.longitude
                            )
                        );

                        // Set the Zoom Level
                        if (map.getZoom() <= settings.gps_zoom.current)
                            map.setZoom(settings.gps_zoom.zl);

                        if (gpsMovePending && previousCenter && previousCenter.equals(map.getCenter()) && previousZoom === map.getZoom())
                            gpsMovePending = false;

                        if (!settings.mapsearch) lsdRefreshDistanceReference(settings.id, settings.id);
                        lsdSyncDistanceReference(settings.connected_shortcodes, settings.id);

                        clearInterval(gpsAnimation);
                        $("#lsd_gps_button_inner" + settings.id).css(
                            "background-position",
                            "-144px 0px"
                        );
                    });
                } else {
                    clearInterval(gpsAnimation);
                    $("#lsd_gps_button_inner" + settings.id).css(
                        "background-position",
                        "0px 0px"
                    );
                }
            });

            gpsWrapper.index = 1;
            map.controls[getMapControlPosition(settings.mapcontrols.gps)].push(
                gpsWrapper
            );
        }

        function autoGPS() {
            if (navigator.geolocation) {
                navigator.geolocation.getCurrentPosition(function (position) {
                    lsdSetDistanceReference({
                        source: "gps",
                        lat: position.coords.latitude,
                        lng: position.coords.longitude,
                    }, distanceReferenceScopes);

                    let GPSInterval = setInterval(function () {
                        if (!mapsearchFreez) {
                            const previousCenter = map.getCenter();
                            const previousZoom = map.getZoom();
                            gpsMovePending = settings.mapsearch;

                            // Set the Map Center
                            map.setCenter(
                                new google.maps.LatLng(
                                    position.coords.latitude,
                                    position.coords.longitude
                                )
                            );

                            // Set the Zoom Level
                            if (map.getZoom() <= settings.gps_zoom.current)
                                map.setZoom(settings.gps_zoom.zl);
                            if (gpsMovePending && previousCenter && previousCenter.equals(map.getCenter()) && previousZoom === map.getZoom())
                                gpsMovePending = false;

                            // Clear The Loop
                            clearInterval(GPSInterval);
                            if (!settings.mapsearch) lsdRefreshDistanceReference(settings.id, settings.id);
                            lsdSyncDistanceReference(settings.connected_shortcodes, settings.id);
                        }
                    }, 300);
                });
            }
        }

        let loadedOverlays = [];
        let drawing = false;

        function hasGoogleDrawing() {
            return (
                typeof google !== "undefined" &&
                typeof google.maps !== "undefined" &&
                typeof google.maps.drawing !== "undefined" &&
                typeof google.maps.drawing.DrawingManager === "function"
            );
        }

        function drawsearch() {
            if (!hasGoogleDrawing()) return;

            let drawManager;
            try {
                drawManager = new google.maps.drawing.DrawingManager({
                    drawingControl: true,
                    drawingControlOptions: {
                        position: getMapControlPosition(settings.mapcontrols.draw),
                        drawingModes: [
                            "polygon",
                            "circle",
                            "rectangle",
                        ],
                    },
                    polygonOptions: {
                        strokeColor: settings.stroke_color,
                        strokeOpacity: settings.stroke_opacity,
                        strokeWeight: settings.stroke_weight,
                        editable: true,
                        draggable: false,
                        fillColor: settings.fill_color,
                        fillOpacity: settings.fill_opacity,
                        clickable: false,
                    },
                    rectangleOptions: {
                        strokeColor: settings.stroke_color,
                        strokeOpacity: settings.stroke_opacity,
                        strokeWeight: settings.stroke_weight,
                        editable: true,
                        draggable: false,
                        fillColor: settings.fill_color,
                        fillOpacity: settings.fill_opacity,
                        clickable: false,
                    },
                    circleOptions: {
                        strokeColor: settings.stroke_color,
                        strokeOpacity: settings.stroke_opacity,
                        strokeWeight: settings.stroke_weight,
                        editable: true,
                        draggable: false,
                        fillColor: settings.fill_color,
                        fillOpacity: settings.fill_opacity,
                        clickable: false,
                    },
                    map: map,
                });
            } catch (error) {
                return;
            }

            google.maps.event.addListener(
                drawManager,
                "overlaycomplete",
                function (event) {
                    // Set Draw Flag
                    drawing = true;

                    // Reset Draw Tool
                    drawManager.setOptions({drawingMode: null});

                    // Delete Other Overlays
                    drawsearch_set_overlays(event.overlay);

                    // Set Overlay Listeners
                    drawsearch_set_overlay_listeners(event.type, event.overlay);

                    // Extend Bounds
                    drawsearch_extend_bounds(
                        event.type,
                        event.overlay,
                        function (type, overlay) {
                            // Do a Search
                            drawsearch_boundary(type, overlay);
                        }
                    );
                }
            );
        }

        function drawsearch_delete_overlays() {
            for (let i = 0; i < loadedOverlays.length; i++)
                loadedOverlays[i].setMap(null);
        }

        function drawsearch_set_overlays(overlay) {
            // Remove Existing Overlays
            drawsearch_delete_overlays();

            // Add New Overlay
            loadedOverlays = [];
            loadedOverlays.push(overlay);
        }

        function drawsearch_set_overlay_listeners(type, overlay) {
            // POLYGON
            if (type === "polygon") {
                overlay.getPaths().forEach(function (path) {
                    google.maps.event.addListener(path, "insert_at", function () {
                        // Set Draw Flag
                        drawing = true;

                        // Extend Bounds
                        drawsearch_extend_bounds(type, overlay, function (type, overlay) {
                            // Do a Search
                            drawsearch_boundary(type, overlay);
                        });
                    });

                    google.maps.event.addListener(path, "remove_at", function () {
                        // Set Draw Flag
                        drawing = true;

                        // Extend Bounds
                        drawsearch_extend_bounds(type, overlay, function (type, overlay) {
                            // Do a Search
                            drawsearch_boundary(type, overlay);
                        });
                    });

                    google.maps.event.addListener(path, "set_at", function () {
                        // Set Draw Flag
                        drawing = true;

                        // Extend Bounds
                        drawsearch_extend_bounds(type, overlay, function (type, overlay) {
                            // Do a Search
                            drawsearch_boundary(type, overlay);
                        });
                    });
                });
            }
            // Circle
            else if (type === "circle") {
                google.maps.event.addListener(overlay, "radius_changed", function () {
                    // Set Draw Flag
                    drawing = true;

                    // Extend Bounds
                    drawsearch_extend_bounds(type, overlay, function (type, overlay) {
                        // Do a Search
                        drawsearch_boundary(type, overlay);
                    });
                });

                google.maps.event.addListener(overlay, "center_changed", function () {
                    // Set Draw Flag
                    drawing = true;

                    // Extend Bounds
                    drawsearch_extend_bounds(type, overlay, function (type, overlay) {
                        // Do a Search
                        drawsearch_boundary(type, overlay);
                    });
                });
            }
            // Rectangle
            else if (type === "rectangle") {
                google.maps.event.addListener(overlay, "bounds_changed", function () {
                    // Set Draw Flag
                    drawing = true;

                    // Extend Bounds
                    drawsearch_extend_bounds(type, overlay, function (type, overlay) {
                        // Do a Search
                        drawsearch_boundary(type, overlay);
                    });
                });
            }
        }

        function drawsearch_extend_bounds(type, overlay, callback) {
            bounds = new google.maps.LatLngBounds();
            let mapsearch_freez = true;

            if (type === "polygon") {
                overlay.getPaths().forEach(function (path) {
                    let points = path.getArray();
                    for (let b in points) bounds.extend(points[b]);
                });
            } else if (type === "circle") {
                bounds.union(overlay.getBounds());
            } else if (type === "rectangle") {
                bounds.union(overlay.getBounds());
            }

            map.fitBounds(bounds);
            setTimeout(function () {
                mapsearch_freez = false;

                // Call Callback Function
                if (typeof callback === "function") callback(type, overlay);
            }, 500);
        }

        function drawsearch_boundary(type, overlay) {
            let request;

            if (type === "polygon") {
                let paths = [];

                overlay.getPaths().forEach(function (path) {
                    let points = path.getArray();
                    for (let b in points) {
                        paths.push(
                            new google.maps.LatLng(points[b].lat(), points[b].lng())
                        );
                    }
                });

                // Boundary Parameters
                request = "sf[shape]=polygon&sf[polygon]=" + paths.toString();
            } else if (type === "circle") {
                let radius = overlay.getRadius();
                let center = overlay.getCenter();

                let latitude = center.lat();
                let longitude = center.lng();

                // Boundary Parameters
                request =
                    "sf[shape]=circle&sf[circle_latitude]=" +
                    latitude +
                    "&sf[circle_longitude]=" +
                    longitude +
                    "&sf[circle_radius]=" +
                    radius;
            } else if (type === "rectangle") {
                // Calculating Bounds
                let bounds = overlay.getBounds();
                let ne = bounds.getNorthEast();
                let sw = bounds.getSouthWest();

                let lat_max = ne.lat();
                let lat_min = sw.lat();
                let lng_min = sw.lng();
                let lng_max = ne.lng();

                // Boundary Parameters
                request =
                    "sf[shape]=rectangle&sf[rect_min_latitude]=" +
                    lat_min +
                    "&sf[rect_max_latitude]=" +
                    lat_max +
                    "&sf[rect_min_longitude]=" +
                    lng_min +
                    "&sf[rect_max_longitude]=" +
                    lng_max;
            }

            // Send Search Request
            mapsearch_request(request);
        }

        let mapsearchFreez = true;
        let firstRun = true;

        function mapsearch() {
            let userMoved = false;
            let controlClicked = false;
            let controlTimer = null;
            let pendingInput = null;
            let touchInput = false;
            let touchTimer = null;
            let lastTouchStart = 0;
            let pendingTimer = null;
            let mapFullscreen = false;
            let fullscreenChanged = false;
            let fullscreenTimer = null;
            const container = map.getDiv();
            let lastWidth = container.clientWidth;
            let lastHeight = container.clientHeight;

            function expectMovement(type, delay) {
                pendingInput = type;
                if (pendingTimer) clearTimeout(pendingTimer);

                if (typeof delay === 'number') {
                    pendingTimer = setTimeout(function () {
                        pendingInput = null;
                        pendingTimer = null;
                    }, delay);
                }
            }

            function confirmMovement(type) {
                if (pendingInput !== type && !touchInput) return;

                pendingInput = null;
                touchInput = false;
                if (pendingTimer) clearTimeout(pendingTimer);
                pendingTimer = null;
                userMoved = true;
            }

            function keepTouchInput() {
                touchInput = true;
                if (touchTimer) clearTimeout(touchTimer);
                touchTimer = setTimeout(function () {
                    touchInput = false;
                    touchTimer = null;
                }, 500);
            }

            function checkFullscreen() {
                const element = document.fullscreenElement;
                const isFullscreen = !!element && (element.contains(container) || container.contains(element));
                if (isFullscreen === mapFullscreen) return;

                mapFullscreen = isFullscreen;
                fullscreenChanged = true;
                if (fullscreenTimer) clearTimeout(fullscreenTimer);
                fullscreenTimer = setTimeout(function () {
                    fullscreenChanged = false;
                    fullscreenTimer = null;
                }, 250);
            }

            function clearControlClick() {
                controlClicked = false;
                if (controlTimer) clearTimeout(controlTimer);
                controlTimer = null;
            }

            document.addEventListener('fullscreenchange', checkFullscreen);
            google.maps.event.addListener(map, "bounds_changed", function () {
                checkFullscreen();
                // Container resizing changes the visible bounds without a center or zoom event.
                const resized = container.clientWidth !== lastWidth || container.clientHeight !== lastHeight;
                lastWidth = container.clientWidth;
                lastHeight = container.clientHeight;
                if ((!fullscreenChanged && !resized) || firstRun) return;

                if (fullscreenTimer) clearTimeout(fullscreenTimer);
                fullscreenTimer = setTimeout(function () {
                    fullscreenChanged = false;
                    fullscreenTimer = null;
                    if (firstRun || mapsearchFreez) return;

                    userMoved = false;
                    drawsearch_delete_overlays();
                    mapsearch_boundary();
                }, 200);
            });

            google.maps.event.addListener(map, "dragstart", function () {
                userMoved = true;
            });

            if (settings.clustering && markerCluster) {
                google.maps.event.addListener(markerCluster, "clusterclick", function () {
                    if (markerCluster.isZoomOnClick()) userMoved = true;
                });
            }

            container.addEventListener('wheel', function () {
                if (settings.mousewheel_zoom) expectMovement('zoom', 250);
            }, true);
            container.addEventListener('dblclick', function () {
                expectMovement('zoom', 250);
            }, true);
            container.addEventListener('touchstart', function (event) {
                if (event.touches.length > 1) {
                    keepTouchInput();
                    lastTouchStart = 0;
                } else if (event.touches.length === 1) {
                    const now = Date.now();
                    if (lastTouchStart && now - lastTouchStart <= 300) keepTouchInput();
                    lastTouchStart = now;
                }
            }, true);
            container.addEventListener('touchmove', function (event) {
                if (event.touches.length === 1) keepTouchInput();
            }, true);
            container.addEventListener('touchend', function (event) {
                if (!event.touches.length && touchInput) keepTouchInput();
            }, true);
            container.addEventListener('touchcancel', function () {
                touchInput = false;
                lastTouchStart = 0;
                if (touchTimer) clearTimeout(touchTimer);
                touchTimer = null;
            }, true);
            container.addEventListener('keydown', function (event) {
                if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) expectMovement('pan', 250);
                else if (['+', '-', '='].includes(event.key)) expectMovement('zoom', 250);
            }, true);
            container.addEventListener('click', function (event) {
                const button = event.target.closest('gmp-internal-camera-control, .gmnoprint button, .gmnoprint [role="button"], .gm-control-active');
                clearControlClick();
                if (!button || button.closest('.gm-ui-hover-effect, .gm-style-iw')) return;

                controlClicked = true;
                controlTimer = setTimeout(clearControlClick, 250);
            }, true);

            google.maps.event.addListener(map, "zoom_changed", function () {
                if (controlClicked) {
                    userMoved = true;
                    clearControlClick();
                }
                confirmMovement('zoom');
            });
            google.maps.event.addListener(map, "center_changed", function () {
                if (controlClicked) {
                    userMoved = true;
                    clearControlClick();
                }
                confirmMovement('pan');
            });

            // Boundary Search
            google.maps.event.addListener(map, "idle", function () {
                /**
                 * Idle event triggered after drawing an overlay,
                 * so we're going to disable the map search
                 * because a draw search happened already!
                 */
                if (drawing) {
                    drawing = false;
                    mapsearchFreez = true;
                }

                const shouldSearch = !firstRun && (userMoved || gpsMovePending) && !mapsearchFreez;
                userMoved = false;
                gpsMovePending = false;

                if (shouldSearch) {
                    if (fullscreenTimer) clearTimeout(fullscreenTimer);
                    fullscreenTimer = null;
                    fullscreenChanged = false;
                    drawsearch_delete_overlays();
                    mapsearch_boundary();
                } else if (firstRun) {
                    // Release the Map Search
                    firstRun = false;
                    mapsearchFreez = false;
                }
            });
        }

        function mapsearch_boundary() {
            // Calculating Bounds
            let bounds = map.getBounds();
            let ne = bounds.getNorthEast();
            let sw = bounds.getSouthWest();

            let lat_max = ne.lat();
            let lat_min = sw.lat();
            let lng_min = sw.lng();
            let lng_max = ne.lng();

            // Min/Max values for Longitude
            if (lng_min > lng_max) {
                lng_min = -180;
                lng_max = 180;
            }

            // Min/Max values for Latitude
            if (lat_min > lat_max) {
                lat_max = 90;
                lat_min = -90;
            }

            // Trigger Event
            $("body").trigger("lsd-mapsearch", {
                ne: {
                    lat: lat_max,
                    lng: lng_max,
                },
                sw: {
                    lat: lat_min,
                    lng: lng_min,
                },
            });

            // Boundary Parameters
            let request =
                "sf[min_latitude]=" +
                lat_min +
                "&sf[max_latitude]=" +
                lat_max +
                "&sf[min_longitude]=" +
                lng_min +
                "&sf[max_longitude]=" +
                lng_max;
            mapsearch_request(request);
        }

        function mapsearch_request(request, clearKeys = []) {
            // Freez the Map Search
            mapsearchFreez = true;

            // Page Reset
            request += "&page=1";

            // View
            request +=
                "&view=" +
                (typeof $wrapper.data("view") === "undefined"
                    ? ""
                    : $wrapper.data("view"));

            // Push to History
            new ListdomPageHistory().push(
                "?" + request,
                lsdShouldUpdateAddressBar(settings.id),
                clearKeys,
                settings.id
            );

            // Loading Style
            $wrapper.fadeTo(200, 0.7);

            $.ajax({
                url: settings.ajax_url,
                data: "action=lsd_ajax_search&" + req.search(request, settings.args, clearKeys),
                dataType: "json",
                type: "post",
                success: function (response) {
                    // Don't Update Boundary
                    updateBounds = false;

                    // Reload Objects
                    reloadObjects(response.objects);

                    // Release the Map Search
                    setTimeout(function () {
                        mapsearchFreez = false;
                    }, 1000);

                    // Update Listings
                    const $skin = $("#lsd_skin" + settings.id);
                    lsdResetTimelineCarousel($skin);
                    $skin.find('.lsd-listing-wrapper').html(response.listings);

                    // Update Pagination
                    lsdUpdateNumericPagination($skin, response.pagination);

                    // Hide or Show Load More
                    if (response.count === 0 || response.total <= response.count)
                        $loadMoreWrapper.addClass("lsd-util-hide");
                    else if (response.total > response.count)
                        $loadMoreWrapper.removeClass("lsd-util-hide");

                    // Loading Style
                    $wrapper.fadeTo(200, 1);

                    // Update the Next Page
                    $("#lsd_skin" + settings.id).data('next-page', response.next_page);

                    // Search Success Event
                    response.shortcode = settings.id;
                    window.dispatchEvent(new CustomEvent('lsd-search-success', {
                        detail: response
                    }));

                    // Trigger
                    listdom_onload();

                    // Trigger Connected Shortcodes Sync
                    if (typeof settings.connected_shortcodes !== 'undefined') {
                        for (const i in settings.connected_shortcodes) {
                            const shortcode_id = settings.connected_shortcodes[i];
                            $('body').trigger('lsd-sync', {
                                id: shortcode_id,
                                request: request.replace(/(^|&)lsd_search_submit=1(?=&|$)/, ""),
                                clearKeys: clearKeys
                            });
                        }
                    }
                },
                error: function () {
                },
            });
        }

        function loadLayers(layers) {
            for (let i in layers) {
                // Layer Data
                let layer = layers[i];

                if (layer.type === "KML" && layer.geojson_url) {
                    $.getJSON(layer.geojson_url).done(function (geojson) {
                        const data = new google.maps.Data({ map: map });
                        data.addGeoJson({ type: 'FeatureCollection', features: geojson.features });
                        data.setStyle(function (feature) {
                            const style = $.extend({ visible: feature.getProperty('visible') !== false }, feature.getProperty('style') || {});
                            if (style.icon && geojson.images && geojson.images[style.icon]) style.icon = geojson.images[style.icon];
                            return style;
                        });

                        const infoWindow = new google.maps.InfoWindow();
                        function showKmlInfo(name, description, snippet, balloon, position) {
                            if (!name && !description && !snippet && !balloon) return;

                            const content = $('<div>');
                            if (balloon) content.html(balloon);
                            else {
                                if (name) content.append($('<strong>').text(name));
                                if (description) content.append($('<div>').html(description));
                                else if (snippet) content.append($('<div>').text(snippet));
                            }
                            infoWindow.setContent(content[0]);
                            infoWindow.setPosition(position);
                            infoWindow.open(map);
                        }

                        data.addListener('click', function (event) {
                            showKmlInfo(event.feature.getProperty('name'), event.feature.getProperty('description'), event.feature.getProperty('snippet'), event.feature.getProperty('balloon'), event.latLng);
                        });

                        (geojson.overlays || []).forEach(function (overlay) {
                            if (!overlay.visible) return;
                            const url = geojson.images && geojson.images[overlay.url] ? geojson.images[overlay.url] : overlay.url;
                            const image = new google.maps.GroundOverlay(url, overlay.bounds, {
                                map: map,
                                opacity: typeof overlay.opacity === 'number' ? overlay.opacity : 1,
                                clickable: !!(overlay.name || overlay.description || overlay.snippet || overlay.balloon)
                            });
                            if (overlay.name || overlay.description || overlay.snippet || overlay.balloon) image.addListener('click', function (event) {
                                showKmlInfo(overlay.name, overlay.description, overlay.snippet, overlay.balloon, event.latLng);
                            });
                        });

                        (geojson.screen_overlays || []).forEach(function (screen) {
                            if (!screen.visible) return;

                            const image = document.createElement('img');
                            image.alt = '';
                            image.style.display = 'block';
                            const element = document.createElement('div');
                            element.style.position = 'absolute';
                            element.style.pointerEvents = 'none';
                            element.style.zIndex = '10';
                            element.style.opacity = typeof screen.opacity === 'number' ? screen.opacity : 1;
                            element.appendChild(image);

                            function coordinate(value, units, extent) {
                                if (units === 'fraction') return value * extent;
                                if (units === 'insetPixels') return extent - value;
                                return value;
                            }

                            const view = new google.maps.OverlayView();
                            image.addEventListener('load', function () { view.draw(); });
                            view.onAdd = function () {
                                map.getDiv().appendChild(element);
                                if (image.complete) view.draw();
                            };
                            view.draw = function () {
                                if (!image.naturalWidth || !image.naturalHeight) return;
                                const mapDiv = map.getDiv();
                                const size = screen.size;
                                let width = size.x === -1 ? image.naturalWidth : coordinate(size.x, size.xunits, mapDiv.clientWidth);
                                let height = size.y === -1 ? image.naturalHeight : coordinate(size.y, size.yunits, mapDiv.clientHeight);
                                if (size.x === 0) width = height * image.naturalWidth / image.naturalHeight;
                                if (size.y === 0) height = width * image.naturalHeight / image.naturalWidth;
                                image.style.width = width + 'px';
                                image.style.height = height + 'px';

                                const imageX = coordinate(screen.overlayXY.x, screen.overlayXY.xunits, width);
                                const imageY = height - coordinate(screen.overlayXY.y, screen.overlayXY.yunits, height);
                                const screenX = coordinate(screen.screenXY.x, screen.screenXY.xunits, mapDiv.clientWidth);
                                const screenY = mapDiv.clientHeight - coordinate(screen.screenXY.y, screen.screenXY.yunits, mapDiv.clientHeight);
                                element.style.left = screenX - imageX + 'px';
                                element.style.top = screenY - imageY + 'px';
                                element.style.transformOrigin = coordinate(screen.rotationXY.x, screen.rotationXY.xunits, width) + 'px ' + (height - coordinate(screen.rotationXY.y, screen.rotationXY.yunits, height)) + 'px';
                                element.style.transform = 'rotate(' + -screen.rotation + 'deg)';
                            };
                            view.onRemove = function () {
                                element.remove();
                            };
                            view.setMap(map);
                            image.src = geojson.images && geojson.images[screen.url] ? geojson.images[screen.url] : screen.url;
                        });
                    }).fail(function (xhr) {
                        console.error('Unable to load KML layer', layer.src, xhr.status);
                    });
                } else if (layer.type === "KML" && typeof google.maps.KmlLayer === "function") {
                    // Older KML add-ons only provide src. Keep their layers working where supported.
                    new google.maps.KmlLayer(layer.src, {
                        map: map,
                        preserveViewport: true,
                    });
                } else if (layer.type === "GPX") {
                    $.ajax({
                        type: "GET",
                        url: layer.src,
                        dataType: "XML",
                        success: function (xml) {
                            let points = [];
                            $(xml)
                            .find("trkpt")
                            .each(function () {
                                let lat = $(this).attr("lat");
                                let lon = $(this).attr("lon");
                                let p = new google.maps.LatLng(lat, lon);

                                points.push(p);
                            });

                            let poly = new google.maps.Polyline({
                                path: points,
                                strokeOpacity: settings.stroke_opacity,
                                strokeColor: settings.stroke_color,
                                strokeWeight: settings.stroke_weight,
                            });

                            poly.setMap(map);
                        },
                    });
                }
            }
        }

        return {
            id: settings.id,
            element: DOM,
            load: function (objects) {
                // Freez the Map Search
                mapsearchFreez = true;

                reloadObjects(objects);

                // Release the Map Search
                setTimeout(function () {
                    mapsearchFreez = false;
                }, 1000);
            },
            openListing: function (listingId) {
                const object = loadedObjectsById[String(listingId)];
                if (!object) return false;

                return openListingInfowindow(object);
            },
        };
    };
})(jQuery);

// Listdom SEARCH FORM PLUGIN
(function ($) {
    $.fn.listdomSearchForm = function (options) {
        return this.each(function () {
        // Default Options
        let settings = $.extend(
            {
                // These are the defaults.
                id: 0,
                shortcode: "",
                ajax: 0,
                sf: {},
                connected_shortcodes: [],
                select2: {},
                nonce: ""
            },
            options
        );

        let $container = $(this);
        let $form = $container.find("form:visible").first();
        let autoSearchTimer = null;
        let lastTrackedRequest = null;
        const distanceReferenceScopes = lsdResolveDistanceReferenceScopes(settings.shortcode, settings.connected_shortcodes);
        lsdHydrateDistanceReferenceFromQuery(window.location.search, distanceReferenceScopes, true);

        const isCompareModal = $container.closest('.lsdaddcmp-add-modal').length > 0;
        if (isCompareModal && !parseInt(settings.ajax, 10)) settings.ajax = 1;

        setListeners();

        function setListeners() {
            const isiOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

            const bindSearchInputClearButtons = function () {
                const toggleClearButton = function ($input) {
                    const inputId = $input.attr('id');
                    if (!inputId) return;

                    const hasValue = (($input.val() || '').toString().trim() !== '');
                    $form.find(`.lsd-search-input-clear[data-for="${inputId}"]`).toggleClass('lsd-util-hide', !hasValue);
                };

                $form.find('.lsd-search-input-clear').off('click.lsdSearchClear').on('click.lsdSearchClear', function (e) {
                    e.preventDefault();

                    const inputId = ($(this).data('for') || '').toString();
                    if (!inputId) return;

                    const $input = $form.find(`#${inputId}`);
                    if (!$input.length) return;

                    const input = $input.get(0);

                    if (input && input._flatpickr)
                    {
                        const instance = input._flatpickr;

                        instance.clear();
                        instance.close();

                        input.value = '';
                        if (instance.altInput) instance.altInput.value = '';

                        $(input).trigger('input').trigger('change');
                    }
                    else
                    {
                        $input.val('').trigger('change').trigger('input').focus();
                    }
                });

                $form.find('.lsd-search-input-clear-wrap input').off('input.lsdSearchClear change.lsdSearchClear').on('input.lsdSearchClear change.lsdSearchClear', function () {
                    toggleClearButton($(this));
                }).each(function () {
                    toggleClearButton($(this));
                });
            };

            const setNativeSelectState = function ($select) {
                if ($select.prop('multiple')) return;

                const value = $select.val();
                const isEmpty = Array.isArray(value) ? value.filter(Boolean).length === 0 : !value;

                $select.toggleClass('lsd-native-select-empty', isEmpty);
            };

                const initEnhancedSearchSelect = function () {
                    const $select = $(this);

                    $select.off('.lsdNativeSelectFallback');

                    if (isiOS) {
                        if ($select.data('select2')) $select.select2('destroy');

                        if ($select.prop('multiple')) {
                            initMultipleSelect($select);
                            return;
                        }

                        $select.addClass('lsd-native-select-fallback');
                        setNativeSelectState($select);
                        $select.on('change.lsdNativeSelectFallback', function () {
                            setNativeSelectState($(this));
                        });
                        return;
                    }

                    $select.removeClass('lsd-native-select-fallback lsd-native-select-empty');

                    if ($select.data('select2')) $select.select2('destroy');

                    $select.select2({
                        dropdownParent: $select.closest('.lsd-modal, .lsd-search'),
                        allowClear: true,
                        placeholder: $select.attr('placeholder'),
                        minimumResultsForSearch: 0,
                        shouldFocusInput: () => false,
                        "language": {
                            "noResults": () => settings.select2.noResults
                        },
                    });
                };

                const initMultipleSelect = function ($select) {
                    if ($select.data('lsdSearchMultiple')) return;

                    const select = $select.get(0);
                    const labels = $select.data('count-labels');
                    // Addon fields without Listdom's translated counts keep their existing control.
                    if (!Array.isArray(labels)) return;

                    const id = select.id + '_multiple';
                    const $labels = $(select.labels);
                    const title = $select.attr('aria-label') || $labels.text().trim() || $select.attr('placeholder') || '';
                    const $wrapper = $('<div>', {class: 'lsd-search-multiple'});
                    const $toggle = $('<button>', {
                        type: 'button', id: id, class: 'lsd-search-multiple-toggle',
                        'aria-expanded': 'false', 'aria-controls': id + '_options',
                        'aria-describedby': $select.attr('aria-describedby')
                    });
                    const $count = $('<span>', {'aria-live': 'polite', 'aria-atomic': 'true'}).appendTo($toggle);
                    $toggle.append('<i class="fas fa-angle-down" aria-hidden="true"></i>');
                    const $panel = $('<div>', {
                        id: id + '_options', class: 'lsd-search-multiple-panel',
                        role: 'group', 'aria-label': title, hidden: true
                    });
                    const $options = $('<div>', {class: 'lsd-search-multiple-options'});
                    const $clear = $('<button>', {type: 'button', text: lsd.i18n_clear_selection});
                    const $done = $('<button>', {type: 'button', text: lsd.i18n_done});

                    const close = function () {
                        $panel.prop('hidden', true);
                        $toggle.attr('aria-expanded', 'false');
                    };

                    // Checkboxes have no names: only the original select participates in submission.
                    $select.find('option').each(function () {
                        const option = this;
                        const group = option.parentElement;
                        const text = group.tagName === 'OPTGROUP' ? group.label + ': ' + option.text : option.text;
                        const $option = $('<label>', {class: 'lsd-search-checkbox-label lsd-search-multiple-option'});
                        $('<input>', {type: 'checkbox'}).data('option', option).appendTo($option);
                        $('<span>').text(text).appendTo($option);
                        $options.append($option);
                    });

                    const sync = function () {
                        const count = select.selectedOptions.length;
                        $count.text(labels[count]);
                        $toggle.prop('disabled', select.disabled).attr('aria-label', title + ': ' + labels[count]);
                        $clear.prop('disabled', select.disabled || count === 0);
                        $options.find('input').each(function () {
                            const option = $(this).data('option');
                            $(this).prop('checked', option.selected).prop('disabled', select.disabled || $(option).is(':disabled'));
                        });
                        if (select.disabled) close();
                    };

                    if ($select.attr('data-enhanced') === '1') {
                        const $search = $('<input>', {
                            type: 'search', placeholder: lsd.i18n_search_options, 'aria-label': lsd.i18n_search_options
                        });
                        $search.on('input', function () {
                            const term = this.value.toLocaleLowerCase();
                            $options.children().each(function () {
                                $(this).prop('hidden', !$(this).text().toLocaleLowerCase().includes(term));
                            });
                        }).on('change', function (event) {
                            event.stopPropagation();
                        }).on('keydown', function (event) {
                            if (event.key === 'Enter') event.preventDefault();
                        });
                        $panel.append($search);
                    }

                    $panel.append($options, $('<div>', {class: 'lsd-search-multiple-actions'}).append($clear, $done));
                    $wrapper.append($toggle, $panel).insertAfter($select);
                    $select.addClass('lsd-search-multiple-select').prop('hidden', true).data('lsdSearchMultiple', close);
                    $labels.attr('for', id);

                    $toggle.on('click', function () {
                        const open = $panel.prop('hidden');
                        $panel.prop('hidden', !open);
                        $toggle.attr('aria-expanded', String(open));
                        if (open) {
                            sync();
                            $toggle.trigger('focus');
                        }
                    });
                    $options.on('change', 'input', function (event) {
                        event.stopPropagation();
                        $(this).data('option').selected = this.checked;
                        $select.trigger('change');
                    });
                    $clear.on('click', function () {
                        $select.val([]).trigger('change');
                        $done.trigger('focus');
                    });
                    $done.on('click', function () {
                        close();
                        $toggle.trigger('focus');
                    });
                    $wrapper.on('keydown', function (event) {
                        if (event.key === 'Escape') {
                            event.preventDefault();
                            event.stopPropagation();
                            close();
                            $toggle.trigger('focus');
                        }
                    });
                    $select.on('change.lsdSearchMultiple', sync);
                    $select.closest('form').on('reset.lsdSearchMultiple', function () {
                        close();
                        $panel.find('input[type="search"]').val('').trigger('input');
                        // Native reset applies defaultSelected after the reset event.
                        setTimeout(sync, 0);
                    }).on('submit.lsdSearchMultiple', close);
                    sync();
                };

                $container.find('select[data-enhanced=1]').each(initEnhancedSearchSelect);
                if (isiOS) {
                    $container.find('select[multiple][data-enhanced=0]').each(function () {
                        initMultipleSelect($(this));
                    });
                    $(document).off('click.lsdSearchMultiple focusin.lsdSearchMultiple').on('click.lsdSearchMultiple focusin.lsdSearchMultiple', function (event) {
                        $('.lsd-search-multiple-select').each(function () {
                            if (!$(this).next('.lsd-search-multiple').get(0).contains(event.target)) $(this).data('lsdSearchMultiple')();
                        });
                    });
                }

            initRadiusFields();
            bindSearchInputClearButtons();

            const refreshSearchButtonFields = function ($scope) {
                $scope.find('.lsd-search-button-option').each(function () {
                    const $option = $(this);
                    const $input = $option.find('.lsd-search-button-input');

                    $option.toggleClass('lsd-search-button-selected', $input.is(':checked'));
                });
            };

            refreshSearchButtonFields($form);

            $form
            .off('pointerdown.lsdSearchButtons mousedown.lsdSearchButtons', '.lsd-search-button-option')
            .on('pointerdown.lsdSearchButtons mousedown.lsdSearchButtons', '.lsd-search-button-option', function () {
                const $option = $(this);
                const $input = $option.find('.lsd-search-button-input[type="radio"]');

                if (!$input.length) return;

                $input.data('lsdWasChecked', $input.is(':checked'));
            })

            .off('click.lsdSearchButtonsToggle', '.lsd-search-button-option')
            .on('click.lsdSearchButtonsToggle', '.lsd-search-button-option', function (event) {
                const $option = $(this);
                const $input = $option.find('.lsd-search-button-input[type="radio"]');

                if (!$input.length) return;

                if ($input.data('lsdWasChecked') === true) {
                    event.preventDefault();
                    event.stopPropagation();

                    const name = $input.attr('name');

                    $input
                    .prop('checked', false)
                    .data('lsdWasChecked', false)
                    .trigger('change');

                    // Reset the state for the whole radio group
                    if (name) {
                        $form
                        .find('.lsd-search-button-input[type="radio"][name="' + name + '"]')
                        .not($input)
                        .data('lsdWasChecked', false);
                    }

                    return false;
                }
            })

            .off('change.lsdSearchButtons', '.lsd-search-button-input')
            .on('change.lsdSearchButtons', '.lsd-search-button-input', function () {
                const $input = $(this);
                const $wrapper = $input.closest('.lsd-search-method-buttons');

                refreshSearchButtonFields($wrapper);
            });

            // More Options
            $container
            .find($(".lsd-search-row-more-options"))
            .off("click")
            .on("click", function () {
                const $toggle = $(this);
                const type = $(this).data('type');
                const width = $(this).data('width');
                const target = $(this).data('for');
                const $button = $toggle.children('.lsd-search-more-options');

                // Popup
                if (type === 'popup')
                {
                    const popupId = $toggle.attr('data-popup-id');
                    let $wrapper = popupId ? $("#" + popupId) : $();

                    if (!$wrapper.length)
                    {
                        const $search = $toggle.closest(".lsd-search");
                        const $device = $toggle.closest($container).find($(target)).first();
                        const $more = $device.find($(".lsd-search-included-in-more")).first();

                        if ($more.length)
                        {
                            const uniqueId = "lsd-search-popup-" + Date.now() + "-" + Math.floor(Math.random() * 1000);
                            const searchClasses = ($search.attr("class") || "").trim();
                            const $popupWrapper = $("<div>", {id: uniqueId})
                                .addClass("lsd-popup-wrapper lsd-modal lsd-search-modal");

                            if (searchClasses) $popupWrapper.addClass(searchClasses);

                            $popupWrapper.append($("<div>").addClass("lsd-modal-content"));

                            $more.wrapAll($popupWrapper);

                            $wrapper = $("#" + uniqueId);
                            $toggle.attr("data-popup-id", uniqueId);

                            $wrapper.find(".lsd-modal-content")
                                .css("width", width + "vw")
                                .prepend('<a href="#" class="lsd-modal-close">&times;</a>');

                            $wrapper.find('select[data-enhanced=1]').each(initEnhancedSearchSelect);
                            if (typeof window.lsdInitFlatpickr === 'function') window.lsdInitFlatpickr($wrapper);

                            $more.fadeIn();
                        }
                    }

                    if ($wrapper.length)
                    {
                        $wrapper
                            .off('listdom:modal:closed.lsdSearchMore')
                            .on('listdom:modal:closed.lsdSearchMore', function ()
                            {
                                $button.attr('aria-expanded', 'false');
                            });

                        if (typeof ListdomModal !== 'undefined') ListdomModal.open($wrapper);
                        else $wrapper.fadeIn();
                        $button.attr('aria-expanded', 'true');
                    }
                }
                // Slide
                else
                {
                    if ($button.children('i').hasClass('fa-plus'))
                    {
                        $button.children('i')
                            .removeClass("fa-plus")
                            .addClass("fa-minus");
                        $button.attr('aria-expanded', 'true');
                    }
                    else
                    {
                        $button.children('i')
                            .removeClass("fa-minus")
                            .addClass("fa-plus");
                        $button.attr('aria-expanded', 'false');
                    }

                    $(this)
                        .parent()
                        .children()
                        .next(".lsd-search-included-in-more")
                        .slideToggle();
                }
            });

            // True False
            $container.find($('.lsd-true-false-search')).each(function () {
                let checkbox = $(this).find('.lsd-search-checkbox-input');

                toggleHiddenInputs($(this));

                $(document).on("change", checkbox, function () {
                    toggleHiddenInputs($(this));
                });
            });

            // Range Slider
            $container.find('.lsd-range-slider-search').each(function () {
                let rangeSlider = this;
                let $rangeSlider = $(rangeSlider);

                let dataMin = parseFloat($rangeSlider.data("min"));
                let dataMax = parseFloat($rangeSlider.data("max"));
                let dataDefault = $rangeSlider.data("default") !== '' ? parseFloat($rangeSlider.data("default")) : dataMin;
                let dataMaxDefault = $rangeSlider.data("max-default") !== '' ? parseFloat($rangeSlider.data("max-default")) : dataMax;
                let dataStep = parseFloat($rangeSlider.data("step"));

                let rangeInputMin = $rangeSlider.parent().find('.lsd-range-min-value');
                let rangeInputMax = $rangeSlider.parent().find('.lsd-range-max-value');
                let minDisplay = $rangeSlider.parent().find('.lsd-range-min');
                let maxDisplay = $rangeSlider.parent().find('.lsd-range-max');

                noUiSlider.create(rangeSlider, {
                    start: [dataDefault, dataMaxDefault],
                    connect: true,
                    step: dataStep,
                    range: {
                        'min': dataMin,
                        'max': dataMax
                    },
                    format: {
                        to: value => parseFloat(value).toFixed(0),
                        from: value => parseFloat(value)
                    }
                });

                rangeSlider.noUiSlider.on('update', function (values) {
                    let min = values[0];
                    let max = values[1];

                    minDisplay.text(min);
                    maxDisplay.text(max);
                });

                rangeSlider.noUiSlider.on('change', function (values) {
                    rangeInputMin.val(values[0]).trigger('change');
                    rangeInputMax.val(values[1]).trigger('change');
                });
            });

            // Hierarchical Dropdowns
            $container.find($(".lsd-hierarchical-dropdowns")).each(function () {
                let $wrapper = $(this);
                let id = $wrapper.data("id");
                let name = $wrapper.data("name");
                let taxonomy = $wrapper.data("for");
                let hide_empty = $wrapper.data("hide-empty");
                let max_levels = $wrapper.data("max-levels");
                let show_count = $wrapper.data("show-count");
                let level_status = $wrapper.data("level-status");

                $wrapper.find("select, .select2").each(function () {
                    let $dropdown = $(this);

                    // Add loading spinner to each select dropdown
                    let $loadingSpinner = $('<div class="lsd-loading-spinner lsd-util-hide"><i class="fas fa-spinner fa-spin"></i></div>');

                    if ($dropdown.data('select2')) $dropdown.next('.select2-container').after($loadingSpinner);
                    else $dropdown.after($loadingSpinner);

                    $dropdown.on("change select2:clear", function () {
                        let value = $dropdown.val();
                        let level = parseInt($dropdown.data("level"));

                        if (level > 1 && !value) $dropdown.attr("name", "");
                        else $dropdown.attr("name", name);

                        for (let l = level + 1; l <= max_levels; l++) {
                            let $next = $wrapper.find("#" + id + "_" + l);
                            if ($next.length) {
                                $next.val("");
                                $next.hide().trigger("change");
                                $next.find("option").remove();
                            }
                        }

                        // Already Max Level
                        if (level >= max_levels) return;

                        // Next Level Doesn't Exist
                        if (!$wrapper.has("#" + id + "_" + (level + 1))) return;

                        // Next Level Dropdown
                        let $next_level = $wrapper.find("#" + id + "_" + (level + 1));

                        // Set No Value
                        $next_level.val("");
                        $next_level.hide().trigger("change");

                        if (value) {
                            // Remove All Options
                            $next_level.find($("option")).remove();
                            $loadingSpinner.removeClass('lsd-util-hide');

                            $.ajax({
                                url: settings.ajax_url,
                                data:
                                    "action=lsd_hierarchical_terms&taxonomy=" +
                                    taxonomy +
                                    "&parent=" +
                                    value +
                                    "&hide_empty=" +
                                    hide_empty +
                                    "&show_count=" +
                                    show_count +
                                    "&_wpnonce=" +
                                    settings.nonce,
                                dataType: "json",
                                type: "post",
                                success: function (response) {
                                    let options =
                                        '<option value="">' +
                                        $dropdown.nextAll("select").first().attr("placeholder") +
                                        "</option>";
                                    response.items.forEach(function (item) {
                                        options +=
                                            '<option class="lsd-option lsd-parent-' +
                                            item.parent +
                                            '" value="' +
                                            item.id +
                                            '">' +
                                            item.name +
                                            "</option>";
                                    });

                                    // Add Options
                                    $next_level.html(options);

                                    // Show Dropdown
                                    if (response.found) {
                                        $next_level.show();

                                        if ($next_level.data('select2')) $next_level.next('.select2-container').show();
                                    }
                                    // Hide Dropdown
                                    else {
                                        $next_level.show();
                                        $next_level.empty();
                                        $next_level.append('<option value="">No Results</option>');

                                        if ($next_level.data('select2')) $next_level.next('.select2-container').show();
                                    }

                                    // Trigger
                                    $next_level.trigger("change");

                                    // Hide the loading spinner when the AJAX request finishes
                                    $loadingSpinner.addClass('lsd-util-hide');
                                },
                                error: function () {
                                },
                            });
                        }
                    });
                });

                // Trigger on Load
                $wrapper.find("select").each(function () {
                    let $dropdown = $(this);

                    let value = $dropdown.val();
                    let level = parseInt($dropdown.data("level"));

                    if (level >= 2) {
                        $dropdown.empty();
                        $dropdown.append('<option value="">No Results</option>');
                    }

                    // Check if the level status is 0, and set visibility accordingly
                    if (level_status === 'all') return;

                    // Skip First Level
                    if (level === 1) return;

                    if (!value) $dropdown.attr("name", "");
                    else $dropdown.attr("name", name);

                    // Previous Level Dropdown
                    let $prev_level = $wrapper.find("#" + id + "_" + (level - 1));
                    let prev_value = $prev_level.val();

                    // Show Dropdown
                    let hasValidOptions = $dropdown.find("option.lsd-parent-" + prev_value).length > 0;

                    if (hasValidOptions) {
                        $dropdown.show();

                        if ($dropdown.data('select2')) {
                            $dropdown.next('.select2-container').show();
                            $dropdown.trigger('change.select2');
                        } else if ($dropdown.hasClass("use-select2")) {
                            $dropdown.select2({dropdownParent: $dropdown.closest('.lsd-modal, .lsd-search')});
                        }
                    } else {
                        $dropdown.hide();

                        // Hide the Select2 container if it's active
                        if ($dropdown.data('select2')) {
                            $dropdown.next('.select2-container').hide();
                        }
                    }
                });
            });

            // Attach Clear All button handler
            $form.on("click", ".lsd-search-clear-all", function (e) {
                e.preventDefault();
                lsdClearDistanceReference(distanceReferenceScopes);

                // Clear inputs
                $form.find("input[type=text], input[type=search], input[type=email], input[type=url], input[type=tel], input[type=number], input[type=date], input[type=time], input[type=datetime-local]").val("").trigger("input");
                $form.find('input[type=hidden]:not([data-lsd-persistent="1"])').val("");

                // Clear checkboxes and radios
                $form.find("input[type=checkbox], input[type=radio]").prop("checked", false);
                refreshSearchButtonFields($form);

                // Reset Select2
                $form.find("select").each(function () {
                    $(this).val('').trigger('change');
                });

                // Reset noUiSlider range sliders
                $form.find('.lsd-range-slider-search').each(function () {
                    const $slider = $(this)[0];
                    const $el = $(this);
                    const defaultMin = $el.data("default") !== '' ? parseFloat($el.data("default")) : parseFloat($el.data("min"));
                    const defaultMax = $el.data("max-default") !== '' ? parseFloat($el.data("max-default")) : parseFloat($el.data("max"));

                    if ($slider.noUiSlider) {
                        $slider.noUiSlider.set([defaultMin, defaultMax]);
                    }

                    // Clear hidden inputs for range
                    $el.parent().find('.lsd-range-min-value, .lsd-range-max-value').val('');
                });

                // Reset hierarchical dropdowns
                $form.find('.lsd-hierarchical-dropdowns select').each(function () {
                    $(this).val('').trigger('change');
                });

                // Reset hidden inputs on true/false checkboxes
                $form.find(".lsd-true-false-search").each(function () {
                    const $checkbox = $(this).find(".lsd-search-checkbox-input");
                    const $input = $(this).find(".lsd-search-checkbox-hidden");

                    $checkbox.prop("checked", false).val(0);
                    $input.prop("disabled", false);
                });

                if (settings.ajax) {
                    if (settings.ajax === 2) queueAutoSearch($form);
                    else search();
                } else {
                    $form.trigger("submit");
                }
            });

            // AJAX
            if (
                (settings.ajax && settings.shortcode)
                || (typeof settings.connected_shortcodes !== 'undefined' && settings.connected_shortcodes.length)
            ) {
                ajax();
            }
        }

        function getManagedQueryKeys($activeForm = $form) {
            let keys = ['page', 'paged', ...lsdDistanceReferenceKeys];

            $activeForm.find(':input[name]').each(function () {
                let name = $(this).attr('name');
                if (typeof name === 'string' && name.length) keys.push(name);
            });

            return [...new Set(keys)];
        }

        function initRadiusFields() {
            const $fields = $container.find('.lsd-radius-search-field');
            if (!$fields.length) return;

            const getRadiusDropdownController = function ($field, $address) {
                const $popup = $field.find('.lsd-radius-search-address-popup').first();
                const loadingText =
                    ($popup.length && $popup.data('loading-text')) || '';

                if (typeof window.lsdGetAddressDropdownController === 'function') {
                    const controller = window.lsdGetAddressDropdownController($field, {
                        dropdown: $popup,
                        trigger: $address,
                        storeKey: 'lsdRadiusDropdownController',
                        dropdownOptions: { loadingText: loadingText },
                    });

                    if (controller) return controller;
                }

                return {
                    $element: $popup,
                    reset: function () { },
                    populate: function () { },
                    markSelected: function () { },
                    isUpdating: function () { return false; },
                    selectItem: function () { },
                    hide: function () { },
                    showLoading: function () { },
                    show: function () { },
                };
            };

            const getGeocoder = (function () {
                let geocoder = null;
                return function () {
                    if (geocoder) return geocoder;
                    if (
                        typeof google === 'undefined' ||
                        typeof google.maps === 'undefined' ||
                        typeof google.maps.Geocoder !== 'function'
                    ) return null;

                    geocoder = new google.maps.Geocoder();
                    return geocoder;
                };
            })();

            const extractLatLng = function (location) {
                if (!location) return { latitude: '', longitude: '' };

                const latFn = typeof location.lat === 'function' ? location.lat : null;
                const lngFn = typeof location.lng === 'function' ? location.lng : null;

                return {
                    latitude: latFn ? latFn.call(location) : location.lat || '',
                    longitude: lngFn ? lngFn.call(location) : location.lng || ''
                };
            };

            const resolveAddressFromCoordinates = function (lat, lng, provider, callback) {
                const latNum = parseFloat(lat);
                const lngNum = parseFloat(lng);

                if (isNaN(latNum) || isNaN(lngNum)) {
                    callback('');
                    return;
                }

                const fallback = function () {
                    jQuery
                    .getJSON('https://nominatim.openstreetmap.org/reverse', {
                        format: 'json',
                        lat: latNum,
                        lon: lngNum
                    })
                    .done(function (data) {
                        const formatted =
                            (data && data.display_name) ||
                            (data && data.address && data.address.road) ||
                            '';
                        callback(formatted || '');
                    })
                    .fail(function () { callback(''); });
                };

                if (provider === 'googlemap') {
                    const geocoder = getGeocoder();
                    if (geocoder) {
                        geocoder.geocode({ location: { lat: latNum, lng: lngNum } }, function (results, status) {
                            if (status === 'OK' && results && results.length) {
                                const result = results[0];
                                const formatted =
                                    result.formatted_address ||
                                    result.formattedAddress ||
                                    (result.name ? result.name : '');
                                callback(formatted);
                                return;
                            }
                            fallback();
                        });
                        return;
                    }
                }

                fallback();
            };

            const resolveCoordinatesFromAddress = function (address, provider, callback) {
                if (!address) {
                    callback(null);
                    return;
                }

                const fallback = function () {
                    jQuery
                    .getJSON('https://nominatim.openstreetmap.org/search', {
                        format: 'json',
                        limit: 1,
                        q: address
                    })
                    .done(function (data) {
                        if (Array.isArray(data) && data.length) {
                            const item = data[0];
                            callback({
                                latitude: item.lat || '',
                                longitude: item.lon || '',
                                formatted: item.display_name || address
                            });
                            return;
                        }
                        callback(null);
                    })
                    .fail(function () { callback(null); });
                };

                if (provider === 'googlemap') {
                    const geocoder = getGeocoder();
                    if (geocoder) {
                        geocoder.geocode({ address: address }, function (results, status) {
                            if (status === 'OK' && results && results.length) {
                                const result = results[0];
                                const coordinates = extractLatLng(result.geometry && result.geometry.location);
                                const formatted =
                                    result.formatted_address ||
                                    result.formattedAddress ||
                                    (result.name ? result.name : address);

                                callback({
                                    latitude: coordinates.latitude,
                                    longitude: coordinates.longitude,
                                    formatted: formatted
                                });
                                return;
                            }
                            fallback();
                        });
                        return;
                    }
                }

                fallback();
            };

            // ───────────────────────────────────────────────
            // Attach these helpers globally to reuse in setupRadiusAutocomplete
            // ───────────────────────────────────────────────
            window.lsdRadiusShared = {
                getRadiusDropdownController,
                extractLatLng,
                getGeocoder,
                resolveAddressFromCoordinates,
                resolveCoordinatesFromAddress,
            };

            // Initialize core field logic
            $fields.each(function () {
                const $field = $(this);
                const $address = $field.find('.lsd-radius-search-address');
                const $latitude = $field.find('.lsd-radius-search-latitude');
                const $longitude = $field.find('.lsd-radius-search-longitude');
                const $locate = $field.find('.lsd-radius-search-locate');

                if (!$address.length) return;

                const autocompleteEnabled = !!$address.data('autocomplete');

                const dropdown = getRadiusDropdownController($field, $address);
                dropdown.markSelected($address.val(), { lat: $latitude.val(), lon: $longitude.val() });

                const rawProvider = ($address.data('map-provider') || '').toString().toLowerCase();
                const provider = rawProvider === 'googlemap' ? 'googlemap' : 'leaflet';

                $field.data('lsd-map-provider', provider);
                const gpsLabel = $address.data('gps-label');
                const messages = {
                    unsupported: $locate.data('error-unsupported'),
                    denied: $locate.data('error-denied'),
                    failed: $locate.data('error-failed')
                };

                let googleServices = null;
                let googlePredictionRequest = null;
                let googlePlacesElement = null;
                let applyGooglePlace = null;

                const initialAddress = ($address.val() || '').toString().trim();
                if (initialAddress && !$latitude.val() && !$longitude.val()) {
                    resolveCoordinatesFromAddress(initialAddress, provider, function (result) {
                        if (!result || !lsdHasDistanceCoordinate(result.latitude) || !lsdHasDistanceCoordinate(result.longitude)) return;

                        $latitude.val(result.latitude);
                        $longitude.val(result.longitude);
                        $address.data('lsd-autocomplete-selected', true);

                        if (autocompleteEnabled)
                        {
                            const formatted = result.formatted || initialAddress;
                            if (formatted) $address.val(formatted);
                        }

                        dropdown.markSelected($address.val(), {
                            lat: result.latitude,
                            lon: result.longitude
                        });
                    });
                }

                const ensureGoogleServices = function () {
                    if (typeof window.lsdAddressAutocompleteSources === 'undefined') return null;

                    if (!googlePlacesElement) googlePlacesElement = document.createElement('div');

                    googleServices = window.lsdAddressAutocompleteSources.ensureGoogleServices({
                        services: googleServices || {},
                        placesElement: googlePlacesElement
                    }) || googleServices;

                    if (googleServices) googleServices.placesElement = googlePlacesElement;

                    return googleServices;
                };

                $address.off('input.lsd-radius-address').on('input.lsd-radius-address', function () {
                    dropdown.reset();
                    $address.data('lsd-autocomplete-selected', false);
                    $latitude.val('');
                    $longitude.val('');
                    lsdClearDistanceReference(distanceReferenceScopes);
                });

                $address.on('change', function () {
                    if ($address.data('lsd-autocomplete-selected')) return;
                    $latitude.val('');
                    $longitude.val('');
                    lsdClearDistanceReference(distanceReferenceScopes);

                    const value = $address.val();
                    if (!value || !value.length) return;

                    const requestKey = Date.now();
                    $address.data('lsd-geocode-request', requestKey);

                    resolveCoordinatesFromAddress(value, provider, function (result) {
                        if ($address.data('lsd-geocode-request') !== requestKey) return;
                        $address.removeData('lsd-geocode-request');

                        if (!result || !lsdHasDistanceCoordinate(result.latitude) || !lsdHasDistanceCoordinate(result.longitude)) {
                            return;
                        }

                        $latitude.val(result.latitude);
                        $longitude.val(result.longitude);
                        $address.data('lsd-autocomplete-selected', true);

                        if (autocompleteEnabled && result.formatted)
                        {
                            $address.val(result.formatted);
                        }

                        dropdown.markSelected($address.val(), {
                            lat: result.latitude,
                            lon: result.longitude
                        });

                        $address.trigger('change');
                    });
                });

                if (dropdown.$element.length) {
                    dropdown.$element
                    .off('lsd-autocomplete-select.lsd-radius-dropdown')
                    .on('lsd-autocomplete-select.lsd-radius-dropdown', function (event, item) {
                        if (dropdown.isUpdating()) return;

                        const hasItem = item && typeof item === 'object';
                        const optionValue = hasItem ? item.value || item.label || '' : '';
                        const optionLabel = hasItem ? item.label || item.value || '' : '';

                        if (!optionValue) {
                            $address.val('');
                            $latitude.val('');
                            $longitude.val('');
                            $address.data('lsd-autocomplete-selected', false);
                            $address.trigger('change');
                            return;
                        }

                        $address.val(optionLabel || optionValue);

                        const optionLat = hasItem && lsdHasDistanceCoordinate(item.lat) ? item.lat : '';
                        const optionLon = hasItem && lsdHasDistanceCoordinate(item.lon) ? item.lon : '';
                        const optionPlaceId = hasItem && item.placeId ? item.placeId : '';

                        if (lsdHasDistanceCoordinate(optionLat)) $latitude.val(optionLat);
                        if (lsdHasDistanceCoordinate(optionLon)) $longitude.val(optionLon);

                        if (lsdHasDistanceCoordinate(optionLat) && lsdHasDistanceCoordinate(optionLon)) {
                            lsdClearDistanceReference(distanceReferenceScopes);
                            $address.data('lsd-autocomplete-selected', true);
                            dropdown.markSelected(optionValue, {
                                lat: optionLat,
                                lon: optionLon,
                                placeId: optionPlaceId
                            });
                            $address.trigger('change');
                            return;
                        }

                        $address.data('lsd-autocomplete-selected', false);

                        if (provider === 'googlemap' && optionPlaceId) {
                            const services = ensureGoogleServices();
                            if (
                                services &&
                                services.places &&
                                typeof services.places.getDetails === 'function'
                            ) {
                                dropdown.hide();

                                const request = {
                                    placeId: optionPlaceId,
                                    fields: ['geometry', 'formatted_address', 'name', 'place_id']
                                };

                                if (
                                    typeof google !== 'undefined' &&
                                    typeof google.maps !== 'undefined' &&
                                    typeof google.maps.places !== 'undefined' &&
                                    typeof google.maps.places.AutocompleteSessionToken === 'function' &&
                                    services.sessionToken
                                ) {
                                    request.sessionToken = services.sessionToken;
                                }

                                const statusSource = services.statusEnum
                                    ? services.statusEnum
                                    : (typeof google !== 'undefined' &&
                                        typeof google.maps !== 'undefined' &&
                                        typeof google.maps.places !== 'undefined' &&
                                        google.maps.places.PlacesServiceStatus)
                                        ? google.maps.places.PlacesServiceStatus
                                        : {};

                                services.places.getDetails(request, function (result, status) {
                                    if (status === statusSource.OK && result) {
                                        if (typeof applyGooglePlace === 'function') {
                                            applyGooglePlace(result);
                                            return;
                                        }
                                    }

                                    $address.data('lsd-autocomplete-selected', false);
                                    dropdown.markSelected(optionValue, {placeId: optionPlaceId});
                                    $address.trigger('change');
                                });

                                return;
                            }

                            dropdown.markSelected(optionValue, {placeId: optionPlaceId});
                        }

                        $address.trigger('change');
                    });
                }

                if ($locate.length && typeof window.lsdBindLocateControl === 'function') {
                    window.lsdBindLocateControl($locate, {
                        messages: messages,
                        expectsFinalize: true,
                        setLoading: function (loading) {
                            $locate.toggleClass('lsd-radius-search-locate--loading', !!loading);
                        },
                        showError: function (message) {
                            if (message) showRadiusError(message, true);
                        },
                        onDenied: function () {
                            $latitude.val('');
                            $longitude.val('');
                            lsdClearDistanceReference(distanceReferenceScopes);
                        },
                        onError: function () {
                            $latitude.val('');
                            $longitude.val('');
                            lsdClearDistanceReference(distanceReferenceScopes);
                        },
                        onSuccess: function (lat, lng, done) {
                            $latitude.val(lat);
                            $longitude.val(lng);
                            $address.data('lsd-autocomplete-selected', true);
                            lsdSetDistanceReference({
                                source: "gps",
                                lat: lat,
                                lng: lng
                            }, distanceReferenceScopes);

                            resolveAddressFromCoordinates(
                                lat,
                                lng,
                                provider,
                                function (resolvedAddress) {
                                    if (resolvedAddress) $address.val(resolvedAddress);
                                    else if (!$address.val()) $address.val(gpsLabel);

                                    dropdown.markSelected($address.val(), {
                                        lat: $latitude.val(),
                                        lon: $longitude.val()
                                    });

                                    $address.trigger('change');
                                    done();
                                }
                            );
                        }
                    });
                }
            });

            setupRadiusAutocomplete($fields);
        }

        function setupRadiusAutocomplete($fields) {
            if (!$fields.length) return;
            if (!window.lsdAddressAutocompleteSources || !window.lsdGetAddressDropdownController) return;

            $fields.each(function () {
                const $field = $(this);
                if ($field.data('lsd-autocomplete-initialized')) return;

                const $address = $field.find('.lsd-radius-search-address');
                const $latitude = $field.find('.lsd-radius-search-latitude');
                const $longitude = $field.find('.lsd-radius-search-longitude');
                if (!$address.length) return;

                const autocompleteEnabled = !!$address.data('autocomplete');
                if (!autocompleteEnabled) {
                    $field.data('lsd-autocomplete-initialized', true);
                    return;
                }

                const dropdown = window.lsdGetAddressDropdownController($field, {
                    dropdown: $field.find('.lsd-radius-search-address-popup').first(),
                    trigger: $address,
                    storeKey: 'lsdRadiusDropdownController'
                });

                const providerRaw = ($address.data('map-provider') || '').toString().toLowerCase();
                const hasGoogleAutocomplete = !!$address.data('autocomplete');
                const provider = (providerRaw === 'googlemap' && hasGoogleAutocomplete) ? 'googlemap' : 'openstreetmap';

                let currentRequest = null;

                $address.off('input.lsd-autocomplete').on('input.lsd-autocomplete', function () {
                    const term = $address.val();

                    dropdown.reset();
                    $address.data('lsd-autocomplete-selected', false);

                    if (!term || term.length < 3) return;

                    dropdown.showLoading();

                    if (currentRequest && typeof currentRequest.cancel === 'function') {
                        currentRequest.cancel();
                    }

                    currentRequest = window.lsdAddressAutocompleteSources.fetch(provider, term, { minLength: 3 });

                    if (!currentRequest || !currentRequest.promise) return;

                    currentRequest.promise
                    .done(function (response) {
                        if ($address.val() !== term) return; // ignore outdated responses

                        const items = response && response.items ? response.items : [];
                        if (!items.length) {
                            dropdown.reset();
                            return;
                        }

                        dropdown.populate(items);
                    })
                    .fail(function () {
                        dropdown.reset();
                    });
                });

                // Handle selection
                dropdown.$element
                .off('lsd-autocomplete-select.lsd-radius-dropdown')
                .on('lsd-autocomplete-select.lsd-radius-dropdown', function (event, item) {
                    if (!item) {
                        $address.val('');
                        $latitude.val('');
                        $longitude.val('');
                        $address.data('lsd-autocomplete-selected', false);
                        $address.trigger('change');
                        return;
                    }

                    $address.val(item.label || item.value || '');

                    if (lsdHasDistanceCoordinate(item.lat) && lsdHasDistanceCoordinate(item.lon)) {
                        $latitude.val(item.lat);
                        $longitude.val(item.lon);
                        lsdClearDistanceReference(distanceReferenceScopes);
                        $address.data('lsd-autocomplete-selected', true);
                    } else {
                        $latitude.val('');
                        $longitude.val('');
                        $address.data('lsd-autocomplete-selected', false);
                    }

                    $address.trigger('change');
                });

                $field.data('lsd-autocomplete-initialized', true);
            });
        }

        function showRadiusError(message, preferNative) {
            if (!message) return;

            listdom_notify(message, 'lsd-error');
        }

        function prepareDistanceSearchFields($activeForm = $form) {
            const $fields = $activeForm.find('.lsd-radius-search-field');
            if (!$fields.length) return Promise.resolve();

            const radiusShared = window.lsdRadiusShared || {};
            const getRadiusDropdownController = radiusShared.getRadiusDropdownController;
            const resolveCoordinatesFromAddress = radiusShared.resolveCoordinatesFromAddress;

            if (typeof getRadiusDropdownController !== 'function' || typeof resolveCoordinatesFromAddress !== 'function') return Promise.resolve();

            const requests = [];

            $fields.each(function () {
                const $field = $(this);
                const $address = $field.find('.lsd-radius-search-address');
                const $latitude = $field.find('.lsd-radius-search-latitude');
                const $longitude = $field.find('.lsd-radius-search-longitude');

                if (!$address.length) return;

                const value = ($address.val() || '').toString().trim();
                if (!value.length) return;

                if (
                    lsdHasDistanceCoordinate($latitude.val())
                    && lsdHasDistanceCoordinate($longitude.val())
                ) {
                    return;
                }

                requests.push(new Promise(function (resolve) {
                    const dropdown = getRadiusDropdownController($field, $address);
                    const provider = ($field.data('lsd-map-provider') || '').toString().toLowerCase() === 'googlemap'
                        ? 'googlemap'
                        : 'leaflet';
                    const requestKey = Date.now() + '_' + Math.random().toString(36).slice(2);

                    $address.data('lsd-geocode-request', requestKey);

                    resolveCoordinatesFromAddress(value, provider, function (result) {
                        if ($address.data('lsd-geocode-request') !== requestKey) {
                            resolve();
                            return;
                        }

                        $address.removeData('lsd-geocode-request');

                        if (
                            !result
                            || !lsdHasDistanceCoordinate(result.latitude)
                            || !lsdHasDistanceCoordinate(result.longitude)
                        ) {
                            resolve();
                            return;
                        }

                        $latitude.val(result.latitude);
                        $longitude.val(result.longitude);
                        $address.data('lsd-autocomplete-selected', true);
                        lsdClearDistanceReference(distanceReferenceScopes);

                        if ($address.data('autocomplete') && result.formatted) {
                            $address.val(result.formatted);
                        }

                        dropdown.markSelected($address.val(), {
                            lat: result.latitude,
                            lon: result.longitude
                        });

                        resolve();
                    });
                }));
            });

            return requests.length ? Promise.all(requests) : Promise.resolve();
        }

        function queueAutoSearch($activeForm, delay = 200) {
            clearTimeout(autoSearchTimer);
            autoSearchTimer = setTimeout(function () {
                autoSearchTimer = null;
                search($activeForm, true);
            }, delay);
        }

        function ajax() {
            // On The Fly
            if (settings.ajax === 2) {
                $container
                .off("input.lsdSearchAjax", 'form input[name="sf-s"]')
                .on("input.lsdSearchAjax", 'form input[name="sf-s"]', function () {
                    queueAutoSearch($(this).closest("form"), 500);
                });

                $container
                .off("change.lsdSearchAjax", "form :input")
                .on("change.lsdSearchAjax", "form :input", function (e) {
                    e.preventDefault();

                    queueAutoSearch($(this).closest("form"));
                });

                $container
                .off("paste.lsdSearchAjax", "form :input")
                .on("paste.lsdSearchAjax", "form :input", function () {
                    const $activeForm = $(this).closest("form");

                    setTimeout(() => {
                        queueAutoSearch($activeForm);
                    }, 50);
                });
            }

            const closeSearchPopups = function ()
            {
                $('.lsd-popup-wrapper').each(function ()
                {
                    ListdomModal.close($(this));
                });
            };

            // On Submit
            $container
            .off("submit.lsdSearchAjax", "form")
            .on("submit.lsdSearchAjax", "form", function (e) {
                e.preventDefault();

                clearTimeout(autoSearchTimer);
                autoSearchTimer = null;
                search($(this), true, true);

                closeSearchPopups();
            });
        }

        function search($activeForm = $form, submitted = false, explicit = false) {
            return prepareDistanceSearchFields($activeForm).then(function () {
                const formRequest = $activeForm.serialize().replace(/(^|&)lsd_search_submit=1(?=&|$)/, "");

                // Skip duplicate automatic changes, but count each deliberate form submission.
                if (settings.ajax === 2 && !explicit && formRequest === lastTrackedRequest) return;
                if (submitted) lastTrackedRequest = formRequest;

                // Listdom Request Plugin
                let req = new ListdomRequest(settings.shortcode, settings);
                let clearKeys = getManagedQueryKeys($activeForm);
                clearKeys.push("lsd_search_submit");

                let $skin = $("#lsd_skin" + settings.shortcode);
                let $wrapper = $("#lsd_skin" + settings.shortcode + " .lsd-listing-wrapper");
                let $loadMoreWrapper = $("#lsd_skin" + settings.shortcode + " .lsd-load-more-wrapper");
                // Add loading Class
                $wrapper.addClass("lsd-loading");

                // Push to History
                new ListdomPageHistory().push(
                    "?" + formRequest,
                    lsdShouldUpdateAddressBar(settings.id),
                    clearKeys,
                    distanceReferenceScopes.length ? distanceReferenceScopes[0] : settings.shortcode
                );

                // Trigger Connected Shortcodes Sync
                if (typeof settings.connected_shortcodes !== 'undefined' && settings.connected_shortcodes.length) {
                    for (const i in settings.connected_shortcodes) {
                        const shortcode_id = settings.connected_shortcodes[i];
                        $('body').trigger('lsd-sync', {
                            id: shortcode_id,
                            request: formRequest + "&page=1" + (submitted && Number(i) === 0 ? "&lsd_search_submit=1" : ""),
                            clearKeys: clearKeys
                        });
                    }
                    // Search
                } else {
                    $.ajax({
                        url: settings.ajax_url,
                        data:
                            "action=lsd_ajax_search&" +
                            req.search(formRequest + "&page=1&view=" + $skin.data('view') + (submitted ? "&lsd_search_submit=1" : ""), "", clearKeys),
                        dataType: "json",
                        type: "post",
                        success: function (response) {
                            // Remove Loading Class
                            $wrapper.removeClass("lsd-loading");

                            lsdResetTimelineCarousel($skin);

                            // Display Items
                            $wrapper.html(response.listings);

                            // Masonry Filters
                            if ($skin.hasClass("lsd-masonry-view-wrapper")) {
                                if (typeof response.filters !== "undefined") {
                                    const $filtersWrapper = $skin.find(".lsd-masonry-filters");

                                    if ($filtersWrapper.length) {
                                        if (response.filters) $filtersWrapper.replaceWith(response.filters);
                                        else $filtersWrapper.remove();
                                    } else if (response.filters) {
                                        $skin.find(".lsd-list-wrapper").prepend(response.filters);
                                    }
                                }
                            }

                            // Update Pagination
                            lsdUpdateNumericPagination($skin, response.pagination);

                            // Hide Load More
                            if (response.count === 0 || response.total <= response.count)
                                $loadMoreWrapper.addClass("lsd-util-hide");
                            else if (response.total > response.count)
                                $loadMoreWrapper.removeClass("lsd-util-hide");

                            // Update the Next Page
                            $wrapper.data("next-page", response.next_page);
                            $skin.data("next-page", response.next_page);

                            // Map Objects
                            new ListdomMaps(settings.shortcode).load(response.objects);

                            // Search Success Event
                            response.shortcode = settings.shortcode;
                            window.dispatchEvent(new CustomEvent('lsd-search-success', {
                                detail: response
                            }));

                            // Trigger
                            listdom_onload();
                        },
                        error: function (err) {
                        }
                    });
                }
            });
        }

        function toggleHiddenInputs($element) {
            const $checkbox = $element.find(".lsd-search-checkbox-input");
            const $hiddenInput = $element.find(".lsd-search-checkbox-hidden");

            if ($checkbox.is(":checked")) {
                $hiddenInput.prop("disabled", true);
                $checkbox.val(1);
            } else {
                $hiddenInput.prop("disabled", false);
                $checkbox.val(0);
            }
        }
        });
    };
})(jQuery);

(function () {
    window.lsdDashboardInitEditors = function ($root)
    {
        if (typeof jQuery === 'undefined' || typeof wp === 'undefined' || !wp.editor || typeof wp.editor.initialize !== 'function') return;
        if (typeof window.tinymce === 'undefined' || typeof window.quicktags !== 'function') return;

        const $ = jQuery;
        $root = $root && $root.length ? $root : $(document);

        $root.find('.wp-editor-wrap textarea.wp-editor-area').each(function ()
        {
            const $textarea = $(this);
            const editorId = ($textarea.attr('id') || '').toString();
            if (!editorId) return;
            if (typeof window.tinymce !== 'undefined' && window.tinymce.get(editorId)) return;

            const $wrap = $textarea.closest('.wp-editor-wrap');
            if ($wrap.length)
            {
                $textarea.detach();
                $wrap.replaceWith($textarea);
            }

            wp.editor.initialize(editorId, {
                tinymce: true,
                quicktags: true,
                mediaButtons: true
            });
        });
    };

    window.lsdDashboardRemoveEditors = function ($root)
    {
        if (typeof jQuery === 'undefined') return;

        const $ = jQuery;
        $root = $root && $root.length ? $root : $(document);
        const dashboardId = ($root.first().attr('id') || '').toString();
        const $externalModals = dashboardId
            ? $('.lsd-modal[data-lsd-dashboard-owner]').filter(function ()
            {
                return ($(this).attr('data-lsd-dashboard-owner') || '').toString() === dashboardId;
            })
            : $();
        const $editors = $root.add($externalModals);

        if (typeof wp !== 'undefined' && wp.editor && typeof wp.editor.remove === 'function') $editors.find('.wp-editor-wrap textarea.wp-editor-area').each(function ()
        {
            const editorId = ($(this).attr('id') || '').toString();
            if (editorId) wp.editor.remove(editorId);
        });

        $externalModals.remove();
    };

    window.lsdDashboardInitACF = function ($root)
    {
        if (typeof jQuery === 'undefined' || typeof window.acf === 'undefined' || typeof window.acf.doAction !== 'function') return;

        const $ = jQuery;
        $root = $root && $root.length ? $root : $(document);

        const $modules = $root.filter('.lsd-listing-module-acf').add($root.find('.lsd-listing-module-acf'));
        if ($modules.length) window.acf.doAction('append', $modules);
    };

    window.lsdDashboardApplySidebar = function ($dashboards)
    {
        if (typeof jQuery === 'undefined') return;

        const $ = jQuery;
        $dashboards = $dashboards && $dashboards.length ? $dashboards : $('.lsd-dashboard');

        const dropdownNamespace = '.lsdDashboardDropdown';

        function closeAllDropdowns()
        {
            $('.lsd-dashboard-menu-more.lsd-open').each(function ()
            {
                const $item = $(this);
                const $trigger = $item.find('.lsd-dashboard-menu-more-trigger').first();

                $item.removeClass('lsd-open');
                if ($trigger.length) $trigger.attr('aria-expanded', 'false');
            });
        }

        function bindDropdown($container)
        {
            const $dropdownItems = $container.find('.lsd-dashboard-menu-more');
            if (!$dropdownItems.length) return;

            $dropdownItems.each(function ()
            {
                const $item = $(this);
                const $trigger = $item.find('.lsd-dashboard-menu-more-trigger').first();
                const $links = $item.find('.lsd-dashboard-menu-more-list a');

                if ($trigger.length)
                {
                    $trigger.off('click' + dropdownNamespace).on('click' + dropdownNamespace, function (event)
                    {
                        event.preventDefault();
                        event.stopPropagation();

                        const isOpen = $item.hasClass('lsd-open');

                        closeAllDropdowns();

                        if (!isOpen)
                        {
                            $item.addClass('lsd-open');
                            $trigger.attr('aria-expanded', 'true');
                        }
                    });

                    if ($item.hasClass('lsd-open')) $trigger.attr('aria-expanded', 'true');
                    else $trigger.attr('aria-expanded', 'false');
                }

                $links.off('click' + dropdownNamespace).on('click' + dropdownNamespace, function ()
                {
                    const $parent = $(this).closest('.lsd-dashboard-menu-more');
                    if (!$parent.length) return;

                    const $toggle = $parent.find('.lsd-dashboard-menu-more-trigger').first();
                    $parent.removeClass('lsd-open');
                    if ($toggle.length) $toggle.attr('aria-expanded', 'false');
                });
            });

            $(document).off('click' + dropdownNamespace).on('click' + dropdownNamespace, function (event)
            {
                if ($(event.target).closest('.lsd-dashboard-menu-more').length) return;
                closeAllDropdowns();
            });

            $(document).off('keydown' + dropdownNamespace).on('keydown' + dropdownNamespace, function (event)
            {
                if (event.key === 'Escape' || event.key === 'Esc') closeAllDropdowns();
            });
        }

        function destroyDropdown($container)
        {
            const $dropdownItems = $container.find('.lsd-dashboard-menu-more');
            if (!$dropdownItems.length) return;

            $dropdownItems.each(function ()
            {
                const $item = $(this);
                const $trigger = $item.find('.lsd-dashboard-menu-more-trigger').first();
                const $links = $item.find('.lsd-dashboard-menu-more-list a');

                $item.removeClass('lsd-open');
                if ($trigger.length)
                {
                    $trigger.attr('aria-expanded', 'false');
                    $trigger.off('click' + dropdownNamespace);
                }

                $links.off('click' + dropdownNamespace);
            });
        }

        function initMenuCarousel($container)
        {
            if (typeof $.fn === 'undefined' || typeof $.fn.owlCarousel === 'undefined') return;

            const $carousels = $container.find('.lsd-dashboard-menus-carousel');
            if (!$carousels.length) return;

            $carousels.each(function ()
            {
                const $carousel = $(this);
                let itemCount = $carousel.data('lsdMenuCount');

                if (!itemCount)
                {
                    itemCount = $carousel.find('> li').length;
                    $carousel.data('lsdMenuCount', itemCount);
                }

                if (!itemCount) return;

                let gap = 20;

                try
                {
                    const computed = window.getComputedStyle(this);
                    if (computed)
                    {
                        const parsed = parseFloat(computed.getPropertyValue('--lsd-fe-gap'));
                        if (!isNaN(parsed)) gap = parsed;
                    }
                }
                catch (error)
                {
                    // Keep default gap value when computed styles are unavailable.
                }

                const responsive = {
                    0: { items: Math.min(itemCount, 1) },
                    480: { items: Math.min(itemCount, 3) },
                    768: { items: Math.min(itemCount, 4) },
                    1024: { items: Math.min(itemCount, 5) },
                    1280: { items: Math.min(itemCount, 7) },
                };

                if ($carousel.hasClass('owl-loaded'))
                {
                    $carousel.trigger('refresh.owl.carousel');
                    return;
                }

                $carousel.owlCarousel({
                    items: Math.min(itemCount, 7),
                    loop: false,
                    autoplay: false,
                    autoplayHoverPause: true,
                    dots: false,
                    nav: true,
                    margin: gap,
                    responsiveClass: true,
                    responsive: responsive,
                });
            });
        }

        $dashboards.each(function ()
        {
            const $dashboard = $(this);
            const $container = $dashboard.find('.lsd-dashboard-menu-container').first();
            if (!$container.length) return;

            const sidebarStatus = $container.data('sidebar-status') || $dashboard.data('sidebar-status') || 'default';
            const horizontalMode = $container.data('horizontal-mode') || $dashboard.data('horizontal-mode') || 'default';
            const $toggle = $container.find('.lsd-dashboard-menu-toggle-trigger');

            function queueTransitionReady()
            {
                if ($dashboard.hasClass('lsd-dashboard-sidebar-transition-ready')) return;

                const enable = function ()
                {
                    $dashboard.addClass('lsd-dashboard-sidebar-transition-ready');
                };

                if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function')
                    window.requestAnimationFrame(() => {
                        setTimeout(enable, 50);
                    });
                else setTimeout(enable, 0);
            }

            function applyState(mode)
            {
                const isHorizontal = mode === 'horizontal';
                const isCompact = mode === 'compact';

                $dashboard.toggleClass('lsd-dashboard-sidebar-horizontal', isHorizontal);
                $dashboard.toggleClass('lsd-dashboard-sidebar-horizontal-carousel', isHorizontal && horizontalMode === 'carousel');
                $dashboard.toggleClass('lsd-dashboard-sidebar-vertical', !isHorizontal);
                $dashboard.toggleClass('lsd-dashboard-sidebar-compact', !isHorizontal && isCompact);
                $dashboard.toggleClass('lsd-dashboard-sidebar-default', !isHorizontal && !isCompact);

                $dashboard.data('sidebar-active-mode', mode);
            }

            function updateToggle(mode)
            {
                if (!$toggle.length) return;

                const isExpanded = mode !== 'compact';
                $toggle.attr('aria-expanded', isExpanded ? 'true' : 'false');

                const $icon = $toggle.find('.lsd-fe-icon').first();
                if ($icon.length)
                {
                    $icon.toggleClass('fa-long-arrow-left', isExpanded);
                    $icon.toggleClass('fa-long-arrow-right', !isExpanded);
                }
            }

            function bindMobileNavigation()
            {
                const mobileBehavior = ($dashboard.data('mobile-behavior') || $container.data('mobile-behavior') || '').toString();
                const $mobileToggle = $container.find('.lsd-dashboard-mobile-toggle').first();
                if (!$mobileToggle.length || !['hamburger', 'overlay'].includes(mobileBehavior)) return;

                const closeMobileMenu = function ()
                {
                    $container.removeClass('lsd-mobile-menu-open');
                    $mobileToggle.attr('aria-expanded', 'false');
                    $mobileToggle.find('.lsd-fe-icon').removeClass('fa-xmark').addClass('fa-bars');
                };

                $mobileToggle.off('click.lsdDashboardMobile').on('click.lsdDashboardMobile', function (event)
                {
                    event.preventDefault();
                    const isOpen = $container.toggleClass('lsd-mobile-menu-open').hasClass('lsd-mobile-menu-open');
                    $mobileToggle.attr('aria-expanded', isOpen ? 'true' : 'false');
                    $mobileToggle.find('.lsd-fe-icon').toggleClass('fa-bars', !isOpen).toggleClass('fa-xmark', isOpen);
                });

                $container.find('.lsd-dashboard-menus a').off('click.lsdDashboardMobile').on('click.lsdDashboardMobile', closeMobileMenu);
            }

            function bindAjaxNavigation()
            {
                if (($dashboard.data('content-loading') || '').toString() !== 'ajax') return;

                const dashboardIndex = $('.lsd-dashboard').index($dashboard);
                const dashboardWidgetId = ($dashboard.attr('data-elementor-widget-id') || '').toString();
                const currentUrl = new URL(window.location.href);
                const isElementorEditor = (typeof elementorFrontend !== 'undefined'
                    && typeof elementorFrontend.isEditMode === 'function'
                    && elementorFrontend.isEditMode())
                    || currentUrl.searchParams.has('elementor-preview');
                const namespace = '.lsdDashboardAjax' + (dashboardIndex >= 0 ? dashboardIndex : 0);
                const navigationId = dashboardWidgetId || 'dashboard-' + (dashboardIndex >= 0 ? dashboardIndex : 0);
                const normalizeDashboardPath = function (path)
                {
                    return path.replace(/\/page\/\d+\/?$/, '/');
                };
                const addEditorPreviewParameters = function (url)
                {
                    ['elementor-preview', 'ver'].forEach(function (parameter)
                    {
                        if (currentUrl.searchParams.has(parameter)) url.searchParams.set(parameter, currentUrl.searchParams.get(parameter));
                    });

                    return url;
                };
                const loadUrl = function (url, updateHistory)
                {
                    if ($dashboard.hasClass('lsd-dashboard-loading')) return;

                    addEditorPreviewParameters(url);
                    const $loader = $('<i class="lsd-loader" aria-hidden="true"></i>');
                    let loadingFinished = false;
                    const finishLoading = function (callback)
                    {
                        if (loadingFinished) return;

                        loadingFinished = true;
                        $dashboard.removeClass('lsd-loading');
                        $loader.remove();
                        $dashboard.removeClass('lsd-dashboard-loading').attr('aria-busy', 'false');
                        if (typeof callback === 'function') callback();
                    };
                    $dashboard.addClass('lsd-dashboard-loading lsd-loading').attr('aria-busy', 'true');
                    $dashboard.append($loader);
                    $.get(url.href)
                        .done(function (response)
                        {
                            const $parsed = $($.parseHTML(response, document, true));
                            const $dashboards = $parsed.filter('.lsd-dashboard').add($parsed.find('.lsd-dashboard'));
                            let $next = dashboardWidgetId
                                ? $dashboards.filter(function ()
                                {
                                    return ($(this).attr('data-elementor-widget-id') || '').toString() === dashboardWidgetId;
                                }).first()
                                : $();
                            if (!$next.length && !dashboardWidgetId) $next = $dashboards.eq(dashboardIndex >= 0 ? dashboardIndex : 0);
                            if (!$next.length)
                            {
                                finishLoading();
                                if (!isElementorEditor) window.location.href = url.href;
                                return;
                            }

                            const $fragmentAssets = $next.find('script').detach();

                            finishLoading(function ()
                            {
                                if (updateHistory)
                                {
                                    window.history.pushState({}, '', url.href);
                                    $(window).trigger('listdom:dashboard:navigate', [url.href, navigationId]);
                                }
                                if (typeof window.lsdDashboardRemoveEditors === 'function') window.lsdDashboardRemoveEditors($dashboard);
                                $dashboard.replaceWith($next);
                                listdom_mount_fragment_assets($fragmentAssets, true);
                                if (typeof window.lsdDashboardApplySidebar === 'function') window.lsdDashboardApplySidebar($next);
                                if (isElementorEditor && typeof window.lsdDashboardInitializeElementor === 'function') window.lsdDashboardInitializeElementor($next);
                                if (typeof $.fn.listdomDashboard === 'function')
                                {
                                    $next.listdomDashboard({
                                        ajax_url: typeof lsd !== 'undefined' ? lsd.ajaxurl : 0,
                                        nonce: $next.data('dashboard-nonce') || ''
                                    });
                                }
                                if ($next.find('form.lsd-dashboard-form').length && typeof $.fn.listdomDashboardForm === 'function')
                                {
                                    $next.listdomDashboardForm({
                                        ajax_url: typeof lsd !== 'undefined' ? lsd.ajaxurl : 0,
                                        nonce: $next.data('dashboard-nonce') || ''
                                    });
                                }
                                if (typeof window.lsdDashboardInitEditors === 'function') window.lsdDashboardInitEditors($next);
                                if (!isElementorEditor && typeof window.lsdDashboardInitACF === 'function') window.lsdDashboardInitACF($next);
                                if (typeof window.lsdDashboardInitRecaptcha === 'function') window.lsdDashboardInitRecaptcha($next);
                                if (typeof window.lsdDashboardInitTaxonomyForms === 'function') window.lsdDashboardInitTaxonomyForms($next);
                                if (typeof window.lsdDashboardInitAdditionalCategories === 'function') window.lsdDashboardInitAdditionalCategories($next);
                                if (typeof window.lsdDashboardInitCoreControls === 'function') window.lsdDashboardInitCoreControls($next);
                                if ($next.find('form.lsd-dashboard-profile-form').length && typeof $.fn.listdomDashboardProfile === 'function')
                                {
                                    $next.find('form.lsd-dashboard-profile-form').listdomDashboardProfile({
                                        ajax_url: typeof lsd !== 'undefined' ? lsd.ajaxurl : 0,
                                        nonce: $next.data('profile-nonce') || ''
                                    });
                                }
                                if (typeof window.lsdDashboardInitLoadMoreTables === 'function') window.lsdDashboardInitLoadMoreTables($next);
                                if (typeof window.lsdDashboardInitPaymentActions === 'function') window.lsdDashboardInitPaymentActions($next);
                                if (typeof window.lsdDashboardInitPromotions === 'function') window.lsdDashboardInitPromotions($next);
                                if (typeof listdom_onload === 'function') listdom_onload();
                            });
                        })
                        .fail(function ()
                        {
                            if (!isElementorEditor) window.location.href = url.href;
                        })
                        .always(function ()
                        {
                            finishLoading();
                        });
                };

                const load = function (event)
                {
                    const href = $(this).prop('href');
                    if (!href || $(this).attr('target') === '_blank') return;

                    let url;
                    try
                    {
                        url = new URL(href, window.location.href);
                    }
                    catch (error)
                    {
                        return;
                    }

                    const currentUrl = new URL(window.location.href);
                    const isManageNavigation = $(this).closest('.lsd-dashboard-listing-status-filter, .lsd-dashboard-listings-list .lsd-pagination').length > 0;
                    const isDashboardUrl = isManageNavigation || (normalizeDashboardPath(url.pathname) === normalizeDashboardPath(currentUrl.pathname) && url.searchParams.has('mode'));
                    if (url.origin !== window.location.origin || url.hash || !isDashboardUrl) return;

                    event.preventDefault();
                    loadUrl(url, true);
                };

                const loadForm = function (event)
                {
                    const url = new URL($(this).prop('action') || window.location.href, window.location.href);
                    url.search = $(this).serialize();

                    const currentUrl = new URL(window.location.href);
                    const isDashboardUrl = normalizeDashboardPath(url.pathname) === normalizeDashboardPath(currentUrl.pathname) && url.searchParams.has('mode');
                    if (url.origin !== window.location.origin || url.hash || !isDashboardUrl) return;

                    event.preventDefault();
                    loadUrl(url, true);
                };

                $dashboard.find('a[href*="mode="], .lsd-dashboard-listing-status-filter a, .lsd-dashboard-listings-list .lsd-pagination a').off('click' + namespace).on('click' + namespace, load);
                $dashboard.find('form.lsd-dashboard-search-form, form.lsd-dashboard-payments-subscriptions-search').off('submit' + namespace).on('submit' + namespace, loadForm);
                $(window).off('popstate' + namespace).on('popstate' + namespace, function ()
                {
                    loadUrl(new URL(window.location.href), false);
                });
                $(window).off('listdom:dashboard:navigate' + namespace).on('listdom:dashboard:navigate' + namespace, function (event, href, sourceId)
                {
                    if (!href || sourceId === navigationId) return;

                    loadUrl(new URL(href), false);
                });
            }

            bindMobileNavigation();
            bindAjaxNavigation();

            if (sidebarStatus === 'horizontal')
            {
                applyState('horizontal');
                updateToggle('horizontal');
                destroyDropdown($container);
                if (horizontalMode === 'dropdown') bindDropdown($container);
                else if (horizontalMode === 'carousel') initMenuCarousel($container);
                queueTransitionReady();
                return;
            }

            destroyDropdown($container);

            const toggleInitialMode = $toggle.length ? ($toggle.data('initial-mode') === 'compact' ? 'compact' : 'default') : 'default';
            let activeMode = sidebarStatus === 'compact' ? toggleInitialMode : 'default';
            applyState(activeMode);
            updateToggle(activeMode);
            queueTransitionReady();

            if ($toggle.length)
            {
                $toggle.off('click.listdomDashboard').on('click.listdomDashboard', function (event)
                {
                    event.preventDefault();
                    activeMode = activeMode === 'compact' ? 'default' : 'compact';
                    applyState(activeMode);
                    updateToggle(activeMode);
                    queueTransitionReady();
                });
            }
        });
    };

    if (typeof jQuery !== 'undefined')
    {
        jQuery(function ($)
        {
            window.lsdDashboardApplySidebar($('.lsd-dashboard'));
        });
    }
})();

window.lsdDashboardInitLoadMoreTables = function (context)
{
    if (typeof jQuery === 'undefined') return;

    const $ = jQuery;
    const $context = context && context.length ? context : $(document);

    $context.find('.lsd-dashboard-load-more-table').each(function ()
    {
        const $table = $(this);
        if ($table.data('lsdLoadMoreReady')) return;

        const contextKey = ($table.data('loadMoreContext') || '').toString();
        const dashboardUrl = ($table.data('dashboardUrl') || '').toString();
        const nonce = ($table.data('loadMoreNonce') || '').toString();
        const filterStatus = ($table.data('loadMoreStatus') || '').toString();
        const filterSearch = ($table.data('loadMoreSearch') || '').toString();
        const moreLabel = ($table.data('loadMoreLabel') || 'Load More').toString();
        let nextPage = parseInt($table.data('loadMoreNextPage'), 10);
        let hasMore = parseInt($table.data('loadMoreHasMore'), 10) === 1;

        if (!contextKey || !nonce || !hasMore || Number.isNaN(nextPage) || nextPage < 2) return;

        const $wrapper = $('<div class="lsd-dashboard-load-more-actions"></div>');
        const $button = $('<button type="button" class="lsd-light-button lsd-dashboard-load-more-button"></button>');

        $button.append('<span class="lsd-load-more-title"></span><span class="lsd-load-more-spinner"><i class="fas fa-spinner fa-spin"></i></span>');

        $wrapper.append($button);
        $table.after($wrapper);

        const render = function ()
        {
            $button.find('.lsd-load-more-title').text(moreLabel);
            $button.removeClass('lsd-load-more-loading').prop('disabled', false).attr('aria-busy', 'false');
            $wrapper.toggle(hasMore);
        };

        $button.on('click', function ()
        {
            if (!hasMore || $button.prop('disabled')) return;

            $button.addClass('lsd-load-more-loading').prop('disabled', true).attr('aria-busy', 'true');
            $table.addClass('lsd-loading');

            $.ajax({
                url: lsd.ajaxurl,
                type: 'post',
                dataType: 'json',
                data: {
                    action: 'lsd_dashboard_payments_load_more',
                    _wpnonce: nonce,
                    context: contextKey,
                    page: nextPage,
                    dashboard_url: dashboardUrl,
                    subscriptions_status: filterStatus,
                    subscriptions_search: filterSearch,
                    orders_status: filterStatus,
                    orders_search: filterSearch
                },
                success: function (response)
                {
                    if (!response || parseInt(response.success, 10) !== 1)
                    {
                        hasMore = false;
                        render();
                        return;
                    }

                    if (response.html)
                    {
                        $table.find('tbody').append(response.html);
                    }

                    nextPage = parseInt(response.next_page, 10);
                    hasMore = parseInt(response.has_more, 10) === 1 && !Number.isNaN(nextPage) && nextPage > 1;

                    render();
                },
                error: function ()
                {
                    $button.removeClass('lsd-load-more-loading').prop('disabled', false).attr('aria-busy', 'false');
                },
                complete: function ()
                {
                    $table.removeClass('lsd-loading');
                }
            });
        });

        $table.data('lsdLoadMoreReady', true);
        render();
    });
};

if (typeof jQuery !== 'undefined')
{
    jQuery(function ($)
    {
        window.lsdDashboardInitLoadMoreTables($(document));
    });
}

window.lsdDashboardInitPaymentActions = function (context)
{
    if (typeof jQuery === 'undefined') return;

    const $ = jQuery;
    const $context = context && context.length ? context : $(document);
    const escapeHtml = function (value)
    {
        return $('<div></div>').text((value || '').toString()).html();
    };

    const handleAutoRenewAction = function ($button, actionName, requiresConfirm)
    {
        const recurringId = parseInt($button.data('recurringId'), 10) || 0;
        const nonce = ($button.data('nonce') || '').toString();
        const dashboardUrl = ($button.data('dashboardUrl') || '').toString();
        const errorMessage = ($button.data('errorMessage') || '').toString();
        const $message = $button.closest('.lsd-fe-box-white').find('.lsd-dashboard-payments-subscription-progress-message');

        if (!recurringId || !nonce) return;

        const loading = new ListdomButtonLoader($button);

        loading.start($button.text());

        $message.html('');
        $message.removeClass('lsd-util-hide');

        $.ajax({
            url: lsd.ajaxurl,
            type: 'post',
            dataType: 'json',
            data: {
                action: actionName,
                _wpnonce: nonce,
                recurring_id: recurringId,
                dashboard_url: dashboardUrl
            },
            success: function (response)
            {
                const success = response && parseInt(response.success, 10) === 1;
                const message = response && response.message ? response.message : '';

                if (message)
                {
                    if (typeof listdom_alertify === 'function')
                    {
                        $message.html(listdom_alertify(message, success ? 'lsd-success' : 'lsd-error'));
                    }
                    else
                    {
                        $message.text(message);
                    }
                }

                if (success)
                {
                    window.setTimeout(function ()
                    {
                        window.location.href = response && response.redirect ? response.redirect : window.location.href;
                    }, 500);
                }
            },
            error: function ()
            {
                if (typeof listdom_alertify === 'function')
                {
                    $message.html(listdom_alertify(errorMessage, 'lsd-error'));
                }
                else
                {
                    $message.text(errorMessage);
                }
            },
            complete: function ()
            {
                loading.stop();
                $button.removeClass('lsd-need-confirm');
            }
        });
    };

    $context
    .find('.lsd-dashboard-payments-disable-autorenew')
    .off('click.lsdDisableAutoRenew')
    .on('click.lsdDisableAutoRenew', async function (event)
    {
        event.preventDefault();

        const $button = $(this);
        const confirmTitle = ($button.data('confirmTitle') || '').toString();
        const confirmDescription = ($button.data('confirmDescription') || '').toString();
        const confirmApproveLabel = ($button.data('confirmApproveLabel') || 'Yes').toString();
        const confirmCancelLabel = ($button.data('confirmCancelLabel') || 'No').toString();

        const accepted = await window.WebiliaUI.modal.confirm({
            title: confirmTitle,
            message: confirmDescription,
            confirmLabel: confirmApproveLabel,
            cancelLabel: confirmCancelLabel,
            closeLabel: window.lsd.i18n_dialog_close,
            danger: true
        });
        if (accepted) handleAutoRenewAction($button, 'lsd_dashboard_payments_disable_autorenew', true);
    });

    $context
    .find('.lsd-dashboard-payments-activate-autorenew')
    .off('click.lsdActivateAutoRenew')
    .on('click.lsdActivateAutoRenew', function (event)
    {
        event.preventDefault();
        handleAutoRenewAction($(this), 'lsd_dashboard_payments_activate_autorenew', false);
    });
};

if (typeof jQuery !== 'undefined')
{
    jQuery(function ($)
    {
        window.lsdDashboardInitPaymentActions($(document));
    });
}

window.lsdDashboardInitPromotions = function (context)
{
    if (typeof jQuery === 'undefined') return;

    const $ = jQuery;
    const $context = context && context.length ? context : $(document);

    const escapeHtml = function (value)
    {
        return $('<div></div>').text((value || '').toString()).html();
    };

    const showMessage = function (message, type)
    {
        if (!message) return;

        if (typeof listdom_notify === 'function')
        {
            listdom_notify(message, type || 'lsd-info');
            return;
        }

        window.alert(message);
    };

    $context.filter('.lsd-dashboard-promotions').add($context.find('.lsd-dashboard-promotions')).each(function ()
    {
        const $root = $(this);
        if ($root.data('lsdPromotionsReady')) return;

        const ajaxUrl = ($root.data('promotionsAjaxUrl') || lsd.ajaxurl || '').toString();
        const checkoutNonce = ($root.data('promotionsCheckoutNonce') || '').toString();
        const topupCheckoutNonce = ($root.data('promotionsTopupCheckoutNonce') || '').toString();
        const removeNonce = ($root.data('promotionsRemoveNonce') || '').toString();
        const removeTopupNonce = ($root.data('promotionsRemoveTopupNonce') || '').toString();
        const listingsNonce = ($root.data('promotionsListingsNonce') || '').toString();
        const topupRecordsNonce = ($root.data('promotionsTopupRecordsNonce') || '').toString();
        const messageSelectLabel = ($root.data('promotionsMessageSelectLabel') || '').toString();
        const messageSelectListing = ($root.data('promotionsMessageSelectListing') || '').toString();
        const messageProcessing = ($root.data('promotionsMessageProcessing') || 'Processing...').toString();
        const messageRemoveConfirm = ($root.data('promotionsMessageRemoveConfirm') || '').toString();
        const messageRemoveTopupConfirm = ($root.data('promotionsMessageRemoveTopupConfirm') || '').toString();
        const messageRemoveTopupTitle = ($root.data('promotionsMessageRemoveTopupTitle') || 'Remove Top-up?').toString();
        const messageRemoveTopupApprove = ($root.data('promotionsMessageRemoveTopupApprove') || 'Remove').toString();
        const messageRemoveTopupCancel = ($root.data('promotionsMessageRemoveTopupCancel') || 'Cancel').toString();
        const messageRequestFailed = ($root.data('promotionsMessageRequestFailed') || 'Something went wrong. Please try again.').toString();
        const defaultTab = ($root.data('promotionsDefaultTab') || 'labelize').toString();
        const $modal = $root.find('.lsd-dashboard-promotions-modal').first();
        const selectedLabels = {};
        let selectedListings = {};
        let modalMode = 'labelize';
        let popupSearchTimer = 0;
        const modalState = {
            page: 1,
            nextPage: 0,
            hasMore: false,
            loading: false,
            loaded: false,
            reload: false
        };

        const initPopupCategory = function ()
        {
            const $category = $modal.find('.lsd-promotion-popup-category');
            if (!$category.length || typeof $.fn.select2 !== 'function' || $category.data('lsdPromotionPopupSelect2')) return;

            if ($category.data('select2')) $category.select2('destroy');

            $category.select2({
                allowClear: true,
                placeholder: $category.attr('placeholder'),
                width: '100%',
                minimumResultsForSearch: 0,
                shouldFocusInput: () => false,
            });

            $category.data('lsdPromotionPopupSelect2', true);
        };

        window.lsdDashboardApplySidebar($root);

        const switchTab = function (tab)
        {
            const targetTab = (tab || defaultTab || 'labelize').toString();

            $root.find('.lsd-promotions-tab-trigger').each(function ()
            {
                const $trigger = $(this);
                const isActive = ($trigger.data('tab') || '').toString() === targetTab;

                $trigger.closest('li').toggleClass('lsd-active', isActive);
            });

            $root.find('.lsd-dashboard-promotions-tab-content').each(function ()
            {
                const $panel = $(this);
                const isActive = ($panel.data('promotionsTab') || '').toString() === targetTab;

                $panel.toggleClass('lsd-tab-content-active', isActive);
            });
        };

        const getSelectedLabelIds = function ()
        {
            return Object.keys(selectedLabels).filter(function (key)
            {
                return !!selectedLabels[key];
            });
        };

        const getSelectedListingIds = function ()
        {
            return Object.keys(selectedListings).filter(function (key)
            {
                return !!selectedListings[key];
            });
        };

        const updateLabelCount = function ()
        {
            $root.find('.lsd-promotion-selected-label-count').text(getSelectedLabelIds().length);
        };

        const updateListingCount = function ()
        {
            const count = getSelectedListingIds().length;
            $root.add($modal).find('.lsd-promotion-selected-listing-count').text(count);
        };

        const renderSelectedListings = function ()
        {
            const $container = $modal.find('.lsd-promotion-selected-listings');
            if (!$container.length) return;

            $container.empty();

            getSelectedListingIds().forEach(function (listingId)
            {
                const title = (selectedListings[listingId] && selectedListings[listingId].title ? selectedListings[listingId].title : '').toString();
                const $pill = $('<span class="lsd-dashboard-promotions-selected-pill"></span>');
                const $remove = $('<button type="button" class="lsd-dashboard-promotions-selected-pill-remove" aria-label="Remove listing"><i class="lsd-fe-icon fa fa-trash-alt"></i></button>');

                $remove.attr('data-listing-id', listingId);
                $pill.append($('<span></span>').text(title));
                $pill.append($remove);
                $container.append($pill);
            });

            $container.toggleClass('has-items', $container.children().length > 0);
        };

        const resetSelectedListings = function ()
        {
            selectedListings = {};
            syncListingSelectionState();
        };

        const updateSelectedListing = function ($checkbox)
        {
            const listingId = ($checkbox.val() || '').toString();
            if (!listingId) return;

            if ($checkbox.is(':checked'))
            {
                selectedListings[listingId] = {
                    title: (($checkbox.data('listingTitle') || '').toString())
                };
            }
            else delete selectedListings[listingId];

            syncListingSelectionState();
        };

        const removeSelectedListing = function (listingId)
        {
            if (!listingId) return;

            delete selectedListings[listingId];
            syncListingSelectionState();
        };

        const syncListingSelectionState = function ()
        {
            $modal.find('.lsd-promotion-popup-listing').each(function ()
            {
                const $item = $(this);
                $item.find('.lsd-promotion-listing-checkbox').each(function ()
                {
                    const $checkbox = $(this);
                    const listingId = ($checkbox.val() || '').toString();
                    const isSelected = !!selectedListings[listingId];
                    const $row = $checkbox.closest('.lsd-dashboard-listing-item');

                    if ($checkbox.is(':disabled'))
                    {
                        $row.addClass('lsd-tooltip lsd-tooltip-top').attr('data-lsd-tooltip', $checkbox.attr('aria-label') || '');
                    }
                    else $row.removeClass('lsd-tooltip lsd-tooltip-top').removeAttr('data-lsd-tooltip');

                    $checkbox.prop('checked', !$checkbox.is(':disabled') && isSelected);
                    $checkbox.closest('li[id^="lsd_dashboard_listing_"]').toggleClass('is-selected', isSelected);
                });
            });

            updateListingCount();
            renderSelectedListings();
        };

        const setModalMode = function (mode)
        {
            modalMode = (mode || 'labelize').toString() === 'topup' ? 'topup' : 'labelize';
            $modal.find('.lsd-promotion-modal-results').attr('data-mode', modalMode);
        };

        const setModalLoading = function (loading)
        {
            modalState.loading = !!loading;
            $modal.find('.lsd-promotion-modal-loading').toggleClass('lsd-util-hide', !loading);
            $modal.find('.lsd-promotion-modal-results').toggleClass('is-loading', !!loading);
        };

        const toggleModalEmpty = function (isEmpty)
        {
            $modal.find('.lsd-promotion-modal-empty').toggleClass('lsd-util-hide', !isEmpty);
            $modal.find('.lsd-promotion-modal-list').toggleClass('lsd-util-hide', !!isEmpty);
        };

        const updateModalPagination = function (responseData)
        {
            modalState.nextPage = parseInt(responseData.next_page, 10) || 0;
            modalState.hasMore = parseInt(responseData.has_more, 10) === 1;

            const $results = $modal.find('.lsd-promotion-modal-results');
            $results.attr('data-next-page', modalState.nextPage);
            $results.attr('data-has-more', modalState.hasMore ? 1 : 0);
        };

        const fetchPopupListings = function (reset)
        {
            const shouldReset = !!reset;

            if (modalState.loading)
            {
                if (shouldReset) modalState.reload = true;
                return;
            }
            if (!shouldReset && !modalState.hasMore) return;

            const page = shouldReset ? 1 : (modalState.nextPage || 0);
            if (page < 1) return;

            const searchValue = (($modal.find('.lsd-promotion-popup-search').val() || '').toString()).trim();
            const search = searchValue.length >= 3 ? searchValue : '';
            const categoryId = (($modal.find('.lsd-promotion-popup-category').val() || '').toString()).trim();
            const $list = $modal.find('.lsd-promotion-modal-list');

            if (shouldReset)
            {
                modalState.page = 1;
                modalState.nextPage = 0;
                modalState.hasMore = false;
                toggleModalEmpty(false);
                $list.empty().addClass('lsd-util-hide');
                $modal.find('.lsd-promotion-modal-results').scrollTop(0);
            }

            setModalLoading(true);

            $.ajax({
                url: ajaxUrl,
                type: 'post',
                dataType: 'json',
                data: {
                    action: 'lsd_dashboard_promotions_listings',
                    _wpnonce: listingsNonce,
                    page: page,
                    search: search,
                    category_id: categoryId,
                    mode: modalMode
                },
                success: function (response)
                {
                    if (!response || parseInt(response.success, 10) !== 1 || !response.data)
                    {
                        showMessage(response && response.message ? response.message : messageRequestFailed, 'lsd-error');
                        return;
                    }

                    if (shouldReset) $list.html(response.data.html || '');
                    else
                    {
                        const $group = $list.find('.lsd-dashboard-promotions-modal-list-group').first();
                        const $items = $(response.data.html || '').find('.lsd-dashboard-promotions-modal-item');

                        if ($group.length && $items.length) $group.append($items);
                        else $list.append(response.data.html || '');
                    }

                    modalState.loaded = true;
                    modalState.page = page;
                    updateModalPagination(response.data);
                    toggleModalEmpty(parseInt(response.data.total, 10) < 1);
                    syncListingSelectionState();
                },
                error: function ()
                {
                    showMessage(messageRequestFailed, 'lsd-error');
                },
                complete: function ()
                {
                    setModalLoading(false);

                    if (modalState.reload)
                    {
                        modalState.reload = false;
                        fetchPopupListings(true);
                    }
                }
            });
        };

        const schedulePopupSearch = function ()
        {
            window.clearTimeout(popupSearchTimer);

            popupSearchTimer = window.setTimeout(function ()
            {
                fetchPopupListings(true);
            }, 300);
        };

        const applySearch = function ($trigger)
        {
            const targetSelector = ($trigger.data('target') || '').toString();
            const itemsSelector = ($trigger.data('items') || '').toString();
            const $wrap = $trigger.closest('.lsd-promotion-search-wrap');
            const term = (($wrap.find('.lsd-promotion-search-input').val() || '').toString()).toLowerCase().trim();
            const $items = $root.find(targetSelector).find(itemsSelector);

            if (targetSelector === '.lsd-promotion-topup-active-section')
            {
                fetchTopupRecords(1, true);
                return;
            }

            if (!$items.length) return;

            $items.each(function ()
            {
                const $item = $(this);
                const haystack = (($item.data('search') || '').toString()).toLowerCase();
                const isVisible = !term || haystack.indexOf(term) !== -1;

                $item.toggleClass('is-hidden', !isVisible);
                $item.toggle(isVisible);
            });
        };

        const updateTopupLoadMore = function (responseData)
        {
            const $wrap = $root.find('.lsd-dashboard-promotions-load-more-wrap');
            const $button = $wrap.find('.lsd-promotion-topup-load-more');
            const hasMore = parseInt(responseData.has_more, 10) === 1;
            const nextPage = parseInt(responseData.next_page, 10) || 0;

            $wrap.toggleClass('lsd-util-hide', !hasMore);
            $button.data('nextPage', nextPage);
        };

        const sortRenderedTopups = function (sort)
        {
            const $section = $root.find('.lsd-promotion-topup-active-section');
            const cards = $section.children('.lsd-promotion-topup-active-card').get();

            cards.sort(function (first, second)
            {
                const $first = $(first);
                const $second = $(second);
                const firstTitle = ($first.data('sortTitle') || '').toString();
                const secondTitle = ($second.data('sortTitle') || '').toString();

                if (sort === 'title_asc') return firstTitle.localeCompare(secondTitle);
                if (sort === 'title_desc') return secondTitle.localeCompare(firstTitle);

                const firstExpiry = ($first.data('sortExpiry') || '').toString();
                const secondExpiry = ($second.data('sortExpiry') || '').toString();

                if (!firstExpiry && !secondExpiry) return firstTitle.localeCompare(secondTitle);
                if (!firstExpiry) return 1;
                if (!secondExpiry) return -1;
                if (firstExpiry === secondExpiry) return firstTitle.localeCompare(secondTitle);

                return sort === 'expiry_desc' ? secondExpiry.localeCompare(firstExpiry) : firstExpiry.localeCompare(secondExpiry);
            });

            $.each(cards, function (_, card)
            {
                $section.append(card);
            });
        };

        const fetchTopupRecords = function (page, reset, $button)
        {
            const $section = $root.find('.lsd-promotion-topup-active-section');
            if (!$section.length || $section.data('loading')) return;

            const $search = $root.find('.lsd-promotion-topup-active-section').closest('.lsd-dashboard-promotions-section').find('.lsd-promotion-search-input').first();
            const search = (($search.val() || '').toString()).trim();
            const sort = ($root.find('.lsd-promotion-topup-sort').val() || 'expiry_asc').toString();
            const loading = $button && $button.length && typeof ListdomButtonLoader === 'function' ? new ListdomButtonLoader($button) : null;

            $section.data('loading', true).addClass('is-loading');
            if (loading) loading.start('');

            $.ajax({
                url: ajaxUrl,
                type: 'post',
                dataType: 'json',
                data: {
                    action: 'lsd_dashboard_promotions_topup_records',
                    _wpnonce: topupRecordsNonce,
                    page: page,
                    sort: sort,
                    search: search
                },
                success: function (response)
                {
                    if (!response || parseInt(response.success, 10) !== 1 || !response.data)
                    {
                        showMessage(response && response.message ? response.message : messageRequestFailed, 'lsd-error');
                        return;
                    }

                    if (reset) $section.html(response.data.html || '');
                    else $section.append(response.data.html || '');

                    updateTopupLoadMore(response.data);
                },
                error: function ()
                {
                    showMessage(messageRequestFailed, 'lsd-error');
                },
                complete: function ()
                {
                    $section.data('loading', false).removeClass('is-loading');
                    if (loading) loading.stop();
                }
            });
        };

        const removeTopup = function ($button)
        {
            const listingId = parseInt($button.data('listingId'), 10) || 0;
            if (!listingId) return;

            const loading = typeof ListdomButtonLoader === 'function' ? new ListdomButtonLoader($button) : null;
            if (loading) loading.start('');

            $.ajax({
                url: ajaxUrl,
                type: 'post',
                dataType: 'json',
                data: {
                    action: 'lsd_dashboard_promotions_remove_topup',
                    _wpnonce: removeTopupNonce,
                    listing_id: listingId
                },
                success: function (response)
                {
                    if (!response || parseInt(response.success, 10) !== 1)
                    {
                        showMessage(response && response.message ? response.message : messageRequestFailed, 'lsd-error');
                        return;
                    }

                    window.location.reload();
                },
                error: function ()
                {
                    showMessage(messageRequestFailed, 'lsd-error');
                },
                complete: function ()
                {
                    if (loading) loading.stop();
                }
            });
        };

        const submitLabelCheckout = function (labelIds, listingIds, $button)
        {
            if (!labelIds.length)
            {
                showMessage(messageSelectLabel, 'lsd-error');
                return;
            }

            if (!listingIds.length)
            {
                showMessage(messageSelectListing, 'lsd-error');
                return;
            }

            const loading = typeof ListdomButtonLoader === 'function' ? new ListdomButtonLoader($button) : null;
            if (loading) loading.start(messageProcessing);

            $.ajax({
                url: ajaxUrl,
                type: 'post',
                dataType: 'json',
                data: {
                    action: 'lsd_dashboard_promotions_checkout',
                    _wpnonce: checkoutNonce,
                    labels: labelIds,
                    listing_ids: listingIds
                },
                success: function (response)
                {
                    if (!response || parseInt(response.success, 10) !== 1)
                    {
                        showMessage(response && response.message ? response.message : messageRequestFailed, 'lsd-error');
                        return;
                    }

                    if (response.notice) showMessage(response.notice, 'lsd-info');

                    if (response.data && response.data.next)
                    {
                        window.location.href = response.data.next;
                        return;
                    }

                    showMessage(response.message || '', 'lsd-success');
                },
                error: function ()
                {
                    showMessage(messageRequestFailed, 'lsd-error');
                },
                complete: function ()
                {
                    if (loading) loading.stop();
                }
            });
        };

        const submitTopupCheckout = function (listingIds, $button)
        {
            if (!listingIds.length)
            {
                showMessage(messageSelectListing, 'lsd-error');
                return;
            }

            const loading = typeof ListdomButtonLoader === 'function' ? new ListdomButtonLoader($button) : null;
            if (loading) loading.start(messageProcessing);

            $.ajax({
                url: ajaxUrl,
                type: 'post',
                dataType: 'json',
                data: {
                    action: 'lsd_dashboard_promotions_topup_checkout',
                    _wpnonce: topupCheckoutNonce,
                    listing_ids: listingIds
                },
                success: function (response)
                {
                    if (!response || parseInt(response.success, 10) !== 1)
                    {
                        showMessage(response && response.message ? response.message : messageRequestFailed, 'lsd-error');
                        return;
                    }

                    if (response.notice) showMessage(response.notice, 'lsd-info');

                    if (response.data && response.data.next)
                    {
                        window.location.href = response.data.next;
                        return;
                    }

                    showMessage(response.message || '', 'lsd-success');
                },
                error: function ()
                {
                    showMessage(messageRequestFailed, 'lsd-error');
                },
                complete: function ()
                {
                    if (loading) loading.stop();
                }
            });
        };

        const submitModalCheckout = function ($button)
        {
            if (modalMode === 'topup')
            {
                submitTopupCheckout(getSelectedListingIds(), $button);
                return;
            }

            submitLabelCheckout(getSelectedLabelIds(), getSelectedListingIds(), $button);
        };

        $root
        .off('click.lsdPromotionLabel', '.lsd-promotion-label')
        .on('click.lsdPromotionLabel', '.lsd-promotion-label', function ()
        {
            const $button = $(this);
            const labelId = ($button.data('labelId') || '').toString();
            if (!labelId) return;

            if (selectedLabels[labelId]) delete selectedLabels[labelId];
            else selectedLabels[labelId] = true;

            $button.toggleClass('is-selected', !!selectedLabels[labelId]);
            updateLabelCount();
        })
        .off('click.lsdPromotionsTab', '.lsd-promotions-tab-trigger')
        .on('click.lsdPromotionsTab', '.lsd-promotions-tab-trigger', function (event)
        {
            event.preventDefault();
            switchTab($(this).data('tab'));
        })
        .off('click.lsdPromotionSearch', '.lsd-promotion-search-submit')
        .on('click.lsdPromotionSearch', '.lsd-promotion-search-submit', function (event)
        {
            event.preventDefault();
            applySearch($(this));
        })
        .off('keydown.lsdPromotionSearch', '.lsd-promotion-search-input')
        .on('keydown.lsdPromotionSearch', '.lsd-promotion-search-input', function (event)
        {
            if (event.key !== 'Enter') return;
            event.preventDefault();
            applySearch($(this).closest('.lsd-promotion-search-wrap').find('.lsd-promotion-search-submit'));
        })
        .off('change.lsdPromotionTopupSort', '.lsd-promotion-topup-sort')
        .on('change.lsdPromotionTopupSort', '.lsd-promotion-topup-sort', function ()
        {
            sortRenderedTopups(($(this).val() || 'expiry_asc').toString());
            fetchTopupRecords(1, true);
        })
        .off('click.lsdPromotionTopupLoadMore', '.lsd-promotion-topup-load-more')
        .on('click.lsdPromotionTopupLoadMore', '.lsd-promotion-topup-load-more', function (event)
        {
            event.preventDefault();

            const $button = $(this);
            const nextPage = parseInt($button.data('nextPage'), 10) || 0;
            if (nextPage < 1) return;

            fetchTopupRecords(nextPage, false, $button);
        })
        .off('click.lsdPromotionOpenPopup', '.lsd-promotion-open-popup')
        .on('click.lsdPromotionOpenPopup', '.lsd-promotion-open-popup', function (event)
        {
            event.preventDefault();

            const mode = (($(this).data('mode') || 'labelize').toString() === 'topup') ? 'topup' : 'labelize';

            if (mode === 'labelize' && !getSelectedLabelIds().length)
            {
                showMessage(messageSelectLabel, 'lsd-error');
                return;
            }

            if (!$modal.length || typeof window.ListdomModal === 'undefined') return;

            resetSelectedListings();
            setModalMode(mode);
            initPopupCategory();
            window.ListdomModal.open($modal, { appendToBody: true });
            fetchPopupListings(true);
        })
        .off('click.lsdPromotionRenew', '.lsd-promotion-renew')
        .on('click.lsdPromotionRenew', '.lsd-promotion-renew', function (event)
        {
            event.preventDefault();

            const $button = $(this);
            const labelId = ($button.data('labelId') || '').toString();
            const listingId = ($button.data('listingId') || '').toString();

            if (!labelId || !listingId) return;

            submitLabelCheckout([labelId], [listingId], $button);
        })
        .off('click.lsdPromotionTopupRenew', '.lsd-promotion-topup-renew')
        .on('click.lsdPromotionTopupRenew', '.lsd-promotion-topup-renew', function (event)
        {
            event.preventDefault();

            const $button = $(this);
            const listingId = ($button.data('listingId') || '').toString();
            if (!listingId) return;

            submitTopupCheckout([listingId], $button);
        })
        .off('click.lsdPromotionRemove', '.lsd-promotion-remove-label')
        .on('click.lsdPromotionRemove', '.lsd-promotion-remove-label', async function (event)
        {
            event.preventDefault();

            const $button = $(this);
            const labelId = parseInt($button.data('labelId'), 10) || 0;
            const listingId = parseInt($button.data('listingId'), 10) || 0;
            const recurringId = parseInt($button.data('recurringId'), 10) || 0;

            if (!labelId || !listingId || recurringId > 0) return;
            const accepted = await window.WebiliaUI.modal.confirm({
                title: window.lsd.i18n_confirm_title,
                message: messageRemoveConfirm,
                confirmLabel: window.lsd.i18n_confirm,
                cancelLabel: window.lsd.i18n_cancel,
                closeLabel: window.lsd.i18n_dialog_close,
                danger: true
            });
            if (!accepted) return;

            const loading = typeof ListdomButtonLoader === 'function' ? new ListdomButtonLoader($button) : null;
            if (loading) loading.start('');

            $.ajax({
                url: ajaxUrl,
                type: 'post',
                dataType: 'json',
                data: {
                    action: 'lsd_dashboard_promotions_remove_label',
                    _wpnonce: removeNonce,
                    label_id: labelId,
                    listing_id: listingId,
                    recurring_id: recurringId
                },
                success: function (response)
                {
                    if (!response || parseInt(response.success, 10) !== 1)
                    {
                        showMessage(response && response.message ? response.message : messageRequestFailed, 'lsd-error');
                        return;
                    }

                    window.location.reload();
                },
                error: function ()
                {
                    showMessage(messageRequestFailed, 'lsd-error');
                },
                complete: function ()
                {
                    if (loading) loading.stop();
                }
            });
        })
        .off('click.lsdPromotionRemoveTopup', '.lsd-promotion-remove-topup')
        .on('click.lsdPromotionRemoveTopup', '.lsd-promotion-remove-topup', async function (event)
        {
            event.preventDefault();

            const $button = $(this);
            const listingId = parseInt($button.data('listingId'), 10) || 0;

            if (!listingId) return;

            const accepted = await window.WebiliaUI.modal.confirm({
                title: messageRemoveTopupTitle,
                message: messageRemoveTopupConfirm,
                confirmLabel: messageRemoveTopupApprove,
                cancelLabel: messageRemoveTopupCancel,
                closeLabel: window.lsd.i18n_dialog_close,
                danger: true
            });
            if (accepted) removeTopup($button);
        });

        $modal.find('.lsd-promotion-modal-results')
        .off('scroll.lsdPromotionInfinite')
        .on('scroll.lsdPromotionInfinite', function ()
        {
            const element = this;
            if (modalState.loading || !modalState.hasMore) return;

            if ((element.scrollTop + element.clientHeight) < (element.scrollHeight - 80)) return;
            fetchPopupListings(false);
        });

        $modal
        .off('change.lsdPromotionListing', '.lsd-promotion-listing-checkbox')
        .on('change.lsdPromotionListing', '.lsd-promotion-listing-checkbox', function ()
        {
            updateSelectedListing($(this));
        })
        .off('click.lsdPromotionListingRow', '.lsd-dashboard-listing-item')
        .on('click.lsdPromotionListingRow', '.lsd-dashboard-listing-item', function (event)
        {
            const $target = $(event.target);
            if ($target.closest('input, .lsd-dashboard-listing-actions').length) return;

            const $checkbox = $(this).find('.lsd-promotion-listing-checkbox').first();
            if (!$checkbox.length || $checkbox.is(':disabled')) return;

            event.preventDefault();
            $checkbox.prop('checked', !$checkbox.is(':checked')).trigger('change');
        })
        .off('click.lsdPromotionSelectedPill', '.lsd-dashboard-promotions-selected-pill-remove')
        .on('click.lsdPromotionSelectedPill', '.lsd-dashboard-promotions-selected-pill-remove', function (event)
        {
            event.preventDefault();
            event.stopPropagation();
            removeSelectedListing(($(this).data('listingId') || '').toString());
        });

        $modal
        .off('input.lsdPromotionPopupSearch', '.lsd-promotion-popup-search')
        .on('input.lsdPromotionPopupSearch', '.lsd-promotion-popup-search', function ()
        {
            schedulePopupSearch();
        })
        .off('change.lsdPromotionPopupCategory', '.lsd-promotion-popup-category')
        .on('change.lsdPromotionPopupCategory', '.lsd-promotion-popup-category', function ()
        {
            fetchPopupListings(true);
        })
        .off('click.lsdPromotionSubmit', '.lsd-promotion-submit-checkout')
        .on('click.lsdPromotionSubmit', '.lsd-promotion-submit-checkout', function (event)
        {
            event.preventDefault();
            submitModalCheckout($(this));
        });

        updateLabelCount();
        syncListingSelectionState();
        setModalMode(defaultTab);
        switchTab(defaultTab);
        $root.data('lsdPromotionsReady', true);
    });
};

if (typeof jQuery !== 'undefined')
{
    jQuery(function ($)
    {
        window.lsdDashboardInitPromotions($(document));
    });
}

window.lsdDashboardInitRecaptcha = function (root)
{
    if (typeof window.grecaptcha === 'undefined' || typeof window.grecaptcha.render !== 'function') return;

    const $root = root && root.length ? root : jQuery(document);
    $root.find('.g-recaptcha').each(function ()
    {
        const $field = jQuery(this);
        if ($field.data('lsdRecaptchaReady') || $field.children().length) return;

        const sitekey = ($field.data('sitekey') || '').toString();
        if (!sitekey) return;

        const widgetId = window.grecaptcha.render(this, {sitekey: sitekey});
        $field.data('lsdRecaptchaWidgetId', widgetId);
        $field.data('lsdRecaptchaReady', true);
    });
};

window.lsdResetRecaptcha = function (form)
{
    const $form = form && form.jquery ? form : jQuery(form);
    const $recaptcha = $form.find('.g-recaptcha').first();
    if (typeof window.grecaptcha === 'undefined' || !$recaptcha.length) return;

    const widgetId = $recaptcha.data('lsdRecaptchaWidgetId');
    if (typeof widgetId !== 'undefined') window.grecaptcha.reset(widgetId);
    else window.grecaptcha.reset();
};

// Listdom DASHBOARD PLUGIN
(function ($) {
    $.fn.listdomDashboard = function (options) {
        // Default Options
        let settings = $.extend(
            {
                // These are the defaults.
                ajax_url: 0,
            },
            options
        );

        let $dashboard = this.first();
        if (!$dashboard.length) $dashboard = $("#lsd_dashboard");
        if (!$dashboard.length) return this;
        const messages = settings.messages || {};

        window.lsdDashboardApplySidebar($dashboard);
        setListeners();

        function setListeners() {
            $dashboard
            .off("click.lsdDashboardDelete", ".lsd-dashboard-action-delete")
            .on("click.lsdDashboardDelete", ".lsd-dashboard-action-delete", function () {
                remove($(this));
            });

            $dashboard
            .off("click.lsdDashboardStatus", ".lsd-dashboard-action-status")
            .on("click.lsdDashboardStatus", ".lsd-dashboard-action-status", function (e) {
                e.preventDefault();
                changeStatus($(this));
            });

            $dashboard
            .off("click.lsdDashboardScheduleOpen", ".lsd-dashboard-schedule-open")
            .on("click.lsdDashboardScheduleOpen", ".lsd-dashboard-schedule-open", function (e) {
                e.preventDefault();
                const selector = $(this).data("modal");
                const $modal = $dashboard.find(selector).first();
                const $listingActions = $(this).closest(".lsd-dashboard-listing-actions");
                if ($modal.length && $listingActions.length && !$modal.parent().is($listingActions)) {
                    $listingActions.append($modal);
                }
                if ($modal.length && typeof window.lsdInitFlatpickr === "function") window.lsdInitFlatpickr($modal);
                if ($modal.length) ListdomModal.open($modal, { appendToBody: false });
            });

            $dashboard
            .off("click.lsdDashboardVisibilityOpen", ".lsd-dashboard-visibility-open")
            .on("click.lsdDashboardVisibilityOpen", ".lsd-dashboard-visibility-open", function (e) {
                e.preventDefault();
                const selector = $(this).data("modal");
                const $modal = $dashboard.find(selector).first();
                const $listingActions = $(this).closest(".lsd-dashboard-listing-actions");
                if ($modal.length && $listingActions.length && !$modal.parent().is($listingActions)) {
                    $listingActions.append($modal);
                }
                if ($modal.length && typeof window.lsdInitFlatpickr === "function") window.lsdInitFlatpickr($modal);
                if ($modal.length) ListdomModal.open($modal, { appendToBody: false });
            });

            $dashboard
            .off("click.lsdDashboardScheduleCancel", ".lsd-dashboard-schedule-cancel")
            .on("click.lsdDashboardScheduleCancel", ".lsd-dashboard-schedule-cancel", function (e) {
                e.preventDefault();
                ListdomModal.close($(this).closest(".lsd-modal"));
            });

            $dashboard
            .off("click.lsdDashboardVisibilityCancel", ".lsd-dashboard-visibility-cancel")
            .on("click.lsdDashboardVisibilityCancel", ".lsd-dashboard-visibility-cancel", function (e) {
                e.preventDefault();
                ListdomModal.close($(this).closest(".lsd-modal"));
            });

            $dashboard
            .off("click.lsdDashboardScheduleSave", ".lsd-dashboard-schedule-save")
            .on("click.lsdDashboardScheduleSave", ".lsd-dashboard-schedule-save", function (e) {
                e.preventDefault();
                saveSchedule($(this));
            });

            $dashboard
            .off("click.lsdDashboardVisibilitySave", ".lsd-dashboard-visibility-save")
            .on("click.lsdDashboardVisibilitySave", ".lsd-dashboard-visibility-save", function (e) {
                e.preventDefault();
                saveVisibility($(this));
            });
        }

        function remove($btn) {
            if ($btn.data("loading")) return;

            let confirm = $btn.data("confirm");
            if (confirm === 0) {
                $btn.data("confirm", 1);
                $btn.addClass("lsd-need-confirm");

                setTimeout(function () {
                    $btn.data("confirm", 0);
                    $btn.removeClass("lsd-need-confirm");
                }, 10000);

                return;
            }

            $btn.data("loading", 1);
            const $menu = $btn.closest(".lsd-actions-menu");
            $menu.trigger("lsd:actions-menu:lock");
            const loader = new ListdomButtonLoader($btn);
            loader.start($btn.text().trim());
            $dashboard.fadeTo(200, 0.7);

            let id = $btn.data("id");

            $.ajax({
                url: settings.ajax_url,
                data:
                    "action=lsd_dashboard_listing_delete&id=" +
                    id +
                    "&_lsdnonce=" +
                    settings.nonce,
                dataType: "json",
                type: "post",
                success: function (response) {
                    if (response.success === 1) {
                        let $listing = $dashboard.find('[data-listing-id="' + id + '"]');
                        $listing.remove();

                        const hasStatusFilter = new URL(window.location.href).searchParams.has("status");
                        if (hasStatusFilter) $listing.remove();
                        else window.location.reload();
                    } else showStatusError(response && response.message ? response.message : messages.delete);
                },
                error: function () {
                    showStatusError(messages.delete);
                },
                complete: function () {
                    $btn.data("loading", 0);
                    loader.stop();
                    $menu.trigger("lsd:actions-menu:unlock");

                    // Loading Style
                    $dashboard.fadeTo(200, 1);
                }
            });
        }

        function changeStatus($btn) {
            if ($btn.data("loading")) return;
            $btn.data("loading", 1);
            const $menu = $btn.closest(".lsd-actions-menu");
            $menu.trigger("lsd:actions-menu:lock");
            const loader = new ListdomButtonLoader($btn);
            loader.start($btn.text().trim());
            $dashboard.fadeTo(200, 0.7);

            $.ajax({
                url: settings.ajax_url,
                data: {
                    action: "lsd_dashboard_listing_status",
                    id: $btn.data("id"),
                    status_action: $btn.data("status-action"),
                    _lsdnonce: settings.nonce,
                },
                dataType: "json",
                type: "post",
                complete: function () {
                    $btn.data("loading", 0);
                    loader.stop();
                    $menu.trigger("lsd:actions-menu:unlock");
                    $dashboard.fadeTo(200, 1);
                },
                success: function (response) {
                    if (response.success === 1) {
                        const hasStatusFilter = new URL(window.location.href).searchParams.has("status");
                        if (hasStatusFilter) $dashboard.find('[data-listing-id="' + $btn.data("id") + '"]').remove();
                        else window.location.reload();
                    } else showStatusError(response && response.message ? response.message : messages.status);
                },
                error: function () {
                    showStatusError(messages.status);
                }
            });
        }

        function showStatusError(message) {
            message = message || messages.status;

            if (typeof window.listdom_notify === "function") {
                window.listdom_notify(message, "lsd-error");
                return;
            }

            window.alert(message);
        }

        function saveSchedule($btn) {
            if ($btn.data("loading")) return;
            const $modal = $btn.closest(".lsd-modal");
            const datetime = $modal.find(".lsd-dashboard-schedule-datetime").val();
            const $message = $modal.find(".lsd-dashboard-schedule-message");
            $btn.data("loading", 1);
            const loader = new ListdomButtonLoader($btn);
            loader.start($btn.text().trim());
            $message.addClass("lsd-util-hide").text("");

            $.ajax({
                url: settings.ajax_url,
                data: {
                    action: "lsd_dashboard_listing_schedule",
                    id: $btn.data("id"),
                    datetime: datetime,
                    _lsdnonce: $btn.data("nonce"),
                },
                dataType: "json",
                type: "post",
                success: function (response) {
                    if (response && response.success === 1) {
                        ListdomModal.close($modal);
                        window.location.reload();
                    } else {
                        $message.removeClass("lsd-util-hide").text(response && response.message ? response.message : messages.schedule);
                    }
                },
                error: function () {
                    $message.removeClass("lsd-util-hide").text(messages.schedule);
                },
                complete: function () {
                    $btn.data("loading", 0);
                    loader.stop();
                }
            });
        }

        function saveVisibility($btn) {
            if ($btn.data("loading")) return;
            const $modal = $btn.closest(".lsd-modal");
            const visibleFrom = $modal.find("[name=\"lsd[visible_from]\"]").val();
            const visibleUntil = $modal.find("[name=\"lsd[visible_until]\"]").val();
            const $message = $modal.find(".lsd-dashboard-visibility-message");
            $btn.data("loading", 1);
            const loader = new ListdomButtonLoader($btn);
            loader.start($btn.text().trim());
            $message.addClass("lsd-util-hide").text("");

            $.ajax({
                url: settings.ajax_url,
                data: {
                    action: "lsd_dashboard_listing_visibility",
                    id: $btn.data("id"),
                    visible_from: visibleFrom,
                    visible_until: visibleUntil,
                    _lsdnonce: $btn.data("nonce"),
                },
                dataType: "json",
                type: "post",
                success: function (response) {
                    if (response && response.success === 1) {
                        ListdomModal.close($modal);
                        window.location.reload();
                    } else {
                        $message.removeClass("lsd-util-hide").text(response && response.message ? response.message : messages.visibility);
                    }
                },
                error: function () {
                    $message.removeClass("lsd-util-hide").text(messages.visibility);
                },
                complete: function () {
                    $btn.data("loading", 0);
                    loader.stop();
                }
            });
        }

        return this;
    };
})(jQuery);

// Listdom DASHBOARD FORM PLUGIN
(function ($) {
    $.fn.listdomDashboardForm = function (options) {
        // Default Options
        const settings = $.extend(
            {
                // These are the defaults.
                ajax_url: 0,
            },
            options
        );

        const $source = this.first();
        let $dashboard = $source.closest('.lsd-dashboard');
        if (!$dashboard.length && $source.is('.lsd-dashboard')) $dashboard = $source;
        if (!$dashboard.length) $dashboard = $('.lsd-dashboard').has('form.lsd-dashboard-form').first();
        let $form = $source.is('form.lsd-dashboard-form') ? $source : $dashboard.find('form.lsd-dashboard-form').first();
        window.lsdDashboardApplySidebar($dashboard);
        let $featured_image_input = $dashboard.find('input[name="lsd[featured_image]"]');
        let $featured_image_alt = $dashboard.find('[id^="lsd_featured_image_alt"]');
        let $featured_image_upload = $dashboard.find('[id^="lsd_featured_image_file"]');
        let $gallery_upload = $dashboard.find('input[id^="lsd_listing_gallery_uploader"]');
        let $featured_image_preview = $dashboard.find('[id^="lsd_dashboard_featured_image_preview"]');
        let $featured_image_container = $dashboard.find('[id^="lsd_dashboard_featured_image_placeholder"]');
        let $featured_image_remove = $dashboard.find('[id^="lsd_featured_image_remove_button"]');
        let $multiline_select = $dashboard.find(".lsd-select-multiple");
        let $submitMirrorStatus = $form.find(".lsd-dashboard-submit-mirror-status");
        let $submitRealStatus = $form.find(".lsd-dashboard-submit-real-status");
        let $submitMirrorConsent = $form.find(".lsd-dashboard-submit-mirror-consent");
        let $submitRealConsent = $form.find(".lsd-dashboard-submit-real-consent");
        let ajax = false;
        let syncDashboardSubmitFieldsInProgress = false;
        const aspectRatioTolerance = 0.05;

        function parseAspectRatio(value) {
            if (!value || typeof value !== "string") return null;

            const trimmed = value.trim();
            if (!trimmed || trimmed === "none") return null;

            const parts = trimmed.split(":");
            if (parts.length !== 2) return null;

            const width = parseFloat(parts[0]);
            const height = parseFloat(parts[1]);

            if (!width || !height || Number.isNaN(width) || Number.isNaN(height)) return null;

            return width / height;
        }

        function isAspectRatioAllowed(width, height, ratio, tolerance) {
            if (!ratio || !width || !height) return true;
            const actual = width / height;
            return Math.abs(actual - ratio) / ratio <= tolerance;
        }

        function getImageDimensions(file) {
            return new Promise(function (resolve, reject) {
                if (!file || !file.type || file.type.indexOf("image") !== 0) {
                    reject(new Error("invalid_file"));
                    return;
                }

                const image = new Image();
                const urlCreator = window.URL || window.webkitURL;
                const objectUrl = urlCreator ? urlCreator.createObjectURL(file) : null;

                image.onload = function () {
                    const width = image.naturalWidth || image.width;
                    const height = image.naturalHeight || image.height;
                    if (objectUrl && urlCreator) urlCreator.revokeObjectURL(objectUrl);

                    if (!width || !height) {
                        reject(new Error("invalid_dimensions"));
                        return;
                    }

                    resolve({ width: width, height: height });
                };

                image.onerror = function () {
                    if (objectUrl && urlCreator) urlCreator.revokeObjectURL(objectUrl);
                    reject(new Error("load_error"));
                };

                if (objectUrl) image.src = objectUrl;
                else reject(new Error("no_url"));
            });
        }

        function fallbackGalleryPlaceholder(context) {
            let $containers;

            if (typeof context !== "undefined" && context !== null) {
                $containers = $(context);

                if ($containers.is(".lsd-listing-gallery-container")) {
                    // Already the container
                } else {
                    $containers = $containers.closest(".lsd-listing-gallery-container");
                }
            } else {
                $containers = $(".lsd-listing-gallery-container");
            }

            if (!$containers.length) return;

            $containers.each(function () {
                const $container = $(this);
                const $list = $container.find(".lsd-listing-gallery");
                const $placeholder = $container.find(".lsd-gallery-placeholder");
                const $removeButton = $container.find(".lsd-remove-gallery-button");
                const $addMoreButton = $container.find(".lsd-gallery-add-more-button");

                if (!$list.length || !$placeholder.length) return;

                const hasItems = $list.find("li").length > 0;

                if (hasItems) {
                    $list.removeClass("lsd-util-hide");
                    $placeholder.addClass("lsd-util-hide");
                    $removeButton.removeClass("lsd-util-hide");
                    $addMoreButton.removeClass("lsd-util-hide");
                } else {
                    $list.addClass("lsd-util-hide");
                    $placeholder.removeClass("lsd-util-hide");
                    $removeButton.addClass("lsd-util-hide");
                    $addMoreButton.addClass("lsd-util-hide");
                }
            });
        }

        if (typeof window.lsdUpdateGalleryPlaceholder !== "function") {
            window.lsdUpdateGalleryPlaceholder = fallbackGalleryPlaceholder;
        }

        function updateGalleryPlaceholder(context) {
            if (typeof window.lsdUpdateGalleryPlaceholder === "function") {
                window.lsdUpdateGalleryPlaceholder(context);
            }
        }

        function bindGalleryRemoveHandler($lists) {
            if (!$lists || !$lists.length) return;

            $lists
                .off("click.lsdGalleryRemove", ".lsd-remove-gallery-single-button")
                .on("click.lsdGalleryRemove", ".lsd-remove-gallery-single-button", function (event) {
                    event.preventDefault();

                    const $item = $(this).closest("li");
                    if (!$item.length) return;

                    const $list = $item.closest(".lsd-listing-gallery");

                    $item.remove();
                    updateGalleryPlaceholder($list);
                });
        }

        updateGalleryPlaceholder();
        bindGalleryRemoveHandler($dashboard.find(".lsd-listing-gallery"));

        function syncDashboardEditors() {
            if (
                typeof window.tinymce !== "undefined" &&
                window.tinymce &&
                typeof window.tinymce.triggerSave === "function"
            ) {
                window.tinymce.triggerSave();
                return;
            }

            if (
                typeof window.tinyMCE !== "undefined" &&
                window.tinyMCE &&
                typeof window.tinyMCE.triggerSave === "function"
            ) {
                window.tinyMCE.triggerSave();
            }
        }

        function clearFieldMessages() {
            const $featuredAlert = $dashboard.find('[id^="lsd_listing_featured_image_message"]');
            if ($featuredAlert.length) $featuredAlert.html("");

            if ($form.length) {
                $form.find('.lsd-attribute-image').each(function () {
                    const $wrapper = $(this);
                    $wrapper.removeClass('lsd-attribute-error');
                    $wrapper.find('.lsd-imagepicker-image-placeholder').removeClass('lsd-attribute-error');
                    $wrapper.find('.lsd-attribute-image-message').html('');
                });

                $form.find('.lsd-attribute-file').each(function () {
                    const $wrapper = $(this);
                    $wrapper.removeClass('lsd-attribute-error');
                    $wrapper.find('.lsd-imagepicker-image-placeholder').removeClass('lsd-attribute-error');
                    $wrapper.find('.lsd-attribute-file-message').html('');
                });
            }
        }

        function applyFieldMessages(data) {
            clearFieldMessages();
            if (!data) return;

            const $featuredAlert = $dashboard.find('[id^="lsd_listing_featured_image_message"]');
            if (data.featured_image && $featuredAlert.length) {
                if (typeof listdom_alertify === 'function') $featuredAlert.html(listdom_alertify(data.featured_image, "lsd-error"));
                else $featuredAlert.text(data.featured_image);

                setTimeout(function () {
                    $featuredAlert.html("");
                }, 9000);
            }

            if (data.attribute_images && typeof data.attribute_images === 'object') {
                Object.keys(data.attribute_images).forEach(function (slug) {
                    const message = data.attribute_images[slug];
                    const $input = $form.find('[name="lsd[attributes][' + slug + ']"]');
                    if (!$input.length) return;

                    const $wrapper = $input.closest('.lsd-attribute-image');
                    const $placeholder = $form.find('[id="' + $input.attr('id') + '_img"]');
                    const $alert = $wrapper.find('.lsd-attribute-image-message');

                    if ($alert.length) {
                        if (typeof listdom_alertify === 'function') $alert.html(listdom_alertify(message, 'lsd-error'));
                        else $alert.text(message);
                    }

                    $wrapper.addClass('lsd-attribute-error');
                    if ($placeholder.length) $placeholder.addClass('lsd-attribute-error');

                    setTimeout(function () {
                        if ($alert.length) $alert.html('');
                    }, 9000);
                });
            }

            if (data.attribute_files && typeof data.attribute_files === 'object') {
                Object.keys(data.attribute_files).forEach(function (slug) {
                    const message = data.attribute_files[slug];
                    const $input = $form.find('[name="lsd[attributes][' + slug + ']"]');
                    if (!$input.length) return;

                    const $wrapper = $input.closest('.lsd-attribute-file');
                    const $placeholder = $form.find('[id="' + $input.attr('id') + '_img"]');
                    const $alert = $wrapper.find('.lsd-attribute-file-message');

                    if ($alert.length) {
                        if (typeof listdom_alertify === 'function') $alert.html(listdom_alertify(message, 'lsd-error'));
                        else $alert.text(message);
                    }

                    $wrapper.addClass('lsd-attribute-error');
                    if ($placeholder.length) $placeholder.addClass('lsd-attribute-error');

                    setTimeout(function () {
                        if ($alert.length) $alert.html('');
                    }, 9000);
                });
            }
        }

        function syncDashboardSubmitMirrors() {
            if ($submitRealStatus.length) {
                syncDashboardSubmitStatus($submitRealStatus.first().val());
            } else if ($submitMirrorStatus.length) {
                syncDashboardSubmitStatus($submitMirrorStatus.first().val());
            }

            if ($submitRealConsent.length) {
                syncDashboardSubmitConsent($submitRealConsent.first().is(":checked"));
            } else if ($submitMirrorConsent.length) {
                syncDashboardSubmitConsent($submitMirrorConsent.first().is(":checked"));
            }
        }

        function setDashboardSubmitStatusValue($elements, value) {
            if (!$elements.length) return;

            $elements.each(function () {
                const $element = $(this);

                if ($element.val() !== value) $element.val(value);
                if ($element.data("select2")) $element.trigger("change.select2");
            });
        }

        function syncDashboardSubmitStatus(value) {
            if (syncDashboardSubmitFieldsInProgress) return;

            syncDashboardSubmitFieldsInProgress = true;

            setDashboardSubmitStatusValue($submitRealStatus, value);
            setDashboardSubmitStatusValue($submitMirrorStatus, value);

            syncDashboardSubmitFieldsInProgress = false;
        }

        function syncDashboardSubmitConsent(checked) {
            if (syncDashboardSubmitFieldsInProgress) return;

            syncDashboardSubmitFieldsInProgress = true;

            if ($submitRealConsent.length) $submitRealConsent.prop("checked", checked);
            if ($submitMirrorConsent.length) $submitMirrorConsent.prop("checked", checked);

            syncDashboardSubmitFieldsInProgress = false;
        }

        setListeners();

        function setListeners() {
            $form.off("submit").on("submit", function (event) {
                event.preventDefault();
                save();
            });

            $featured_image_upload.off("change").on("change", function () {
                featured_image_upload();
            });

            $featured_image_remove.off("click").on("click", function () {
                featured_image_remove();
            });

            $gallery_upload.off("change").on("change", function () {
                gallery_upload();
            });

            $multiline_select.select2();

            if ($submitMirrorStatus.length && $submitRealStatus.length) {
                $submitMirrorStatus.add($submitRealStatus)
                    .off("change.lsdDashboardSubmitMirror")
                    .on("change.lsdDashboardSubmitMirror", function () {
                        syncDashboardSubmitStatus($(this).val());
                    });
            }

            if ($submitMirrorConsent.length && $submitRealConsent.length) {
                $submitMirrorConsent.add($submitRealConsent)
                    .off("change.lsdDashboardSubmitMirror input.lsdDashboardSubmitMirror")
                    .on("change.lsdDashboardSubmitMirror input.lsdDashboardSubmitMirror", function () {
                        syncDashboardSubmitConsent($(this).is(":checked"));
                    });
            }

            syncDashboardSubmitMirrors();
        }

        function save() {
            // Message
            const $message = $dashboard.find('[id^="lsd_dashboard_form_message"]');

            // Hide the Message
            $message.html("");

            // Validate required attributes
            let isValid = true;

            // Validate required checkbox groups
            $('.lsd-attribute-checkbox[data-required="1"]:visible', $form).each(function () {
                const $group = $(this);
                const $checkboxes = $group.find('input[type="checkbox"]');
                const isChecked = $checkboxes.is(':checked');
                const requiredMessage = $group.data('required-message');

                if (!isChecked) {
                    isValid = false;
                    $group.addClass('lsd-attribute-error');
                    if ($group.find('.lsd-attribute-error-msg').length === 0) {
                        $group.append('<div class="lsd-attribute-error-msg lsd-alert lsd-error">' + requiredMessage + '</div>');
                    }
                } else {
                    $group.removeClass('lsd-attribute-error');
                    $group.find('.lsd-attribute-error-msg').remove();
                }
            });

            // Validate required radio groups
            $('.lsd-attribute-radio[data-required="1"]:visible', $form).each(function () {
                const $group = $(this);
                const $radios = $group.find('input[type="radio"]');
                const isSelected = $radios.is(':checked');
                const requiredMessage = $group.data('required-message');

                if (!isSelected) {
                    isValid = false;
                    $group.addClass('lsd-attribute-error');
                    if ($group.find('.lsd-attribute-error-msg').length === 0) {
                        $group.append('<div class="lsd-attribute-error-msg lsd-alert lsd-error">' + requiredMessage + '</div>');
                    }
                } else {
                    $group.removeClass('lsd-attribute-error');
                    $group.find('.lsd-attribute-error-msg').remove();
                }
            });

            // Validate required image fields
            $('.lsd-attribute-image[data-required="1"]:visible', $form).each(function () {
                const $this = $(this);
                const $input = $(this).find('input[type=hidden]');
                const value = $input.val();
                const requiredMessage = $this.data('required-message');
                const $placeholder = $form.find('[id="' + $input.attr('id') + '_img"]');

                if (!value) {
                    isValid = false;
                    $placeholder.addClass('lsd-attribute-error');
                    if ($placeholder.next('.lsd-attribute-error-msg').length === 0) {
                        $placeholder.after('<div class="lsd-attribute-error-msg lsd-alert lsd-error">' + requiredMessage + '</div>');
                    }
                } else {
                    $placeholder.removeClass('lsd-attribute-error');
                    $placeholder.next('.lsd-attribute-error-msg').remove();
                }
            });

            // Validate required file fields
            $('.lsd-attribute-file[data-required="1"]:visible', $form).each(function () {
                const $this = $(this);
                const $input = $(this).find('input[type=hidden]');
                const value = $input.val();
                const requiredMessage = $this.data('required-message') || 'Please select a file.';
                const $placeholder = $form.find('[id="' + $input.attr('id') + '_img"]');

                if (!value) {
                    isValid = false;
                    $placeholder.addClass('lsd-attribute-error');
                    if ($placeholder.next('.lsd-attribute-error-msg').length === 0) {
                        $placeholder.after('<div class="lsd-attribute-error-msg lsd-alert lsd-error">' + requiredMessage + '</div>');
                    }
                } else {
                    $placeholder.removeClass('lsd-attribute-error');
                    $placeholder.next('.lsd-attribute-error-msg').remove();
                }
            });

            if (!isValid) {
                const $firstError = $form.find('.lsd-attribute-error:visible:first');
                if ($firstError.length) {
                    $('html, body').animate(
                        {
                            scrollTop: $firstError.offset().top - 100,
                        },
                        300
                    );
                }
                return;
            }

            clearFieldMessages();

            // Add loading Class to the form
            $form.addClass("lsd-loading");

            // Loading Style
            $dashboard.fadeTo(200, 0.7);

            // Sync TinyMCE editor content without affecting scroll position
            syncDashboardEditors();

            // Abort previous request
            if (ajax) ajax.abort();

            const data = $form.serialize();
            ajax = $.ajax({
                type: "POST",
                url: settings.ajax_url,
                data: data,
                dataType: "JSON",
                success: function (response) {
                    // Remove the Loading Class from the Form
                    $form.removeClass("lsd-loading");

                    if (response.success === 1) {
                        // Show the message
                        $message.html(listdom_alertify(response.message, "lsd-success"));

                        // Set the event id
                        $dashboard.find('[id^="lsd_dashboard_id"]').val(response.data.id);

                        // Labelize Addon
                        const $labelize = $dashboard.find('.lsd-labelize-button');
                        if ($labelize.length) {
                            // Set Listing ID
                            $labelize.data("id", response.data.id);

                            // Hide Message
                            $dashboard.find(".lsd-labelize-metabox .lsd-labelize-message").addClass(
                                "lsd-util-hide"
                            );

                            // Show Button
                            $labelize.removeClass("lsd-util-hide");
                        }
                    } else {
                        // Show the message
                        $message.html(listdom_alertify(response.message, "lsd-error"));
                    }

                    // Reset Recaptcha
                    if (typeof window.lsdResetRecaptcha === 'function') window.lsdResetRecaptcha($form);

                    // Loading Style
                    $dashboard.fadeTo(200, 1);
                },
                error: function () {
                    // Remove the Loading Class from the Form
                    $form.removeClass("lsd-loading");

                    // Loading Style
                    $dashboard.fadeTo(200, 1);
                },
            });
        }

        function featured_image_upload() {
            // Alert
            let $alert = $dashboard.find('[id^="lsd_listing_featured_image_message"]');

            // Wrapper
            let $wrapper = $dashboard.find(".lsd-dashboard-featured-image");

            const file = $featured_image_upload.prop("files")[0];
            if (!file) return;

            const ratioLabel = ($featured_image_upload.data("aspectRatio") || "").toString().trim();
            const ratioValue = parseAspectRatio(ratioLabel);

            const aspectMessage =
                ($featured_image_upload.data("aspectMessage") || "").toString().trim() ||
                (ratioLabel ? "Please upload an image with an aspect ratio close to " + ratioLabel + "." : "");

            if (ratioValue) {
                getImageDimensions(file)
                    .then(function (dimensions) {
                        if (
                            !isAspectRatioAllowed(
                                dimensions.width,
                                dimensions.height,
                                ratioValue,
                                aspectRatioTolerance
                            )
                        ) {
                            const message = aspectMessage || "The image does not match the required aspect ratio.";
                            $featured_image_upload.val("");
                            $alert.html(listdom_alertify(message, "lsd-error"));
                            setTimeout(function () {
                                $alert.html("");
                            }, 9000);
                            return;
                        }

                        featured_image_upload_request(file, $wrapper, $alert);
                    })
                    .catch(function () {
                        const message = aspectMessage || "Unable to validate the image aspect ratio.";
                        $featured_image_upload.val("");
                        $alert.html(listdom_alertify(message, "lsd-error"));
                        setTimeout(function () {
                            $alert.html("");
                        }, 9000);
                    });

                return;
            }

            featured_image_upload_request(file, $wrapper, $alert);
        }

        function featured_image_upload_request(file, $wrapper, $alert) {
            // Loading Style
            $wrapper.addClass("lsd-loading");

            let fd = new FormData();
            fd.append("action", "lsd_dashboard_listing_upload_featured_image");
            fd.append("_wpnonce", settings.nonce);
            fd.append("file", file);

            // Empty Alert
            $alert.html("");

            $.ajax({
                url: settings.ajax_url,
                type: "POST",
                data: fd,
                dataType: "json",
                processData: false,
                contentType: false,
            }).done(function (response) {
                // Loading Style
                $wrapper.removeClass("lsd-loading");

                if (response.success) {
                    const $emptyState = $featured_image_container.find('.lsd-image-placeholder-empty');

                    $featured_image_input.val(response.data.attachment_id);
                    $featured_image_upload.val("");
                    $featured_image_alt.attr("placeholder", response.data.alt || $featured_image_alt.data("defaultPlaceholder") || "");
                    $featured_image_preview.html('<img src="' + response.data.url + '" alt="">').removeClass('lsd-util-hide');
                    $featured_image_container.addClass('lsd-image-placeholder-has-image');
                    $emptyState.addClass('lsd-util-hide');
                    $featured_image_remove.removeClass("lsd-util-hide");

                    $alert.html(listdom_alertify(response.message, "lsd-success"));
                } else {
                    const $emptyState = $featured_image_container.find('.lsd-image-placeholder-empty');

                    $featured_image_input.val('');
                    $featured_image_upload.val("");
                    $featured_image_preview.html('').addClass('lsd-util-hide');
                    $featured_image_container.removeClass('lsd-image-placeholder-has-image');
                    $emptyState.removeClass('lsd-util-hide');
                    $featured_image_remove.addClass('lsd-util-hide');

                    $alert.html(listdom_alertify(response.message, "lsd-error"));
                }

                // Empty Alert
                setTimeout(function () {
                    $alert.html("");
                }, 9000);
            });
        }

        function featured_image_remove() {
            const $emptyState = $featured_image_container.find('.lsd-image-placeholder-empty');

            $featured_image_input.val("");
            $featured_image_preview.html("").addClass('lsd-util-hide');
            $featured_image_container.removeClass('lsd-image-placeholder-has-image');
            $emptyState.removeClass('lsd-util-hide');
            $featured_image_remove.addClass("lsd-util-hide");
        }

        function gallery_upload() {
            // Alert
            let $alert = $dashboard.find('[id^="lsd_listing_gallery_uploader_message"]');

            const targetSelector = $gallery_upload.data("for");
            let $target = targetSelector && targetSelector.charAt(0) === "#"
                ? $dashboard.find('[id="' + targetSelector.substring(1) + '"]')
                : $dashboard.find(targetSelector);
            let $wrapper = $target.closest(".lsd-listing-gallery-container");
            if (!$wrapper.length) $wrapper = $dashboard.find(".lsd-listing-gallery-container");
            let name = $gallery_upload.data("name");
            let files = $gallery_upload.prop("files");
            let ins = files.length;

            bindGalleryRemoveHandler($target);

            // Empty Alert
            $alert.html("");

            let maxImages = parseInt($gallery_upload.data("max-images"), 10);
            if (isNaN(maxImages)) maxImages = 0;

            let currentCount = $target.find("li").length;

            if (maxImages > 0) {
                let remaining = maxImages - currentCount;

                if (remaining <= 0) {
                    let message = $gallery_upload.data("max-images-message");
                    if (!message) message = "You can upload up to " + maxImages + " gallery images.";
                    else message = message.replace("%s", maxImages);

                    $gallery_upload.val("");
                    $alert.html(listdom_alertify(message, "lsd-error"));

                    setTimeout(function () {
                        $alert.html("");
                    }, 60000);

                    return;
                }

                if (ins > remaining) {
                    let message = $gallery_upload.data("max-images-remaining-message");
                    if (!message) message = "You can only upload " + remaining + " more image(s).";
                    else message = message.replace("%s", remaining);

                    $gallery_upload.val("");
                    $alert.html(listdom_alertify(message, "lsd-error"));

                    setTimeout(function () {
                        $alert.html("");
                    }, 60000);

                    return;
                }
            }

            const ratioLabel = ($gallery_upload.data("aspectRatio") || $wrapper.data("aspectRatio") || "")
                .toString()
                .trim();
            const ratioValue = parseAspectRatio(ratioLabel);
            const aspectMessage =
                ($gallery_upload.data("aspectMessage") || $wrapper.data("aspectMessage") || "").toString().trim() ||
                (ratioLabel ? "Please upload images with an aspect ratio close to " + ratioLabel + "." : "");

            if (ratioValue && ins > 0) {
                validateGalleryAspectRatio(files, ratioValue, aspectMessage, $alert, $wrapper, $target, name);
                return;
            }

            gallery_upload_request($wrapper, $target, name, files, currentCount, $alert);
        }

        function validateGalleryAspectRatio(files, ratioValue, aspectMessage, $alert, $wrapper, $target, name) {
            const fileList = Array.from(files);
            let index = 0;

            const checkNext = function () {
                if (index >= fileList.length) {
                    gallery_upload_request($wrapper, $target, name, files, $target.find("li").length, $alert);
                    return;
                }

                const file = fileList[index];
                index += 1;

                getImageDimensions(file)
                    .then(function (dimensions) {
                        if (!isAspectRatioAllowed(dimensions.width, dimensions.height, ratioValue, aspectRatioTolerance)) {
                            const message = aspectMessage || "One or more images do not match the required aspect ratio.";
                            $gallery_upload.val("");
                            $alert.html(listdom_alertify(message, "lsd-error"));
                            setTimeout(function () {
                                $alert.html("");
                            }, 60000);
                            return;
                        }

                        checkNext();
                    })
                    .catch(function () {
                        const message = aspectMessage || "Unable to validate the image aspect ratio.";
                        $gallery_upload.val("");
                        $alert.html(listdom_alertify(message, "lsd-error"));
                        setTimeout(function () {
                            $alert.html("");
                        }, 60000);
                    });
            };

            checkNext();
        }

        function gallery_upload_request($wrapper, $target, name, files, currentCount, $alert) {
            // Loading Style
            $wrapper.addClass("lsd-loading");

            let fd = new FormData();
            fd.append("action", "lsd_dashboard_listing_upload_gallery");
            fd.append("_wpnonce", settings.nonce);

            // Append Images
            fd.append("existing_count", currentCount);

            $target.find('input[name="' + name + '"]').each(function () {
                const id = $(this).val();
                if (id) fd.append("existing_ids[]", id);
            });

            for (let x = 0; x < files.length; x++) fd.append("files[]", files[x]);

            $.ajax({
                url: settings.ajax_url,
                type: "POST",
                data: fd,
                dataType: "json",
                processData: false,
                contentType: false,
            }).done(function (response) {
                // Loading Style
                $wrapper.removeClass("lsd-loading");

                const hasData = Array.isArray(response.data) && response.data.length > 0;

                if (hasData) {
                    const customAlt = $target.data("customAlt") == 1;
                    const altLabel = $target.data("altLabel") || "Alt Text";
                    const altPlaceholder = $target.data("altPlaceholder") || "Optional image alt text";
                    const altIdSuffix = ($target.data("altIdSuffix") || "").toString();

                    response.data.map(function (attachment) {
                        const $item = $("<li>").attr("data-id", attachment.id);
                        $("<input>", {type: "hidden", name: name, value: attachment.id}).appendTo($item);
                        const $image = $("<div>", {class: "lsd-gallery-image"}).appendTo($item);
                        $("<img>", {src: attachment.url, alt: ""}).appendTo($image);
                        $("<div class=\"lsd-gallery-actions\"><i class=\"lsd-icon fas fa-trash-alt lsd-remove-gallery-single-button\"></i> <i class=\"lsd-icon fas fa-arrows-alt lsd-handler\"></i></div>").appendTo($image);

                        if (customAlt) {
                            const $altFields = $("<div>", {class: "lsd-gallery-alt-fields"}).appendTo($item);
                            const altId = "lsd_gallery_alt_" + attachment.id + altIdSuffix;
                            $("<label>", {for: altId, text: altLabel}).appendTo($altFields);
                            $("<input>", {
                                class: "lsd-admin-input lsd-gallery-alt-text",
                                type: "text",
                                name: "lsd[_gallery_alt][" + attachment.id + "]",
                                id: altId,
                                value: "",
                                placeholder: attachment.alt || altPlaceholder,
                            }).appendTo($altFields);
                        }

                        $target.append($item);
                    });

                    $alert.html(listdom_alertify(response.message, "lsd-success"));
                }

                if (!response.success || !hasData) {
                    $alert.html(listdom_alertify(response.message, "lsd-error"));
                }

                updateGalleryPlaceholder($target);

                // Empty Alert
                setTimeout(function () {
                    $alert.html("");
                }, 60000);
            });
        }
    };
})(jQuery);

// Listdom Dashboard Additional Categories
(function ($) {
    $.fn.AdditionalCategories = function(options)
    {
        const defaults = {post_id: '', children_only: '0', maximum: '', id_suffix: '', ajax_url: '', nonce: ''};

        return this.each(function()
        {
            const $wrapper = $(this);
            if (!$wrapper.length) return;

            const settings = $.extend({}, defaults, options || {});
            const childrenOnly = settings.children_only === '1';
            const maximum = settings.maximum === '' ? null : parseInt(settings.maximum, 10);
            const ajaxUrl = settings.ajax_url || '';
            const nonce = settings.nonce || '';
            const postId = parseInt(settings.post_id, 10) || 0;
            const idSuffix = (settings.id_suffix || '').toString();
            const namespace = '.lsdAddCat';

            const $form = $wrapper.closest('form');
            const $target = $wrapper.find('.lsd-additional-categories');
            const requiresPrimary = $wrapper.data('requires-primary') || '';
            const maximumMessage = $wrapper.data('maximum-message') || '';
            const $error = $wrapper.find('.lsd-alert.lsd-error');

            let request = null;
            let refreshTimer = null;

            const initSelect2 = function($elements)
            {
                if (!$elements || !$elements.length || typeof $.fn.select2 !== 'function') return;

                $elements.each(function()
                {
                    const $element = $(this);
                    const options = {width: '100%'};
                    const placeholder = $element.data('placeholder');

                    if (placeholder) options.placeholder = placeholder;

                    const $dropdownParent = $element.closest('.lsd-additional-categories-wrapper');
                    if ($dropdownParent.length) options.dropdownParent = $dropdownParent;

                    $element.select2(options);
                });
            };

            const currentPrimaryId = function()
            {
                const $select = $form.find('[id^="lsd_listing_category"]');
                if ($select.length)
                {
                    const val = parseInt($select.val(), 10);
                    return isNaN(val) ? 0 : val;
                }

                const $checked = $form.find('input[name="lsd[listing_category][]"]:checked');
                if ($checked.length)
                {
                    const val = parseInt($checked.first().val(), 10);
                    return isNaN(val) ? 0 : val;
                }

                return 0;
            };

            const collectSelected = function()
            {
                const selected = [];
                const $dropdown = $target.find('select.lsd-fd-taxonomies-dropdown');
                if ($dropdown.length)
                {
                    const values = $dropdown.val();
                    const normalized = Array.isArray(values) ? values : (typeof values === 'undefined' || values === null ? [] : [values]);

                    normalized.forEach(function(value)
                    {
                        const id = parseInt(value, 10);
                        if (id) selected.push(id);
                    });

                    return selected;
                }

                $target.find('input[type="checkbox"]:checked').each(function()
                {
                    const id = parseInt($(this).val(), 10);
                    if (id) selected.push(id);
                });

                return selected;
            };

            const selectedCount = function(selected)
            {
                return [...new Set(selected.filter(function(id) { return id !== currentPrimaryId(); }))].length;
            };

            let previous = collectSelected();
            if (maximum !== null && !isNaN(maximum))
            {
                $target.on('change' + namespace, 'select.lsd-fd-taxonomies-dropdown, input[type="checkbox"]', function()
                {
                    const selected = collectSelected();
                    if (selectedCount(selected) > maximum && selectedCount(selected) >= selectedCount(previous))
                    {
                        $target.find('select.lsd-fd-taxonomies-dropdown').val(previous.map(String)).trigger('change.select2');
                        $target.find('input[type="checkbox"]').each(function()
                        {
                            $(this).prop('checked', previous.includes(parseInt($(this).val(), 10)));
                        });
                        $error.text(maximumMessage).removeClass('lsd-util-hide');
                        return;
                    }

                    previous = selected;
                    $error.addClass('lsd-util-hide').empty();
                });
            }

            const showPrimaryMessage = function()
            {
                if (requiresPrimary)
                {
                    const markup = $('<p class="lsd-admin-description-tiny lsd-mb-0 lsd-mt-2"></p>').text(requiresPrimary).prop('outerHTML');
                    $target.html(markup);
                }
                else
                {
                    $target.empty();
                }
            };

            const refresh = function()
            {
                if (!childrenOnly) return;

                const primaryId = currentPrimaryId();

                if (!primaryId)
                {
                    if (request) request.abort();
                    $wrapper.removeClass('lsd-loading');
                    showPrimaryMessage();
                    return;
                }

                const selected = collectSelected();

                if (request) request.abort();
                if (!ajaxUrl || !nonce) return;

                $wrapper.addClass('lsd-loading');

                request = $.ajax({
                    url: ajaxUrl,
                    type: 'POST',
                    dataType: 'json',
                    data: {
                        action: 'lsd_refresh_additional_categories',
                        nonce: nonce,
                        post_id: postId,
                        primary_id: primaryId,
                        selected: selected,
                        id_suffix: idSuffix
                    },
                    success: function(response)
                    {
                        const html = response && response.data && typeof response.data.html !== 'undefined'
                            ? response.data.html
                            : (response && typeof response.html !== 'undefined' ? response.html : null);

                        if (html === null || typeof html === 'undefined') return;

                        $target.html(html);
                        initSelect2($target.find('.lsd-select-multiple'));
                        previous = collectSelected();
                        $error.addClass('lsd-util-hide').empty();
                    },
                    complete: function()
                    {
                        request = null;
                        $wrapper.removeClass('lsd-loading');
                    }
                });
            };

            const scheduleRefresh = function()
            {
                if (refreshTimer) clearTimeout(refreshTimer);

                refreshTimer = setTimeout(function()
                {
                    refreshTimer = null;
                    refresh();
                }, 0);
            };

            const bindPrimaryHandlers = function()
            {
                const $primarySelect = $form.find('[id^="lsd_listing_category"]');
                if ($primarySelect.length)
                {
                    $primarySelect
                    .off('change' + namespace + ' select2:select' + namespace + ' select2:unselect' + namespace + ' select2:clear' + namespace)
                    .on('change' + namespace, scheduleRefresh)
                    .on('select2:select' + namespace + ' select2:unselect' + namespace + ' select2:clear' + namespace, scheduleRefresh);
                }

                const $primaryCheckboxes = $form.find('input[name="lsd[listing_category][]"]');
                if ($primaryCheckboxes.length)
                {
                    $primaryCheckboxes.off('change' + namespace).on('change' + namespace, scheduleRefresh);
                }
            };

            if (childrenOnly)
            {
                bindPrimaryHandlers();
                if (currentPrimaryId()) refresh();
                else showPrimaryMessage();
            }

            const instance = {refresh: refresh};
            $wrapper.data('lsdAdditionalCategories', instance);
        });
    };
})(jQuery);

window.lsdDashboardInitAdditionalCategories = function (root) {
    const $root = root && root.length ? root : jQuery(document);

    $root.find('.lsd-additional-categories-dashboard-wrapper').each(function () {
        const $wrapper = jQuery(this);
        if ($wrapper.data('lsdAdditionalCategories')) return;

        $wrapper.AdditionalCategories({
            post_id: ($wrapper.data('postId') || '').toString(),
            children_only: ($wrapper.data('childrenOnly') || '0').toString(),
            maximum: $wrapper.attr('data-maximum') || '',
            id_suffix: ($wrapper.data('idSuffix') || '').toString(),
            ajax_url: ($wrapper.data('ajaxUrl') || '').toString(),
            nonce: ($wrapper.data('nonce') || '').toString()
        });
    });
};

// Listdom DASHBOARD NEW TAX FORM PLUGIN
(function ($) {
    $.fn.listdomDashboardTaxForm = function (options) {
        return this.each(function () {
            const $form = $(this);
            const $wrapper = $form.closest('.lsd-new-tax-wrapper');
            const tax = $wrapper.data("tax");

            const settings = $.extend(
                {
                    ajax_url: 0,
                    nonce: '',
                },
                options
            );

            let ajax = false;

            setListeners();

            function setListeners()
            {
                $form.find(".lsd_add_term_btn").off("click").on("click", function (e) {
                    e.preventDefault();
                    save('detailed');
                });

                $form.find(".lsd_add_express_term_btn").off("click").on("click", function (e) {
                    e.preventDefault();
                    save('express');
                });

                $form.find('.lsd_express_term_name').off('keydown').on('keydown', function (e) {
                    if (e.key === 'Enter') {
                        e.preventDefault();
                        save('express');
                    }
                });
            }

            function save(mode)
            {
                const $button = $form.find('button[type=submit]');
                const $message = $form.find('[id^="lsd_new_term_message_' + tax + '"]');
                $message.html("");

                let term_name = '';
                if (mode === 'express') term_name = $form.find('.lsd_express_term_name').val();
                else term_name = $form.find('.lsd_detailed_term_name').val();

                if (!term_name) {
                    $message.html(listdom_alertify("Term name is required.", "lsd-error"));
                    return;
                }

                if (ajax) ajax.abort();

                const originalHTML = $button.html();
                $button.prop('disabled', true).html('<i class="fas fa-spinner fa-spin"></i>');

                let data = {
                    action: 'lsd_dashboard_new_term',
                    mode: mode,
                    _wpnonce: settings.nonce,
                    taxonomy: tax,
                    term_name: term_name
                };

                if (mode === 'detailed')
                {
                    data.term_description = $form.find('.lsd_detailed_term_description').val();
                    data.term_parent = $form.find('.lsd_detailed_term_parent').val();
                    data.term_icon = $form.find('.lsd_icon').val();
                    data.term_color = $form.find('.lsd_color').val();
                }

                ajax = $.ajax({
                    type: "POST",
                    url: settings.ajax_url,
                    data: data,
                    dataType: "JSON",
                    success: function (response)
                    {
                        if (response.success === 1)
                        {
                            $message.html(listdom_alertify(response.message, "lsd-success"));

                            if (response.data && response.data.term_id) insert_term(response.data.term_id, response.data.term_name);

                            $form.find("input[type=text], textarea").val("");
                            $form.find("select").prop("selectedIndex", 0);

                            $button.prop('disabled', false).html(originalHTML);
                        }
                        else
                        {
                            $message.html(listdom_alertify(response.message, "lsd-error"));
                            $button.prop('disabled', false).html(originalHTML);
                        }
                    },
                    error: function (xhr, status, error)
                    {
                        $button.prop('disabled', false).html(originalHTML);
                        $message.html(listdom_alertify("AJAX request failed: " + error, "lsd-error"));
                    },
                });
            }

            function insert_term(id, name)
            {
                const containers = {
                    'listdom-category': '.lsd-dashboard-category',
                    'listdom-location': '.lsd-dashboard-locations',
                    'listdom-tag': '.lsd-dashboard-tags',
                    'listdom-feature': '.lsd-dashboard-features',
                    'listdom-label': '.lsd-dashboard-labels'
                };

                const $dashboard = $form.closest('.lsd-dashboard');
                const $container = $dashboard.length ? $dashboard.find(containers[tax]) : jQuery(containers[tax]);
                if (!$container.length) return;

                const $select = $container.find('select.lsd-fd-taxonomies-dropdown');
                if ($select.length)
                {
                    $select.each(function(){
                        jQuery(this).append(new Option(name, id, true, true)).trigger('change');
                    });
                    return;
                }

                const $ul = $container.find('ul.lsd-fd-taxonomies-checkboxes');
                if ($ul.length)
                {
                    const nameAttr = $ul.find('input[type=checkbox]').first().attr('name');
                    const inputId = ($ul.find('input[type=checkbox]').first().attr('id') || 'in-listdom-location-0').replace(/-\d+$/, '') + '-' + id;
                    const $checkbox = jQuery('<input>', {
                        type: 'checkbox',
                        name: nameAttr,
                        value: id,
                        id: inputId,
                        checked: true,
                    });
                    const $label = jQuery('<label>', {
                        class: 'selectit'
                    }).append($checkbox).append(' ' + name);
                    $ul.append(jQuery('<li>').append($label));
                }
            }
        });
    };

    window.lsdDashboardInitTaxonomyForms = function (root) {
        const $root = root && root.length ? root : $(document);

        if (typeof window.lsdDashboardInitTaxonomyModals === 'function') window.lsdDashboardInitTaxonomyModals($root);

        $root.find('.lsd-new-tax-wrapper').each(function () {
            const $wrapper = $(this);
            const tax = ($wrapper.data('tax') || '').toString();
            const $form = $wrapper.find('[id^="lsd_dashboard_new_term_' + tax + '"]').first();
            if (!$form.length) return;

            $form.listdomDashboardTaxForm({
                ajax_url: typeof lsd !== 'undefined' ? lsd.ajaxurl : '',
                nonce: ($wrapper.data('tax-nonce') || '').toString()
            });
        });
    };

    window.lsdDashboardInitTaxonomyModals = function (root) {
        const $root = root && root.length ? root : $(document);

        $root.filter('.lsd-new-tax-wrapper').add($root.find('.lsd-new-tax-wrapper')).each(function ()
        {
            const $wrapper = $(this);
            const tax = $wrapper.data('tax');
            const $modal = $wrapper.find('.lsd-dashboard-new-term-form').first();
            const $opener = $wrapper.find('[id^="lsd_show_create_taxonomy_form_' + tax + '"]');

            if ($modal.length)
            {
                $modal.off('listdom:modal:opened.listdomNewTax listdom:modal:closed.listdomNewTax');
                $modal.on('listdom:modal:closed.listdomNewTax', function ()
                {
                    $modal.find('[id^="lsd_new_term_message_' + tax + '"]').html('');
                });
            }

            $opener.off('click.listdomNewTax').on('click.listdomNewTax', function(e)
            {
                e.preventDefault();
                if (!$modal.length) return;

                if (typeof ListdomModal !== 'undefined')
                {
                    jQuery(window).off('click.listdomNewTaxFallback');
                    ListdomModal.open($modal);
                }
                else
                {
                    $modal.css('display', 'flex').hide().fadeIn(100);
                    if (typeof ListdomPageScroll !== 'undefined') ListdomPageScroll.stop();

                    jQuery(window)
                    .off('click.listdomNewTaxFallback')
                    .on('click.listdomNewTaxFallback', function (event)
                    {
                        if (jQuery(event.target).closest('.lsd-modal-content').length === 0 && jQuery(event.target).is('.lsd-modal'))
                        {
                            $modal.fadeOut(100, function ()
                            {
                                if (typeof ListdomPageScroll !== 'undefined') ListdomPageScroll.start();
                            });
                            $modal.find('[id^="lsd_new_term_message_' + tax + '"]').html('');
                        }
                    });
                }
            });
        });
    };
})(jQuery);

// Listdom DASHBOARD Profile PLUGIN
(function ($) {
    $.fn.listdomDashboardProfile = function (options) {
        // Default Options
        const settings = $.extend(
            {
                // These are the defaults.
                ajax_url: 0,
            },
            options
        );

        const $source = this.first();
        let $dashboard = $source.closest('.lsd-dashboard');
        if (!$dashboard.length && $source.is('.lsd-dashboard')) $dashboard = $source;
        if (!$dashboard.length) $dashboard = $('.lsd-dashboard').has('form.lsd-dashboard-profile-form').first();
        let $form = $source.is('form.lsd-dashboard-profile-form') ? $source : $dashboard.find('form.lsd-dashboard-profile-form').first();
        window.lsdDashboardApplySidebar($dashboard);
        let $profile_image_input = $dashboard.find('input[name="lsd[profile_image]"]');
        let $profile_image_upload = $dashboard.find('[id^="lsd_profile_image_file"]');
        let $profile_image_preview = $dashboard.find('[id^="lsd_dashboard_profile_image_preview"]');
        let $profile_image_remove = $dashboard.find('[id^="lsd_profile_image_remove_button"]');
        let $profile_image_button = $dashboard.find(".lsd-choose-profile-image");

        let $hero_image_input = $dashboard.find('input[name="lsd[hero_image]"]');
        let $hero_image_upload = $dashboard.find('[id^="lsd_hero_image_file"]');
        let $hero_image_preview = $dashboard.find('[id^="lsd_dashboard_hero_image_preview"]');
        let $hero_image_remove = $dashboard.find('[id^="lsd_hero_image_remove_button"]');
        let $hero_image_button = $dashboard.find(".lsd-choose-hero-image");

        let ajax = false;

        setListeners();

        function setListeners() {
            $form.off("submit").on("submit", function (event) {
                event.preventDefault();
                save();
            });

            $profile_image_upload.off("change").on("change", function () {
                profile_image_upload();
            });

            $profile_image_remove.off("click").on("click", function () {
                profile_image_remove();
            });

            $hero_image_upload.off("change").on("change", function () {
                hero_image_upload();
            });

            $hero_image_remove.off("click").on("click", function () {
                hero_image_remove();
            });
        }

        function save() {
            // Message
            const $message = $form.find('[id^="lsd_dashboard_profile_message"]').first();
            const $pass_message = $dashboard.find(".lsd-password-message");

            // Hide the Message
            $message.html("");
            $pass_message.html("");

            // Add loading Class to the form
            $form.addClass("lsd-loading");

            // Check Password Matching
            const password = $form.find('input[name="lsd[password]"]').val();
            const confirmPassword = $form.find('input[name="lsd[confirm_password]"]').val();

            // Abort previous request
            if (ajax) ajax.abort();

            const data = $form.serialize();
            ajax = $.ajax({
                type: "POST",
                url: settings.ajax_url,
                data: data,
                dataType: "JSON",
                success: function (response) {
                    // Remove the Loading Class from the Form
                    $form.removeClass("lsd-loading");

                    $message.html(listdom_alertify(response.message, response.success === 1 ? "lsd-success" : "lsd-error"));
                },
                error: function () {
                    // Remove the Loading Class from the Form
                    $form.removeClass("lsd-loading");
                },
            });
        }
        function profile_image_upload() {
            // Alert
            let $alert = $form.find('[id^="lsd_profile_image_message"]').first();

            // Wrapper
            let $wrapper = $dashboard.find(".lsd-profile-image-container");

            // Loading Style
            $wrapper.addClass("lsd-loading");

            let fd = new FormData();
            fd.append("action", "lsd_dashboard_upload_profile_image");
            fd.append("_wpnonce", settings.nonce);
            fd.append("file", $profile_image_upload.prop("files")[0]);

            // Empty Alert
            $alert.html("");

            $.ajax({
                url: settings.ajax_url,
                type: "POST",
                data: fd,
                dataType: "json",
                processData: false,
                contentType: false,
            }).done(function (response) {
                // Loading Style
                $wrapper.removeClass("lsd-loading");

                if (response.success) {
                    $profile_image_input.val(response.data.attachment_id);
                    $profile_image_upload.val("");
                    $profile_image_preview.html('<img src="' + response.data.url + '" alt="">');
                    $profile_image_remove.removeClass("lsd-util-hide");
                    $profile_image_button.addClass("lsd-util-hide");
                    $profile_image_upload.addClass("lsd-util-hide");

                    $alert.html(listdom_alertify(response.message, "lsd-success"));
                } else {
                    $profile_image_input.val('');
                    $profile_image_upload.val("");
                    $profile_image_button.removeClass("lsd-util-hide");
                    $profile_image_upload.addClass("lsd-util-hide");

                    $alert.html(listdom_alertify(response.message, "lsd-error"));
                }

                // Empty Alert
                setTimeout(function () {
                    $alert.html("");
                }, 9000);
            });
        }

        function profile_image_remove() {
            $profile_image_input.val("");
            $profile_image_preview.html("");
            $profile_image_remove.addClass("lsd-util-hide");
            $profile_image_upload.addClass("lsd-util-hide");
            $profile_image_button.removeClass("lsd-util-hide");
        }

        function hero_image_upload() {
            // Alert
            let $alert = $form.find('[id^="lsd_hero_image_message"]').first();

            // Wrapper
            let $wrapper = $dashboard.find(".lsd-profile-hero-image-container");

            // Loading Style
            $wrapper.addClass("lsd-loading");

            let fd = new FormData();
            fd.append("action", "lsd_dashboard_upload_profile_image");
            fd.append("_wpnonce", settings.nonce);
            fd.append("file", $hero_image_upload.prop("files")[0]);

            // Empty Alert
            $alert.html("");

            $.ajax({
                url: settings.ajax_url,
                type: "POST",
                data: fd,
                dataType: "json",
                processData: false,
                contentType: false,
            }).done(function (response) {
                // Loading Style
                $wrapper.removeClass("lsd-loading");

                if (response.success) {
                    $hero_image_input.val(response.data.attachment_id);
                    $hero_image_upload.val("");
                    $hero_image_preview.html('<img src="' + response.data.url + '" alt="">');
                    $hero_image_remove.removeClass("lsd-util-hide");
                    $hero_image_button.addClass("lsd-util-hide");
                    $hero_image_upload.addClass("lsd-util-hide");

                    $alert.html(listdom_alertify(response.message, "lsd-success"));
                } else {
                    $hero_image_input.val('');
                    $hero_image_upload.val("");
                    $hero_image_button.removeClass("lsd-util-hide");
                    $hero_image_upload.addClass("lsd-util-hide");

                    $alert.html(listdom_alertify(response.message, "lsd-error"));
                }

                // Empty Alert
                setTimeout(function () {
                    $alert.html("");
                }, 9000);
            });
        }

        function hero_image_remove() {
            $hero_image_input.val("");
            $hero_image_preview.html("");
            $hero_image_remove.addClass("lsd-util-hide");
            $hero_image_upload.addClass("lsd-util-hide");
            $hero_image_button.removeClass("lsd-util-hide");
        }
    };
})(jQuery);

// Listdom LOGIN FORM PLUGIN
(function ($) {
    $.fn.listdomLoginForm = function (options) {
        const settings = $.extend({
            ajax_url: 0,
            can_resend: false,
            username_placeholder: "",
            password_placeholder: "",
        }, options);

        return this.each(function () {
            let $form = $(this);
            let $wrapper = $form.closest(".lsd-login-wrapper");
            let $login = $wrapper.length ? $wrapper : $form;
            let $message = $wrapper.find(".lsd-login-form-message");
            let $resend = $wrapper.find(".lsd-resend-verification");
            let $resendWrapper = $wrapper.find(".lsd-login-resend-wrapper");
            let $userLogin = $form.find('input[name="log"]');
            let $userPassword = $form.find('input[name="pwd"]');
            const canResend = !!(settings.can_resend && $resend.length && $resendWrapper.length);
            let ajax = false;
            let resendAjax = false;

            if (settings.username_placeholder && $userLogin.length) $userLogin.attr("placeholder", settings.username_placeholder);

            if (settings.password_placeholder && $userPassword.length) $userPassword.attr("placeholder", settings.password_placeholder);

            $wrapper.children(".lsd-login-recovery").insertAfter($userPassword.siblings("label"));

            setListeners();
            handleResendVisibility(false);

            function getMessageTarget()
            {
                if ($message.length) return $message;
                const $fallback = $form.find(".lsd-login-form-message");
                return $fallback.length ? $fallback : $login;
            }

            function setListeners() {
                $form.off("submit").on("submit", function (event) {
                    event.preventDefault();
                    login();
                });

                if (!canResend) {
                    $resend.prop("disabled", true);
                    return;
                }

                $resend.off("click").on("click", function (event) {
                    event.preventDefault();
                    resendVerification();
                });
            }

            function login() {
                // Message
                const $messageTarget = getMessageTarget();

                // Hide the Message
                $messageTarget.html("");

                // Add loading Class to the form
                $form.addClass("lsd-loading");

                // Loading Style
                $login.fadeTo(200, 0.7);

                // Abort previous request
                if (ajax) ajax.abort();

                const data = $form.serialize() + '&action=lsd_login&lsd_login=' + settings.nonce + '&lsd_recovery_dropdown=' + ($form.closest('.lsd-auth-dropdown').length ? '1' : '0');

                ajax = $.ajax({
                    type: "POST",
                    url: settings.ajax_url,
                    data: data,
                    dataType: "JSON",
                    success: function (response) {
                        $form.removeClass("lsd-loading");

                        if (response.challenge_html) {
                            ajax = false;
                            handleResendVisibility(false);
                            $userPassword.val("");
                            $login.data('auth-login-content', $login.contents().detach());
                            $login.append(response.challenge_html).fadeTo(200, 1);
                            listdom_auth_security_links($login.find('.lsd-auth-challenge'));
                            $login.find('input[name="code"], button[type="submit"]').first().trigger("focus");
                            return;
                        }

                        if (response.challenge_url) {
                            window.location.href = response.challenge_url;
                            return;
                        }

                        if (response.success === 1) {
                            $messageTarget.html(listdom_alertify(ListdomCountdown.message(response), "lsd-success"));
                            handleResendVisibility(false);
                            if (response.redirect) {
                                setTimeout(() => {
                                    window.location.href = response.redirect;
                                }, 1000);
                            }
                        } else {
                            $messageTarget.html(listdom_alertify(ListdomCountdown.message(response), "lsd-error"));
                            handleResendVisibility(response.allow_resend === 1 || response.allow_resend === true, response.user_login);
                        }
                        $login.fadeTo(200, 1);
                    },
                    error: function (jqXHR, textStatus, errorThrown) {
                        $messageTarget.html(listdom_alertify(errorThrown, "lsd-error"));
                        $form.removeClass("lsd-loading");
                    },
                });
            }

            function resendVerification() {
                const $messageTarget = getMessageTarget();
                const userLogin = $userLogin.val();

                // Hide the Message
                $messageTarget.html("");

                $login.fadeTo(200, 0.7);
                $resend.addClass("lsd-loading").prop("disabled", true);

                // Abort previous request
                if (resendAjax) resendAjax.abort();

                const resendNonce = settings.resend_nonce ? settings.resend_nonce : $form.find('input[name="lsd_resend_verification"]').val();

                resendAjax = $.ajax({
                    type: "POST",
                    url: settings.ajax_url,
                    data: {
                        action: "lsd_resend_verification",
                        log: userLogin,
                        lsd_resend_verification: resendNonce,
                    },
                    dataType: "JSON",
                    success: function (response) {
                        const type = response.success === 1 ? "lsd-success" : "lsd-error";
                        $messageTarget.html(listdom_alertify(ListdomCountdown.message(response), type));
                        handleResendVisibility(response.allow_resend === 1 || response.allow_resend === true, response.user_login || userLogin);
                    },
                    error: function (jqXHR, textStatus, errorThrown) {
                        $messageTarget.html(listdom_alertify(errorThrown, "lsd-error"));
                    },
                    complete: function () {
                        $resend.removeClass("lsd-loading").prop("disabled", false);
                        $login.fadeTo(200, 1);
                    },
                });
            }

            function handleResendVisibility(allow, userLogin) {
                if (!canResend || !$resendWrapper.length) return;

                if (allow) {
                    if (userLogin) $userLogin.val(userLogin);
                    $resendWrapper.removeClass('lsd-util-hide');
                    $resend.prop('disabled', false);
                    return;
                }

                $resendWrapper.addClass('lsd-util-hide');
                $resend.prop('disabled', true);
            }
        });
    };
})(jQuery);

// Listdom REGISTER FORM PLUGIN
(function ($) {
    $.fn.listdomRegisterForm = function (options) {
        const settings = $.extend({
            ajax_url: 0,

        }, options);
        return this.each(function () {
            let $form = $(this);
            let $register = $form.closest(".lsd-register-wrapper");
            let $message = $register.find(".lsd-register-form-message");
            let $password = $form.find('input[name="lsd_password"]');
            let $rulesWrapper = $register.find(".lsd-register-password-rules");
            let $rules = $rulesWrapper.find(".lsd-register-password-rule");
            let ajax = false;

            if (!$message.length) $message = $form.find(".lsd-register-form-message");
            if (!$rulesWrapper.length) $rulesWrapper = $form.find(".lsd-register-password-rules");
            if (!$rules.length) $rules = $rulesWrapper.find(".lsd-register-password-rule");

            setListeners();

            function setListeners() {
                $form.off("submit").on("submit", function (event) {
                    event.preventDefault();
                    register();
                });

                if ($password.length && $rules.length) {
                    $password.off("input.lsdPasswordRules").on("input.lsdPasswordRules", function () {
                        updatePasswordRules();
                    });
                    updatePasswordRules();
                }
            }

            function updatePasswordRules() {
                if (!$password.length || !$rules.length) return;

                const value = $password.val() || "";

                $rules.each(function () {
                    const $rule = $(this);
                    const rule = $rule.data("rule");
                    let isMet = false;

                    switch (rule) {
                        case "length": {
                            const minLength = parseInt($rule.data("min-length"), 10) || 0;
                            isMet = Array.from(value).length >= minLength;
                            break;
                        }

                        case "uppercase":
                            isMet = /[A-Z]/.test(value);
                            break;

                        case "lowercase":
                            isMet = /[a-z]/.test(value);
                            break;

                        case "number":
                            isMet = /\d/.test(value);
                            break;

                        case "special":
                            isMet = /[\W_]/.test(value);
                            break;
                    }

                    $rule.toggleClass("lsd-register-password-rule--met", isMet);
                });
            }

            function register() {

                // Hide the Message
                $message.html("");

                // Add loading Class to the form
                $form.addClass("lsd-loading");

                // Loading Style
                $register.fadeTo(200, 0.7);

                // Abort previous request
                if (ajax) ajax.abort();

                const data = $form.serialize() + '&action=lsd_register&lsd_register=' + settings.nonce;
                ajax = $.ajax({
                    type: "POST",
                    url: settings.ajax_url,
                    data: data,
                    dataType: "JSON",
                    success: function (response) {
                        // Remove the Loading Class from the Form
                        $form.removeClass("lsd-loading");

                        if (response.success === 1) {
                            // Show the message
                            $message.html(listdom_alertify(ListdomCountdown.message(response), "lsd-success"));
                            if (response.redirect) {
                                setTimeout(() => {
                                    window.location.href = response.redirect;
                                }, 1000);
                            }
                        } else {
                            // Show the message
                            $message.html(listdom_alertify(ListdomCountdown.message(response), "lsd-error"));
                        }
                        // Loading Style
                        $register.fadeTo(200, 1);
                    },
                    error: function (jqXHR, textStatus, errorThrown) {
                        // Remove the Loading Class from the Form
                        $message.html(listdom_alertify(errorThrown, "lsd-error"));
                        $form.removeClass("lsd-loading");
                    },
                });
            }
        });
    };
})(jQuery);

// Listdom FORGOT PASSWORD FORM PLUGIN
(function ($) {
    $.fn.listdomForgotPasswordForm = function (options) {
        const settings = $.extend({
            ajax_url: 0,

        }, options);
        return this.each(function () {
            let $form = $(this);
            let $register = $form.closest(".lsd-forgot-password-wrapper");
            let $message = $register.find(".lsd-forgot-password-form-message");
            let ajax = false;

            if (!$message.length) $message = $form.find(".lsd-forgot-password-form-message");

            setListeners();

            function setListeners() {
                $form.off("submit").on("submit", function (event) {
                    event.preventDefault();
                    forgotPassword();
                });
            }

            function forgotPassword() {

                // Hide the Message
                $message.html("");

                // Add loading Class to the form
                $form.addClass("lsd-loading");

                // Loading Style
                $register.fadeTo(200, 0.7);

                // Abort previous request
                if (ajax) ajax.abort();

                const data = $form.serialize() + '&action=lsd_forgot_password&lsd_forgot_password=' + settings.nonce;
                ajax = $.ajax({
                    type: "POST",
                    url: settings.ajax_url,
                    data: data,
                    dataType: "JSON",
                    success: function (response) {
                        // Remove the Loading Class from the Form
                        $form.removeClass("lsd-loading");

                        if (response.success === 1) {
                            // Show the message
                            $message.html(listdom_alertify(ListdomCountdown.message(response), "lsd-success"));
                            if (response.redirect) {
                                window.location.href = response.redirect;
                            }
                        } else {
                            // Show the message
                            $message.html(listdom_alertify(ListdomCountdown.message(response), "lsd-error"));
                        }
                        // Loading Style
                        $register.fadeTo(200, 1);
                    },
                    error: function (jqXHR, textStatus, errorThrown) {
                        // Remove the Loading Class from the Form
                        $message.html(listdom_alertify(errorThrown, "lsd-error"));
                        $form.removeClass("lsd-loading");
                    },
                });
            }
        });
    };
})(jQuery);

// Listdom RESET PASSWORD PLUGIN
(function ($) {
    $.fn.listdomResetPasswordForm = function (options) {
        const settings = $.extend({
            ajax_url: 0,
        }, options);

        return this.each(function () {
            let $form = $(this);
            let $wrapper = $form.closest(".lsd-reset-password-wrapper");
            let $message = $wrapper.find(".lsd-reset-password-form-message");
            let ajax = false;

            if (!$message.length) $message = $form.find(".lsd-reset-password-form-message");

            setListeners();

            function setListeners() {
                $form.off("submit").on("submit", function (event) {
                    event.preventDefault();
                    resetPassword();
                });
            }

            function resetPassword() {
                $message.html("");
                $form.addClass("lsd-loading");
                $wrapper.fadeTo(200, 0.7);

                if (ajax) ajax.abort();

                const data = $form.serialize() + '&action=lsd_reset_password&lsd_reset_password=' + settings.nonce;
                ajax = $.ajax({
                    type: "POST",
                    url: settings.ajax_url,
                    data: data,
                    dataType: "JSON",
                    success: function (response) {
                        $form.removeClass("lsd-loading");

                        if (response.success === 1) {
                            $message.html(listdom_alertify(ListdomCountdown.message(response), "lsd-success"));
                            if (response.redirect) {
                                window.location.href = response.redirect;
                            }
                        } else {
                            $message.html(listdom_alertify(ListdomCountdown.message(response), "lsd-error"));
                        }
                        $wrapper.fadeTo(200, 1);
                    },
                    error: function (jqXHR, textStatus, errorThrown) {
                        $message.html(listdom_alertify(errorThrown, "lsd-error"));
                        $form.removeClass("lsd-loading");
                    },
                });
            }
        });
    };
})(jQuery);

// Listdom MOBILE VERIFICATION PLUGIN
(function ($) {
    $.fn.listdomMobileVerification = function (options) {
        // Default Options
        let settings = $.extend(
            {
                // These are the defaults.
                ajax_url: 0,
            },
            options
        );

        let $wrapper = $(
            "#lsdaddsms_verification_form_" + settings.id + "_wrapper"
        );
        let $sendForm = $wrapper.find($(".lsdaddsms-send-vcode"));
        let $verifyForm = $wrapper.find($(".lsdaddsms-verify-vcode"));

        setListeners();

        function setListeners() {
            // Send Verification Code
            $sendForm.off("submit").on("submit", function (e) {
                e.preventDefault();

                let $alert = $wrapper.find(
                    jQuery(".lsdaddsms-mobile-verification-alert")
                );
                let data = $sendForm.serialize();

                // Loading Style
                $wrapper.addClass("lsd-loading");

                // Empty Alert
                $alert.html("");

                jQuery.ajax({
                    url: lsd.ajaxurl,
                    data: data,
                    type: "post",
                    dataType: "json",
                    success: function (response) {
                        // Loading Style
                        $wrapper.removeClass("lsd-loading");

                        if (response.success) {
                            // Hide Send VCode Form
                            $sendForm.removeClass("lsd-util-show").addClass("lsd-util-hide");

                            // Show Verify VCode Form
                            $verifyForm
                            .removeClass("lsd-util-hide")
                            .addClass("lsd-util-show");

                            // Show Alert
                            $alert.html(listdom_alertify(response.message, "lsd-success"));
                        } else {
                            // Show Alert
                            $alert.html(listdom_alertify(response.message, "lsd-error"));
                        }
                    },
                    error: function () {
                        // Loading Style
                        $wrapper.removeClass("lsd-loading");
                    },
                });
            });

            // Verify the Code
            $verifyForm.off("submit").on("submit", function (e) {
                e.preventDefault();

                let $alert = $wrapper.find(
                    jQuery(".lsdaddsms-mobile-verification-alert")
                );
                let data = $verifyForm.serialize();

                // Loading Style
                $wrapper.addClass("lsd-loading");

                // Empty Alert
                $alert.html("");

                jQuery.ajax({
                    url: lsd.ajaxurl,
                    data: data,
                    type: "post",
                    dataType: "json",
                    success: function (response) {
                        // Loading Style
                        $wrapper.removeClass("lsd-loading");

                        if (response.success) {
                            // Hide Verify VCode Form
                            $verifyForm
                            .removeClass("lsd-util-show")
                            .addClass("lsd-util-hide");

                            // Show Alert
                            $alert.html(listdom_alertify(response.message, "lsd-success"));

                            // Reload the Page
                            setTimeout(function () {
                                location.reload();
                            }, 2000);
                        } else {
                            // Show Alert
                            $alert.html(listdom_alertify(response.message, "lsd-error"));
                        }
                    },
                    error: function () {
                        // Loading Style
                        $wrapper.removeClass("lsd-loading");
                    },
                });
            });
        }
    };
})(jQuery);

function listdom_onload(element) {
    if (typeof window.lsdInitFlatpickr === 'function') window.lsdInitFlatpickr(document);
    if (typeof window.lsdDashboardInitAdditionalCategories === 'function') window.lsdDashboardInitAdditionalCategories(jQuery(document));
    lsdaddjob_trigger_application_manage_actions();

    jQuery(document).off('click.lsdBookableFlatpickr', '.lsd-add-bookable-button').on('click.lsdBookableFlatpickr', '.lsd-add-bookable-button', function ()
    {
        const target = jQuery(this).data('for');
        if (!target) return;

        setTimeout(function ()
        {
            const $target = jQuery(target);
            if ($target.length && typeof window.lsdInitFlatpickr === 'function') window.lsdInitFlatpickr($target);
        }, 0);
    });

    listdom_trigger_favorites();
    listdom_trigger_compare_modal();
    listdom_trigger_message_modal();
    listdom_trigger_share_modal();

    listdom_trigger_compare();
    listdom_trigger_compare_delete();
    if (jQuery('.lsdaddcmp-compare').length) listdom_compare_add_listings();

    lsdaddrev_trigger_feedback();
    lsdaddrev_trigger_delete();
    listdom_trigger_autosuggest_remove();
    listdom_trigger_toggle();
    listdom_image_slider();
    listdom_linear_gallery_modal();
    listdom_listing_link_lightbox();
    listdom_trigger_pickr(element);
    listdom_init_icon_picker(element);
    listdom_bricks_onload();

    // Listdom Onload Event
    jQuery(document).trigger('listdom:onload');
}

function listdom_init_icon_picker(root) {
    if (typeof jQuery === 'undefined' || typeof jQuery.fn.fontIconPicker === 'undefined') return;

    const $root = root && root.length ? jQuery(root) : jQuery(document);
    $root.filter('.lsd-iconpicker').add($root.find('.lsd-iconpicker')).fontIconPicker(
    {
        emptyIcon: false,
        emptyIconValue: '',
        iconsPerPage: 16,
    });
}

function listdom_bricks_onload() {
    if (typeof bricksRunAllFunctions !== 'function') return;

    bricksRunAllFunctions();
}

function listdom_bricks_infowindow_onload() {
    setTimeout(listdom_bricks_onload, 0);
}

function listdom_mount_fragment_assets($content, rerunInlineScripts = false) {
    if (!$content || !$content.length || typeof document === 'undefined') return;

    const trimValue = function (value) {
        return typeof value === 'string' ? value.trim() : '';
    };

    const $assets = $content
    .filter('style, link[rel="stylesheet"], script')
    .add($content.find('style, link[rel="stylesheet"], script'));

    $assets.each(function () {
        const node = this;
        const tag = (node.tagName || '').toLowerCase();

        if (tag === 'style') {
            const key = node.id
                ? 'style-id:' + node.id
                : 'style:' + (node.getAttribute('data-template-id') || '') + ':' + trimValue(node.textContent || '');

            const alreadyMounted = Array.from(document.querySelectorAll('style[data-lsd-mounted-key]')).some(function (style) {
                return style.getAttribute('data-lsd-mounted-key') === key;
            });

            if (!key || alreadyMounted) return;

            const style = document.createElement('style');
            if (node.id) style.id = node.id;
            if (node.getAttribute('data-template-id')) style.setAttribute('data-template-id', node.getAttribute('data-template-id'));
            style.setAttribute('data-lsd-mounted-key', key);
            style.textContent = node.textContent || '';
            document.head.appendChild(style);
        } else if (tag === 'link') {
            const href = node.href || node.getAttribute('href');
            if (!href) return;

            const alreadyMounted = Array.from(document.querySelectorAll('link[rel="stylesheet"]')).some(function (link) {
                return link.href === href;
            });

            if (alreadyMounted) return;

            document.head.appendChild(node.cloneNode(true));
        } else if (tag === 'script') {
            const src = node.src || node.getAttribute('src');
            const scriptType = trimValue(node.getAttribute('type') || '').toLowerCase();
            const isClassicJavaScript = !scriptType
                || scriptType === 'text/javascript'
                || scriptType === 'application/javascript'
                || scriptType === 'application/x-javascript';
            if (!src && rerunInlineScripts && isClassicJavaScript)
            {
                jQuery.globalEval(node.textContent || '');
                return;
            }

            if (src) {
                const alreadyMounted = Array.from(document.scripts).some(function (script) {
                    return script.src === src;
                });

                if (alreadyMounted) return;
            }

            const key = src
                ? 'script-src:' + src
                : 'script-inline:' + trimValue(node.textContent || '');

            const alreadyMounted = Array.from(document.querySelectorAll('script[data-lsd-mounted-key]')).some(function (script) {
                return script.getAttribute('data-lsd-mounted-key') === key;
            });

            if (!key || alreadyMounted) return;

            const script = document.createElement('script');
            Array.from(node.attributes || []).forEach(function (attribute) {
                script.setAttribute(attribute.name, attribute.value);
            });

            script.setAttribute('data-lsd-mounted-key', key);
            if (!src) script.text = node.textContent || '';

            document.body.appendChild(script);
        }
    });
}

function listdom_trigger_favorites() {
    // Favorite Button
    jQuery(document)
    .off('click.lsdFavorites', '.lsd-favorite-toggle')
    .on('click.lsdFavorites', '.lsd-favorite-toggle', function (e) {
        e.preventDefault();

        let $button = jQuery(this);
        let id = $button.data("id");
        let nonce = $button.data("nonce");

        // Add Loading
        $button.addClass("lsd-favorite-loading");

        jQuery.ajax({
            url: lsd.ajaxurl,
            data: "action=lsd_favorite&id=" + id + "&_wpnonce=" + nonce,
            dataType: "json",
            type: "post",
            success: function (response) {
                // Remove Loading
                $button.removeClass("lsd-favorite-loading");

                if (response.success) {
                    const $toggles = jQuery(`.lsd-favorite-toggle[data-id="${id}"]`);
                    $toggles.data("status", response.status);

                    // Added
                    if (response.status)
                        $toggles
                        .removeClass("lsd-favorite-off")
                        .addClass("lsd-favorite-on");
                    // Removed
                    else
                        $toggles
                        .removeClass("lsd-favorite-on")
                        .addClass("lsd-favorite-off");

                    // Update Count
                    jQuery(".lsdaddfav-count").html(response.count);
                }
            },
            error: function () {
                // Remove Loading
                $button.removeClass("lsd-favorite-loading");
            },
        });
    });
}

function listdom_trigger_share_modal() {
    // Support keyboard activation on the share trigger.
    jQuery('.lsd-share-modal-button').off('keydown.lsdShareModal').on('keydown.lsdShareModal', function (event) {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        jQuery(this).trigger('click');
    });

    jQuery('.lsd-share-modal-button').off('click.lsdShareModal').on('click.lsdShareModal', function () {
        const dataId = jQuery(this).data('id');
        if (!dataId || typeof ListdomModal === 'undefined') return;

        const $trigger = jQuery(this);
        const $share = $trigger.closest('.lsd-share');
        let $modal = $trigger.data('lsdShareModal');
        if (!$modal || !$modal.length) $modal = $share.find('.lsd-modal').first();
        if (!$modal.length) $modal = jQuery(document.getElementById($trigger.attr('aria-controls')));
        if (!$modal.length) return;

        // Keep focus within the modal and restore it when the modal closes.
        $trigger.data('lsdShareModal', $modal);
        $modal.data('lsdShareTrigger', this)
            .off('listdom:modal:opened.lsdShareModal listdom:modal:closed.lsdShareModal keydown.lsdShareModal')
            .on('listdom:modal:opened.lsdShareModal', function () {
                jQuery(this).find('.lsd-modal-close').trigger('focus');
            })
            .on('listdom:modal:closed.lsdShareModal', function () {
                jQuery(jQuery(this).data('lsdShareTrigger')).trigger('focus');
            })
            .on('keydown.lsdShareModal', function (event) {
                if (event.key === 'Escape') {
                    event.preventDefault();
                    ListdomModal.close(jQuery(this));
                    return;
                }

                if (event.key !== 'Tab') return;
                const $focusable = jQuery(this).find('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])').filter(':visible');
                if (!$focusable.length) {
                    event.preventDefault();
                    jQuery(this).trigger('focus');
                    return;
                }

                const first = $focusable.get(0);
                const last = $focusable.get($focusable.length - 1);
                if (event.shiftKey && (document.activeElement === first || document.activeElement === this)) {
                    event.preventDefault();
                    jQuery(last).trigger('focus');
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    jQuery(first).trigger('focus');
                }
            });

        ListdomModal.open($modal, { appendToBody: !$share.closest('.lsdaddelm-card-share').length });
    });
}

function listdom_trigger_message_modal() {
    jQuery('.lsd-message-modal-button').off('click.lsdMessageModal').on('click.lsdMessageModal', function () {
        if (typeof ListdomModal === 'undefined') return;

        ListdomModal.open('#lsd-message-modal');
    });
}

function listdom_trigger_compare_modal() {

    // Elementor Skins widgets ancestor handling
    const hasConstrainedAncestor = (modal) =>
    {
        const constrainedAncestor = modal.parents().filter(function () {
            const styles = window.getComputedStyle(this);
            const overflowX = styles.overflowX;
            const overflowY = styles.overflowY;
            const transform = styles.transform;
            const perspective = styles.perspective;
            const filter = styles.filter;
            const backdropFilter = styles.backdropFilter;
            const contain = styles.contain;

            const clipsOverflow = ['hidden', 'clip', 'auto', 'scroll'].includes(overflowX) || ['hidden', 'clip', 'auto', 'scroll'].includes(overflowY);
            const createsStackingContext =
                (transform && transform !== 'none') ||
                (perspective && perspective !== 'none') ||
                (filter && filter !== 'none') ||
                (backdropFilter && backdropFilter !== 'none') ||
                (contain && contain !== 'none');

            return clipsOverflow || createsStackingContext;
        }).first();

        return constrainedAncestor.length > 0;
    };

    const detachIfClipped = (modal) => {
        if (!modal.length || modal.data('lsdCompareDetached')) return modal;

        const isClipped =
            modal.closest('.owl-stage-outer, .owl-carousel').length > 0 ||
            hasConstrainedAncestor(modal);

        if (!isClipped) return modal;

        const placeholder = jQuery('<span class="lsd-compare-modal-placeholder" aria-hidden="true"></span>');
        modal.data('lsdCompareWidget', modal.closest('.lsdaddcmp-compare'));
        placeholder.insertBefore(modal);
        modal
        .data('lsdCompareDetached', true)
        .data('lsdComparePlaceholder', placeholder)
        .appendTo('body');

        return modal;
    };

    const restoreModal = (modal) => {
        const placeholder = modal.data('lsdComparePlaceholder');

        if (placeholder && placeholder.length) {
            placeholder.replaceWith(modal);
            modal.removeData('lsdComparePlaceholder').removeData('lsdCompareDetached');
        }

        jQuery('[data-detached="true"]').remove();
    };

    const closeModal = (modal) => {
        if (typeof ListdomModal !== 'undefined') {
            ListdomModal.close(modal);
            return;
        }

        modal.fadeOut(100, () => {
            listdom_resume_page_scroll_if_locked();
            restoreModal(modal);
        });
    };

    jQuery('.lsd-compare > .lsd-compare-toggle').off('click.lsdCompareModal').on('click.lsdCompareModal', function () {
        const $toggle = jQuery(this);
        const dataId = $toggle.data('id');
        const title = $toggle.data('listing-title');
        const cover = $toggle.data('cover');
        let modal = $toggle.closest('.lsd-compare').find(`[id="lsd-compare-modal-${dataId}"]`).first();

        if (!modal.length) modal = jQuery(`#lsd-compare-modal-${dataId}`);

        if (!modal.length) return;

        modal = detachIfClipped(modal);
        if (typeof ListdomModal !== 'undefined') {
            ListdomModal.open(modal, {appendToBody: !!modal.data('lsdCompareDetached')});
        }
        else {
            modal.css('display', 'flex').hide().fadeIn(100);
            if (typeof ListdomPageScroll !== 'undefined') ListdomPageScroll.stop();
        }

        modal.find('.lsd-modal-title').html(title);
        modal.find('.lsd-modal-cover').html(cover);

        modal
        .off('listdom:modal:closed.lsdCompareModal')
        .on('listdom:modal:closed.lsdCompareModal', function () {
            jQuery('.lsd-compare-message').html('');
            restoreModal(modal);
        });
    });

    jQuery(window).off('click.lsdCompareModal').on('click.lsdCompareModal', function (event) {
        if (jQuery(event.target).closest('.lsd-modal-content').length === 0 && jQuery(event.target).is('.lsd-modal')) {
            const $modal = jQuery(event.target);
            closeModal($modal);
            jQuery('.lsd-compare-message').html('');
        }
    });
}

function listdom_resume_page_scroll_if_locked() {
    const isLocked =
        typeof ListdomPageScroll !== 'undefined' &&
        (
            ListdomPageScroll.isLocked ||
            document.body.classList.contains(ListdomPageScroll.lockedClass) ||
            document.documentElement.classList.contains(ListdomPageScroll.lockedClass)
        );

    if (isLocked) {
        ListdomPageScroll.start();

        if (jQuery('.lsd-modal:visible').length) {
            ListdomPageScroll.stop();
        }
    }
}

function listdom_compare_widget_config(source) {
    const $source = source ? jQuery(source) : jQuery();
    let $wrapper = $source.closest('.lsdaddcmp-compare');
    if (!$wrapper.length) $wrapper = $source.data('lsdCompareWidget') || $source.closest('.lsd-modal').data('lsdCompareWidget');
    if (!$wrapper || !$wrapper.length) return {attributes: '{}', signature: ''};

    return {
        attributes: $wrapper.attr('data-attributes') || '{}',
        signature: $wrapper.attr('data-attributes-signature') || ''
    };
}

function listdom_compare_sync_state(id, response) {
    if (!response || !response.success) return;

    jQuery('.lsdaddcmp-count').html(response.count);
    jQuery(`.lsd-compare-toggle[data-id="${id}"]`)
    .data('status', response.status)
    .toggleClass('lsd-compare-on', !!response.status)
    .toggleClass('lsd-compare-off', !response.status);
}

function listdom_compare_reinitialize() {
    listdom_compare_add_listings();
    listdom_trigger_compare();
    listdom_trigger_compare_delete();
}

function listdom_compare_refresh_widgets(wrappers, id, nonce) {
    const requests = [];

    wrappers.each(function () {
        const $wrapper = jQuery(this);
        const config = listdom_compare_widget_config($wrapper);

        requests.push(jQuery.ajax({
            url: lsd.ajaxurl,
            data: {
                action: 'lsd_compare',
                content: 1,
                refresh_only: 1,
                id: id,
                _wpnonce: nonce,
                attributes: config.attributes,
                attributes_signature: config.signature
            },
            dataType: 'json',
            type: 'post',
            success: function (response) {
                if (response.success && response.content) $wrapper.replaceWith(response.content);
            }
        }));
    });

    if (requests.length) jQuery.when.apply(jQuery, requests).always(listdom_compare_reinitialize);
}

function listdom_trigger_compare() {
    jQuery('.lsd-modal[id^="lsd-compare-modal-"] > .lsd-modal-content .lsd-compare-actions > .lsd-compare-toggle')
    .off("click")
    .on("click", function (e) {
        e.preventDefault();
        let compare = jQuery(this);
        let alert = compare.closest('.lsd-modal').find('.lsd-compare-message').first();
        if (!alert.length) alert = compare.closest('.lsdaddcmp-compare').find('.lsd-compare-message').first();
        if (!alert.length) alert = jQuery('.lsd-compare-message').first();
        let parentToggle = jQuery(`.lsd-compare-toggle[data-id="${compare.data("id")}"]`).not(compare);

        let id = compare.data("id"),
            nonce = compare.data("nonce");
        const config = listdom_compare_widget_config(compare);
        compare.addClass("lsd-compare-loading"),
            jQuery.ajax({
                url: lsd.ajaxurl,
                data: {
                    action: 'lsd_compare',
                    content: 1,
                    id: id,
                    _wpnonce: nonce,
                    attributes: config.attributes,
                    attributes_signature: config.signature
                },
                dataType: "json",
                type: "post",
                success: function (res) {
                    compare.removeClass("lsd-compare-loading"),
                    res.success &&
                    (compare.data("status", res.status),
                        res.status ? compare.removeClass("lsd-compare-off").addClass("lsd-compare-on") : compare.removeClass("lsd-compare-on").addClass("lsd-compare-off"),
                        jQuery(".lsdaddcmp-count").html(res.count));

                    listdom_compare_sync_state(id, res);

                    parentToggle.data("status", res.status);
                    if (res.status) parentToggle.removeClass("lsd-compare-off").addClass("lsd-compare-on");
                    else parentToggle.removeClass("lsd-compare-on").addClass("lsd-compare-off");

                    if (res.success && res.content) {
                        let $wrapper = compare.closest('.lsdaddcmp-compare');
                        if (!$wrapper.length) $wrapper = compare.closest('.lsd-modal').data('lsdCompareWidget');
                        if ($wrapper && $wrapper.length) {
                            const $otherWrappers = jQuery('.lsdaddcmp-compare').not($wrapper);
                            const $modal = compare.closest('.lsd-modal');
                            const $placeholder = $modal.data('lsdComparePlaceholder');
                            if ($placeholder && $placeholder.length) {
                                $placeholder.replaceWith($modal);
                                $modal.removeData('lsdComparePlaceholder').removeData('lsdCompareDetached');
                            }
                            $wrapper.replaceWith(res.content);
                            listdom_compare_refresh_widgets($otherWrappers, id, nonce);
                        }
                        else listdom_compare_refresh_widgets(jQuery('.lsdaddcmp-compare'), id, nonce);

                        listdom_compare_reinitialize();
                        listdom_resume_page_scroll_if_locked();
                    }

                    if (!res.success) alert.html(listdom_alertify(res.message, 'lsd-error'));
                },

                error: function () {
                    compare.removeClass("lsd-compare-loading");
                },
            });
    });
}

function listdom_trigger_compare_delete() {
    jQuery(".lsd-compare-delete")
    .off('click')
    .on('click', function (e) {
        e.preventDefault();

        const $icon = jQuery(this);
        const id = $icon.data('id');
        const nonce = $icon.data('nonce');

        // Loading Style
        $icon.addClass('lsd-compare-loading');
        const config = listdom_compare_widget_config($icon);

        jQuery.ajax({
            url: lsd.ajaxurl,
            data: {
                action: 'lsd_compare',
                content: 1,
                id: id,
                _wpnonce: nonce,
                attributes: config.attributes,
                attributes_signature: config.signature
            },
            dataType: 'json',
            type: 'post',
            success: function (response) {
                // Loading Style
                $icon.removeClass('lsd-compare-loading');

                // Replace Content
                if (response.success) {
                    const $wrapper = $icon.closest('.lsdaddcmp-compare');
                    const $otherWrappers = jQuery('.lsdaddcmp-compare').not($wrapper);
                    listdom_compare_sync_state(id, response);
                    if ($wrapper.length) $wrapper.replaceWith(response.content);
                    listdom_compare_refresh_widgets($otherWrappers, id, nonce);
                }

                listdom_compare_reinitialize();
            },
            error: function () {
                // Loading Style
                $icon.removeClass('lsd-compare-loading');
            },
        });
    });
}

function listdom_compare_add_listings() {
    jQuery('.lsdaddcmp-compare').each(function () {
    const $compare = jQuery(this);
    const getBtn = () => $compare.find('.lsdaddcmp-add-listings').first();
    const getCompareWrapper = () => $compare;

    // Cache modal elements within this comparison widget.
    const $modal = $compare.find('.lsdaddcmp-add-modal').first();
    const $container = $modal.find('.lsdaddcmp-shortcode');

    if (!getBtn().length || !$modal.length) return;

    const handleAjaxError = (xhr, textStatus, error) => {
        if (typeof listdom_notify === 'function') {
            listdom_notify('AJAX request failed: ' + error, 'lsd-error');
        }
    };

    const isDisabled = () => {
        const $btn = getBtn();
        return (
            $btn.attr('aria-disabled') === 'true' ||
            $btn.hasClass('is-disabled')
        );
    };

    const showLimitNotice = () => {
        const $btn = getBtn();
        const message =
            $btn.data('limit-message') ||
            $btn.data('max-items-message') ||
            $btn.data('message');

        if (message && typeof listdom_notify === 'function') {
            listdom_notify(message, 'lsd-warning');
        }
    };

    const getWrapperIds = () => {
        const $wrapper = getCompareWrapper();
        return $wrapper.data('ids');
    };

    const syncModalIds = () => {
        const wrapperIds = getWrapperIds();
        if (wrapperIds !== undefined) {
            $modal.attr('data-ids', wrapperIds);
            $modal.data('ids', wrapperIds);
        }
    };

    const refreshAddButtonState = () => {
        const $btn = getBtn();
        if (!$btn.length) return;

        const rawMax =
            $btn.data('max-items') ??
            $btn.data('max_items') ??
            $btn.data('max') ??
            $btn.data('limit');

        const maxItems = parseInt(
            rawMax === undefined || rawMax === null || rawMax === ''
                ? 8
                : rawMax,
            10
        );

        if (isNaN(maxItems) || maxItems <= 0) return;

        const ids = getWrapperIds();
        const count = ids ? ids.toString().split(',').filter(Boolean).length : 0;
        const isAtLimit = count >= maxItems;

        $btn
        .toggleClass('is-disabled', isAtLimit)
        .attr('aria-disabled', isAtLimit ? 'true' : 'false');
    };

    const loadModalShortcode = () => {
        syncModalIds();

        const ids = $modal.data('ids')?.toString() || '';

        if (typeof lsd === 'undefined' || !lsd.ajaxurl) return;

        $container.addClass('lsd-loading');

        jQuery.ajax({
            url: lsd.ajaxurl,
            type: 'post',
            dataType: 'json',
            data: {
                action: 'lsd_compare_modal_shortcode',
                ids
            },
            success: (response) => {
                if (response && response.success && response.content !== undefined) {
                    $container.html(response.content);
                    if (typeof listdom_onload === 'function') {
                        listdom_onload();
                    }

                    bindModalCompareToggles();
                } else if (response && response.message && typeof listdom_notify === 'function') {
                    listdom_notify(response.message, 'lsd-error');
                }
            },
            error: handleAjaxError,
            complete: () => {
                $container.removeClass('lsd-loading');
            }
        });
    };

    const openModal = () => {
        ListdomModal.open($modal);

        loadModalShortcode();
    };

    const closeModal = () => {
        ListdomModal.close($modal);
    };

    const toggleCompare = (id) => {
        if (!id) return;
        if (typeof lsd === 'undefined' || !lsd.ajaxurl) return;

        jQuery.ajax({
            url: lsd.ajaxurl,
            type: 'post',
            dataType: 'json',
            data: {
                action: 'lsd_compare_nonce',
                id
            },
            success: (nonceRes) => {
                if (!nonceRes || !nonceRes.success || !nonceRes.nonce) {
                    if (nonceRes?.message && typeof listdom_notify === 'function') {
                        listdom_notify(nonceRes.message, 'lsd-error');
                    }
                    return;
                }

                const config = listdom_compare_widget_config(getCompareWrapper());
                jQuery.ajax({
                    url: lsd.ajaxurl,
                    type: 'post',
                    dataType: 'json',
                    data: {
                        action: 'lsd_compare',
                        content: 1,
                        id: id,
                        _wpnonce: nonceRes.nonce,
                        attributes: config.attributes,
                        attributes_signature: config.signature
                    },
                    success: (res) => {
                        if (res && res.success && res.content) {
                            const $old = getCompareWrapper();
                            const $otherWrappers = jQuery('.lsdaddcmp-compare').not($old);
                            listdom_compare_sync_state(id, res);
                            if ($old.length) {
                                $old.replaceWith(res.content);
                            } else {
                                jQuery('.lsdaddcmp-compare').first().replaceWith(res.content);
                            }

                            listdom_compare_refresh_widgets($otherWrappers, id, nonceRes.nonce);
                            listdom_compare_reinitialize();

                            if (typeof listdom_resume_page_scroll_if_locked === 'function') {
                                listdom_resume_page_scroll_if_locked();
                            }
                        }

                        if (res?.message && typeof listdom_notify === 'function') {
                            listdom_notify(
                                res.message,
                                res.success ? 'lsd-success' : 'lsd-error'
                            );
                        }
                    },
                    error: handleAjaxError
                });
            },
            error: handleAjaxError
        });
    };

    const bindModalCompareToggles = () => {
        $container.find('.lsd-compare > .lsd-compare-toggle')
        .off('click.lsdCompareModal')
        .off('click.lsdCompareAddListing')
        .on('click.lsdCompareAddListing', function (e) {
            e.preventDefault();
            toggleCompare(jQuery(this).data('id'));
        });
    };

    // Event bindings
    getBtn().off('click.lsdCompareAdd').on('click.lsdCompareAdd', (e) => {
        e.preventDefault();

        if (isDisabled())
        {
            showLimitNotice();
            return;
        }

        openModal();
    });

    $modal.off('click').on('click', (e) => {
        const clickedInside = !!jQuery(e.target).closest('.lsd-modal-content').length;
        const clickedBackdrop = jQuery(e.target).is('.lsd-modal');

        if (!clickedInside && clickedBackdrop) {
            closeModal();
        }
    });

    $container
    .off('click', '.lsd-listing')
        .on('click', '.lsd-listing', (e) => {
        if (jQuery(e.target).closest('.lsd-compare-toggle').length) return;

        e.preventDefault();
        e.stopPropagation();

        const $listing = jQuery(e.currentTarget);
        const $toggle = $listing.find('.lsd-compare-toggle').first();

        if ($toggle.length) {
            $toggle.trigger('click');
            return;
        }

        const id = $listing.find('[data-listing-id]').data('listing-id');
        toggleCompare(id);
    });

    bindModalCompareToggles();

    if (typeof listdom_trigger_compare === 'function') {
        listdom_trigger_compare();
    }

    refreshAddButtonState();
    syncModalIds();
    });
}

function lsdaddrev_trigger_feedback() {
    // Review Like / Dislike
    jQuery(".lsdaddrev-feedback-module li")
    .off("click")
    .on("click", function (e) {
        e.preventDefault();

        let $module = jQuery(this).parent().parent();
        let id = $module.data("id");
        let nonce = $module.data("nonce");
        let type = jQuery(this).data("type");

        jQuery.ajax({
            url: lsd.ajaxurl,
            data: {
                action: "lsdaddrev_feedback",
                _wpnonce: nonce,
                id: id,
                type: type,
            },
            type: "post",
            dataType: "json",
            success: function (response) {
                // Update Stats
                if (response.success) {
                    $module
                    .find(jQuery(".lsd-feedback-likes"))
                    .html(response.data.likes);
                    $module
                    .find(jQuery(".lsd-feedback-dislikes"))
                    .html(response.data.dislikes);
                }
            },
            error: function () {
            },
        });
    });
}

function lsdaddrev_trigger_delete() {
    // Review Delete
    jQuery(".lsd-review-delete")
    .off("click")
    .on("click", function (e) {
        e.preventDefault();

        let $button = jQuery(this);
        let id = $button.data("id");
        let nonce = $button.data("nonce");

        // Delete Confirm
        let confirm = $button.data("confirm");
        if (confirm === 0) {
            $button.data("confirm", 1);
            $button.addClass("lsd-need-confirm");

            setTimeout(function () {
                $button.data("confirm", 0);
                $button.removeClass("lsd-need-confirm");
            }, 10000);

            return;
        }

        // Review
        let $review = $button.closest(".lsd-review-item");

        // Loading Style
        $review.addClass("lsd-loading");

        // Disable the Button
        $button.prop("disabled", "disabled");

        jQuery.ajax({
            url: lsd.ajaxurl,
            data: {
                action: "lsdaddrev_delete",
                _wpnonce: nonce,
                id: id,
            },
            type: "post",
            dataType: "json",
            success: function (response) {
                if (response.success) {
                    // Remove every visible copy of the deleted review.
                    jQuery('.lsd-review-item[id="lsdaddrev_review' + id + '"]').remove();
                }
            },
            error: function () {
                // Loading Style
                $review.removeClass("lsd-loading");

                // Enable the Button
                $button.removeProp("disabled");
            },
        });
    });
}

function lsdaddbok_trigger_booking_form() {
    // Booking Request
    jQuery(".lsd-booking-form")
    .off("submit")
    .on("submit", function (e) {
        e.preventDefault();

        let $form = jQuery(this);
        let $module = $form.parent().parent();
        let $alert = $module.find(jQuery(".lsd-booking-form-alert"));
        let $button = $module.find(jQuery(".lsd-booking-submit-wrapper .lsd-general-button"));
        let data = $form.serialize();

        const loading = new ListdomButtonLoader($button);

        loading.start($button.text());

        // Empty Alert
        $alert.html("");

        jQuery.ajax({
            url: lsd.ajaxurl,
            data: data,
            type: "post",
            dataType: "json",
            success: function (response) {
                // Loading Style
                loading.stop();

                if (response.success)
                {
                    $button.attr('disabled', 'disabled');

                    // Show Alert
                    $alert.html(
                        listdom_alertify(
                            response.message,
                            response.need_payment ? "lsd-info" : "lsd-success"
                        )
                    );

                    // Redirect
                    if (response.redirect && response.url) {
                        setTimeout(function () {
                            window.location.href = response.url;
                        }, 3000);
                    }
                } else {
                    // Show Alert
                    $alert.html(listdom_alertify(response.message, "lsd-error"));
                }
            },
            error: function () {
                loading.stop();
            },
        });
    });
}

function lsdaddbok_bind_clear_buttons(context) {
    let $scope = context ? jQuery(context) : jQuery(document);

    $scope
    .find(".lsd-search-input-clear-wrap input")
    .off("input.lsdaddbokClear change.lsdaddbokClear")
    .on("input.lsdaddbokClear change.lsdaddbokClear", function () {
        let $input = jQuery(this);
        let $button = $input.closest(".lsd-search-input-clear-wrap").find(".lsd-search-input-clear");
        $button.toggleClass("lsd-util-hide", !$input.val());
    })
    .each(function () {
        let $input = jQuery(this);
        let $button = $input.closest(".lsd-search-input-clear-wrap").find(".lsd-search-input-clear");
        $button.toggleClass("lsd-util-hide", !$input.val());
    });

    $scope
    .find(".lsd-search-input-clear")
    .off("click.lsdaddbokClear")
    .on("click.lsdaddbokClear", function () {
        let $button = jQuery(this);
        let target = $button.data("for");
        let $input = target ? jQuery("#" + target) : $button.closest(".lsd-search-input-clear-wrap").find("input").first();

        if (!$input.length) return;

        $input.val("").trigger("input").trigger("change").focus();
        $button.addClass("lsd-util-hide");
    });
}

function lsdaddbok_trigger_booking_manage_actions() {
    // Open Action Modal or Run Direct Action
    jQuery(document)
    .off("click.lsdaddbokBookingManageAction", ".lsd-bookings-manage-actions .lsd-actions-menu-item, .lsd-bookings-manage-actions .lsd-booking-action-approve, .lsd-dashboard-booking-detail-pic-change")
    .on("click.lsdaddbokBookingManageAction", ".lsd-bookings-manage-actions .lsd-actions-menu-item, .lsd-bookings-manage-actions .lsd-booking-action-approve, .lsd-dashboard-booking-detail-pic-change", function (e) {
        let $button = jQuery(this);
        let method = ($button.attr("data-method") || "").trim();
        let modalSelector = $button.attr("data-action-modal");

        // Real booking, invoice, and rebooking links should use normal navigation.
        if (!method) return;

        e.preventDefault();
        e.stopPropagation();

        if (modalSelector) {
            let $modal = jQuery(modalSelector);
            let $menu = $button.closest(".lsd-actions-menu");
            let $owner = $button.closest(".lsd-bookings-wrapper, .lsd-dashboard").first();
            let $dashboardOwner = $owner.closest(".lsd-dashboard").first();

            $menu.trigger("lsd:actions-menu:open");
            if ($modal.length && $owner.length) {
                $modal.data("lsdBookingOwner", $owner);

                if ($dashboardOwner.length && $dashboardOwner.attr("id")) {
                    $modal.attr("data-lsd-dashboard-owner", $dashboardOwner.attr("id"));
                }
            }

            if ($modal.length && typeof window.ListdomModal !== "undefined") {
                window.ListdomModal.open($modal, {
                    appendToBody: true,
                });
            }

            return;
        }

        lsdaddbok_run_booking_manage_action($button);
    });

    // Confirm Action
    jQuery(document)
    .off("click.lsdaddbokBookingManageConfirm", ".lsdaddbok-action-confirm-submit")
    .on("click.lsdaddbokBookingManageConfirm", ".lsdaddbok-action-confirm-submit", function (e) {
        e.preventDefault();
        e.stopPropagation();

        lsdaddbok_run_booking_manage_action(jQuery(this));
    });

    // Change PIC
    jQuery(document)
    .off("click.lsdaddbokBookingManagePIC", ".lsdaddbok-change-pic-submit")
    .on("click.lsdaddbokBookingManagePIC", ".lsdaddbok-change-pic-submit", function (e) {
        e.preventDefault();
        e.stopPropagation();

        let $button = jQuery(this);
        let $modal = $button.closest(".lsd-modal");
        let pic = parseInt($modal.find(".lsdaddbok-change-pic-select").val(), 10) || 0;

        lsdaddbok_run_booking_manage_action($button, {
            pic: pic,
        });
    });

    // Cancel Modal
    jQuery(document)
    .off("click.lsdaddbokBookingManageCancel", ".lsdaddbok-action-confirm-cancel")
    .on("click.lsdaddbokBookingManageCancel", ".lsdaddbok-action-confirm-cancel", function (e) {
        e.preventDefault();
        e.stopPropagation();

        lsdaddbok_close_booking_action_modal(jQuery(this).closest(".lsd-modal"));
    });
}

function lsdaddbok_run_booking_manage_action($button, extraData) {
    let id = $button.data("id");
    let method = $button.data("method");
    let nonce = $button.data("nonce");

    let $modal = $button.closest(".lsd-modal");
    let $owner = $button.closest(".lsd-bookings-wrapper, .lsd-dashboard").first();
    if (!$owner.length && $modal.length) $owner = $modal.data("lsdBookingOwner") || jQuery();

    let $row = $owner.length ? $owner.find('.lsd-bookings-table-row[data-booking-id="' + id + '"]').first() : jQuery('.lsd-bookings-table-row[data-booking-id="' + id + '"]').first();
    let $menu = $row.find(".lsd-actions-menu").first();

    $menu.trigger("lsd:actions-menu:lock");

    // Loading Style
    const loading = new ListdomButtonLoader($button);
    loading.start($button.text());

    let data = {
        action: "lsdaddbok_bm",
        id: id,
        method: method,
        _wpnonce: nonce,
    };

    if (extraData && typeof extraData === "object") {
        data = jQuery.extend(data, extraData);
    }

    const showError = function (message) {
        if (!message) return;

        if ($modal.length) {
            let $message = $modal.find(".lsdaddbok-action-response");

            if (!$message.length) {
                $message = jQuery('<div class="lsdaddbok-action-response"></div>');
                $modal.find(".lsdaddbok-action-confirm").first().prepend($message);
            }

            $message.html(listdom_alertify(message, "lsd-error"));
            return;
        }

        if (typeof listdom_notify === "function") {
            listdom_notify(message, "lsd-error");
        }
    };

    jQuery.ajax({
        url: lsd.ajaxurl,
        data: data,
        type: "post",
        dataType: "json",
        success: function (response) {
            loading.stop();

            if (response.success) {
                window.location.reload();
                return;
            }

            $menu.trigger("lsd:actions-menu:unlock");
            showError(response.message || "");
        },
        error: function () {
            loading.stop();

            $menu.trigger("lsd:actions-menu:unlock");
            showError("Something went wrong. Please try again.");
        },
    });
}

function lsdaddbok_close_booking_action_modal($modal) {
    if (!$modal.length) return;

    if (typeof window.ListdomModal !== "undefined") {
        window.ListdomModal.close($modal);
        return;
    }

    $modal.fadeOut(100);
}

function lsdaddjob_trigger_application_manage_actions() {
    // Manage Applications
    jQuery(".lsdaddjob-applications-manage-actions li")
    .off("click")
    .on("click", function () {
        let $button = jQuery(this);

        let id = $button.data("id");
        let method = $button.data("method");
        let nonce = $button.data("nonce");

        if (method === "trash" || method === "reject") {
            let confirm = $button.data("confirm");
            if (confirm === 0) {
                $button.data("confirm", 1);
                $button.addClass("lsd-need-confirm");

                setTimeout(function () {
                    $button.data("confirm", 0);
                    $button.removeClass("lsd-need-confirm");
                }, 5000);

                return;
            }
        }

        let $application = $button.closest(".lsdaddjob-applications-list > li");
        let $status = $application.find(
            jQuery(".lsdaddjob-applications-status-wrapper")
        );
        let $actions = $application.find(
            jQuery(".lsdaddjob-applications-manage-actions")
        );

        // Loading Style
        $application.addClass("lsd-loading");

        jQuery.ajax({
            url: lsd.ajaxurl,
            data: {
                action: "lsdaddjob_am", // Application Manage
                id: id,
                method: method,
                _wpnonce: nonce,
            },
            type: "post",
            dataType: "json",
            success: function (response) {
                // Loading Style
                $application.removeClass("lsd-loading");

                if (response.success) {
                    $status.html(response.new.status);
                    $actions.html(response.new.actions);

                    setTimeout(function () {
                        lsdaddjob_trigger_application_manage_actions();
                    }, 500);
                }
            },
            error: function () {
                // Loading Style
                $application.removeClass("lsd-loading");
            },
        });
    });
}

function listdom_image_slider() {
    if (!jQuery.fn.lightSlider) return;

    jQuery('.lsd-image-slider-slider:visible').each(function () {
        var $slider = jQuery(this);

        // Prevent re-initialization
        if ($slider.data('lsdLightSlider')) return;

        // Remove ready class to start hidden
        $slider.removeClass('lsd-ready');

        var inst = $slider.lightSlider({
            item: 1,
            pager: false,
            adaptiveHeight: true,
            onSliderLoad: function ()
            {
                $slider.addClass('lsd-ready');
            }
        });

        $slider.data('lsdLightSlider', inst);
    });
}

function listdom_trigger_pickr(element)
{
    if (typeof Pickr === 'undefined') return;

    const $element = element ? jQuery(element) : jQuery(document);
    const $pickers = $element.is('.lsd-color-picker') ? $element : $element.find('.lsd-color-picker');

    $pickers.each(function ()
    {
        const $container = jQuery(this);
        if ($container.data('lsdPickr')) return;

        const $input = $container.prev('.lsd_color');
        const colorPickerInput = jQuery('.lsd-color-picker-input');

        colorPickerInput.val('#1d7ed3');

        const picker = Pickr.create({
            el: this,
            theme: 'classic',
            default: $input.val() || '#1d7ed3',
            components: {
                preview: false,
                opacity: false,
                hue: true,
                interaction: {
                    hex: false,
                    rgba: false,
                    input: false,
                    clear: false,
                    save: false
                }
            }
        });

        $container.data('lsdPickr', picker);

        picker.on('change', (color) => {
            const hexColor = color.toHEXA().toString();
            if ($input.length) $input.val(hexColor);
            picker.setColor(hexColor);
            colorPickerInput.val(hexColor);
        });
    });
}

function listdom_linear_gallery_modal() {
    jQuery('.lsd-all-photos-button').off('click.lsdLinearGallery').on('click.lsdLinearGallery', function() {
        const modalId = jQuery(this).attr('data-modal-id');
        // Theme template overrides may still use the original modal ID.
        const $modal = modalId ? jQuery(document.getElementById(modalId)) : jQuery('#lsd-gallery-modal');
        if (!$modal.length) return;

        $modal.fadeIn();
        if (typeof ListdomPageScroll !== 'undefined') ListdomPageScroll.stop();
    });

    jQuery('.lsd-gallery-modal-close, .lsd-gallery-modal').off('click.lsdLinearGallery').on('click.lsdLinearGallery', function(e) {
        if (e.target !== this) return;

        jQuery(this).closest('.lsd-gallery-modal').fadeOut(() => {
            if (typeof ListdomPageScroll !== 'undefined') ListdomPageScroll.start();
        });
    });
}

function listdom_enable_listing_container_clicks(context) {
    const $context = context ? jQuery(context) : jQuery(document);

    if (!$context || !$context.length) return;

    $context
    .find('.lsd-listing')
    .attr('data-listdom-container-link', '1');
}

function listdom_listing_link_lightbox() {
    const findListingMap = function ($link) {
        const $skin = $link.closest('[id^="lsd_skin"]');

        if ($skin.length) {
            const skinId = parseInt(($skin.attr('id') || '').replace('lsd_skin', ''), 10);

            if (!isNaN(skinId)) {
                const linkedMap = new ListdomMaps(skinId);
                if (linkedMap.get()) return linkedMap;
            }
        }

        const mapIds = Object.keys(listdomSkinMaps || {});
        for (let i = 0; i < mapIds.length; i++) {
            const listingMap = new ListdomMaps(mapIds[i]);
            if (listingMap.get()) return listingMap;
        }

        return null;
    };

    const scrollToMapIfNeeded = function (listingMap, callback) {
        const mapInstance = listingMap ? listingMap.get() : null;
        const element = mapInstance && mapInstance.element ? mapInstance.element : null;
        const $element = element ? jQuery(element) : jQuery();

        if (!$element.length) {
            callback();
            return;
        }

        const domElement = $element.get(0);
        if (!domElement) {
            callback();
            return;
        }

        const rect = domElement.getBoundingClientRect();
        const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 0;
        const topOffset = 120;
        const isVisible = rect.top >= topOffset && rect.bottom <= viewportHeight;

        if (isVisible) {
            callback();
            return;
        }

        jQuery('html, body').stop(true).animate(
            {
                scrollTop: Math.max(($element.offset()?.top || 0) - topOffset, 0),
            },
            300,
            callback
        );
    };

    jQuery(document)
    .off("click.listdomMapLink", "a[data-listdom-map]")
    .on("click.listdomMapLink", "a[data-listdom-map]", function (e) {
        e.preventDefault();

        const $a = jQuery(this);
        const listing_id = parseInt($a.data('listing-id'), 10);
        const listingMap = findListingMap($a);
        const href = $a.attr('href');

        if (!listingMap) {
            if (href) window.location.href = href;
            return;
        }

        scrollToMapIfNeeded(listingMap, function () {
            if (listingMap.openListing(listing_id)) return;
            if (href) window.location.href = href;
        });
    });

    // Lightbox
    jQuery("a[data-listdom-lightbox]").off("click").on("click", function (e) {
        e.preventDefault();
        const listing_id = jQuery(this).data('listing-id');
        const style = jQuery(this).data('listdom-style');
        let url = jQuery(this).attr('href');

        // Add Raw to the URL
        if (url.includes('?')) url += '&raw&lsd-style=' + style;
        else url += '?raw&lsd-style=' + style;

        // Listdom Details Plugin
        new ListdomDetails(
            listing_id,
            url,
            {}
        ).lightbox();
    });

    // Panel
    jQuery("a[data-listdom-panel]").off("click").on("click", function (e) {
        e.preventDefault();
        const $a = jQuery(this);
        const listing_id = $a.data('listing-id');
        const panel = $a.data('listdom-panel');
        const style = $a.data('listdom-style');
        let url = $a.attr('href');

        // Add Raw to the URL
        if (url.includes('?')) url += '&raw&lsd-style=' + style;
        else url += '?raw&lsd-style=' + style;

        // Listdom Details Plugin
        const $details = new ListdomDetails(
            listing_id,
            url,
            {}
        );

        // Left Panel
        if (panel === 'left') $details.leftPanel();
        // Right Panel
        else if (panel === 'right') $details.rightPanel();
        // Bottom Panel
        else $details.bottomPanel();
    });

    const containerClickAttribute = 'data-listdom-container-link';
    const containerClickSelector = `.lsd-listing[${containerClickAttribute}]`;
    const interactiveTargets =
        'a, button, input, select, textarea, label, [data-listdom-lightbox], [data-listdom-panel], .lsd-listing-icons-wrapper, .lsd-listing-share';

    const findPrimaryListingLink = function ($container) {
        const selectors = [
            'a[data-listdom-panel]',
            'a[data-listdom-lightbox]',
            '.lsd-listing-title a[data-listing-id]',
            '.lsd-listing-title a[href]',
            'a[data-listing-id]'
        ];

        for (let i = 0; i < selectors.length; i++) {
            const $candidate = $container
            .find(selectors[i])
            .filter(function () {
                return !jQuery(this).closest('.lsd-listing-icons-wrapper, .lsd-listing-share').length;
            })
            .first();

            if ($candidate.length) return $candidate;
        }

        return null;
    };

    jQuery(document).off('click.listdomListingContainer', containerClickSelector).on('click.listdomListingContainer', containerClickSelector, function (e)
    {
        const $target = jQuery(e.target);
        if ($target.closest(interactiveTargets).length) return;

        const $container = jQuery(this);
        const $link = findPrimaryListingLink($container);
        if (!$link || !$link.length) return;

        if ($link.is('[data-listdom-panel], [data-listdom-lightbox]')) {
            e.preventDefault();
            $link.trigger('click');
            return;
        }

        const linkNode = $link.get(0);
        if (!linkNode) return;

        e.preventDefault();

        if (typeof linkNode.click === 'function') {
            linkNode.click();
            return;
        }

        const href = $link.attr('href');
        if (!href) return;

        const target = $link.attr('target');
        if (target && target !== '_self') window.open(href, target);
        else window.location.href = href;
    });

    jQuery('[data-listdom-cta="popup"]').off('click').on('click', function (e) {
        e.preventDefault();
        if (typeof ListdomModal === 'undefined') return;

        const target = jQuery(this).data('listdom-cta-target');
        if (!target) return;

        ListdomModal.open('#' + target, { appendToBody: true });
    });
}

function lsdCheckoutShowProcessing()
{
    const $processing = jQuery('.lsd-checkout-processing');
    if (!$processing.length) return;

    jQuery('.lsd-checkout-appreciation').addClass('lsd-util-hide');
    jQuery('.lsd-checkout-wrapper').addClass('lsd-util-hide');
    $processing.removeClass('lsd-util-hide');
}

function lsdCheckoutHideProcessing()
{
    const $processing = jQuery('.lsd-checkout-processing');
    if (!$processing.length) return;

    $processing.addClass('lsd-util-hide');
}

function lsdCheckoutRestoreFromProcessing()
{
    const $processing = jQuery('.lsd-checkout-processing');
    if (!$processing.length || $processing.hasClass('lsd-util-hide')) return;

    $processing.addClass('lsd-util-hide');
    jQuery('.lsd-checkout-wrapper').removeClass('lsd-util-hide');
}

function lsdCheckoutComplete(orderKey)
{
    lsdCheckoutHideProcessing();

    jQuery('.lsd-checkout-wrapper').addClass('lsd-util-hide');

    const $app = jQuery('.lsd-checkout-appreciation');
    $app.removeClass('lsd-util-hide');

    const $invoiceWrapper = $app.find('.lsd-checkout-appreciation-invoice');
    if ($invoiceWrapper.length)
    {
        const base = $invoiceWrapper.data('invoiceBase') || '';
        if (base && orderKey)
        {
            const sep = base.indexOf('?') !== -1 ? '&' : '?';
            const invoiceUrl = base + sep + 'lsd-invoice=' + encodeURIComponent(orderKey);

            $invoiceWrapper.find('a').attr('href', invoiceUrl);
            $invoiceWrapper.removeClass('lsd-util-hide');
        }
    }

    const url = $app.data('thankyou');
    if (url)
    {
        setTimeout(function ()
        {
            const sep = url.indexOf('?') !== -1 ? '&' : '?';
            window.location.href = url + sep + 'lsd-order=' + orderKey;

        }, 3000);
    }
}

// Listdom Actions Menu
(function ($)
{
    const menuSelector = '.lsd-actions-menu';
    const toggleSelector = '.lsd-actions-menu-toggle';
    const dropdownSelector = '.lsd-actions-menu-dropdown';
    const modalSelector = [
        '.lsd-modal',
        '.lsd-modal-backdrop',
        '.lsd-modal-content',
        '.select2-container',
        '.select2-dropdown',
        '.select2-results',
        '.select2-search',
        '.select2-selection'
    ].join(', ');

    const openClass = 'is-open';
    const openTopClass = 'is-open-top';
    const openBottomClass = 'is-open-bottom';
    const loadingClass = 'is-loading';

    setListeners();

    function setListeners() {
        // Toggle Menu
        $(document)
        .off('click.lsdDashboardActionsMenu', toggleSelector)
        .on('click.lsdDashboardActionsMenu', toggleSelector, function (e) {
            e.preventDefault();
            e.stopPropagation();

            let $menu = $(this).closest(menuSelector);

            if ($menu.hasClass(loadingClass)) return;

            toggleMenu($menu);
        });

        // Force Open Menu
        $(document)
        .off('lsd:actions-menu:open')
        .on('lsd:actions-menu:open', menuSelector, function () {
            openMenu($(this));
        });

        // Lock Menu
        $(document)
        .off('lsd:actions-menu:lock')
        .on('lsd:actions-menu:lock', menuSelector, function () {
            let $menu = $(this);

            $menu.addClass(loadingClass);
            openMenu($menu);
        });

        // Unlock Menu
        $(document)
        .off('lsd:actions-menu:unlock')
        .on('lsd:actions-menu:unlock', menuSelector, function () {
            $(this).removeClass(loadingClass);
        });

        // Close the source menu after one of its dialogs opens.
        $(document)
        .off('listdom:modal:opened.lsdDashboardActionsMenu', modalSelector)
        .on('listdom:modal:opened.lsdDashboardActionsMenu', modalSelector, function () {
            closeMenus();
        });

        // Close When Clicking Outside
        $(document)
        .off('click.lsdDashboardActionsMenuClose')
        .on('click.lsdDashboardActionsMenuClose', function (e) {
            if (shouldIgnoreOutsideClick(e)) return;

            closeMenus();
        });

        // Close With Escape
        $(document)
        .off('keydown.lsdDashboardActionsMenu')
        .on('keydown.lsdDashboardActionsMenu', function (e) {
            if (e.key === 'Escape') closeMenus();
        });

        // Recalculate Open Direction On Resize / Scroll
        $(window)
        .off('resize.lsdDashboardActionsMenu scroll.lsdDashboardActionsMenu')
        .on('resize.lsdDashboardActionsMenu scroll.lsdDashboardActionsMenu', function () {
            $(menuSelector + '.' + openClass).each(function () {
                setMenuDirection($(this));
            });
        });
    }

    function shouldIgnoreOutsideClick(e) {
        let $target = $(e.target);

        if ($target.closest(menuSelector).length) return true;
        if ($target.closest(modalSelector).length) return true;

        // Do not close any menu while one is loading.
        if ($(menuSelector + '.' + loadingClass).length) return true;

        return false;
    }

    function toggleMenu($menu) {
        if (!$menu.length) return;

        let isOpen = $menu.hasClass(openClass);

        closeMenus($menu);

        if (isOpen) {
            closeMenu($menu);
            return;
        }

        openMenu($menu);
    }

    function openMenu($menu) {
        if (!$menu.length) return;

        $menu.addClass(openClass);
        $menu.find(toggleSelector).first().attr('aria-expanded', 'true');
        setMenuDirection($menu);
    }

    function closeMenu($menu) {
        if ($menu.hasClass(loadingClass)) return;

        $menu
        .removeClass(openClass)
        .removeClass(openTopClass)
        .removeClass(openBottomClass);

        resetMenuPosition($menu);
        $menu.find(toggleSelector).first().attr('aria-expanded', 'false');
    }

    function closeMenus($except) {
        let $menus = $(menuSelector + '.' + openClass).not('.' + loadingClass);

        if ($except && $except.length) {
            $menus.not($except).each(function () {
                closeMenu($(this));
            });

            return;
        }

        $menus.each(function () {
            closeMenu($(this));
        });
    }

    function setMenuDirection($menu) {
        let $dropdown = $menu.find(dropdownSelector).first();
        let $toggle = $menu.find(toggleSelector).first();

        if (!$dropdown.length || !$toggle.length) return;

        $menu
        .removeClass(openTopClass)
        .removeClass(openBottomClass);

        let viewportHeight = $(window).height();
        let toggleRect = $toggle[0].getBoundingClientRect();

        // Temporarily force bottom position to measure real dropdown height.
        $menu.addClass(openBottomClass);

        let dropdownHeight = $dropdown.outerHeight() || 0;
        let spacing = 8;

        let spaceBelow = viewportHeight - toggleRect.bottom;
        let spaceAbove = toggleRect.top;

        $menu.removeClass(openBottomClass);

        if (spaceBelow < dropdownHeight + spacing && spaceAbove > spaceBelow) {
            $menu.addClass(openTopClass);
        } else {
            $menu.addClass(openBottomClass);
        }

        positionMenu($menu, $dropdown, $toggle);
    }

    function positionMenu($menu, $dropdown, $toggle) {
        if (!$menu.closest('.lsd-bookings-table-wrapper').length) return;

        let toggleRect = $toggle[0].getBoundingClientRect();
        let dropdownWidth = $dropdown.outerWidth() || 0;
        let dropdownHeight = $dropdown.outerHeight() || 0;
        let spacing = 8;
        let left = Math.max(spacing, toggleRect.right - dropdownWidth);
        let top = $menu.hasClass(openTopClass)
            ? Math.max(spacing, toggleRect.top - dropdownHeight - spacing)
            : toggleRect.bottom + spacing;

        $menu.addClass('is-floating');
        $dropdown.css({left: left + 'px', top: top + 'px', bottom: 'auto'});
    }

    function resetMenuPosition($menu) {
        if (!$menu.hasClass('is-floating')) return;

        $menu
        .removeClass('is-floating')
        .find(dropdownSelector)
        .first()
        .css({left: '', top: '', bottom: ''});
    }
})(jQuery);

(function($)
{
    'use strict';

    const ListdomBookingHeldTimer = {
        init: function()
        {
            this.$timers = $('[data-lsd-held-expires-at]');

            if(!this.$timers.length) return;

            this.tick();

            setInterval(function()
            {
                ListdomBookingHeldTimer.tick();
            }, 1000);
        },

        tick: function()
        {
            const now = Math.floor(Date.now() / 1000);

            this.$timers.each(function()
            {
                const $timer = $(this);
                const expiresAt = parseInt($timer.attr('data-lsd-held-expires-at'), 10) || 0;
                const $timerElement = $timer.find('.lsd-booking-held-timer');

                if(!$timerElement.length || !expiresAt) return;

                const remaining = expiresAt - now;

                if(remaining <= 0)
                {
                    $timerElement.text(ListdomBookingHeldTimer.expiredText());
                    $timer.addClass('lsd-booking-availability-held-expired');
                    return;
                }

                $timerElement.text(ListdomBookingHeldTimer.formatTime(remaining));
            });
        },

        formatTime: function(seconds)
        {
            seconds = Math.max(0, parseInt(seconds, 10) || 0);

            const hours = Math.floor(seconds / 3600);
            const minutes = Math.floor((seconds % 3600) / 60);
            const remainingSeconds = seconds % 60;

            return [
                String(hours).padStart(2, '0'),
                String(minutes).padStart(2, '0'),
                String(remainingSeconds).padStart(2, '0')
            ].join(':');
        },

        expiredText: function()
        {
            if(typeof lsdaddbok !== 'undefined' && lsdaddbok.expired)
            {
                return lsdaddbok.expired;
            }

            return 'Expired';
        }
    };

    $(function()
    {
        ListdomBookingHeldTimer.init();
    });

})(jQuery);

// Listdom Subscription Switch
(function ($) {
    const hiddenClass = 'lsd-util-hide';

    setListeners();

    function setListeners() {
        // Open Switch Modal
        $(document)
        .off('click.lsdAddSubSwitchOpen', '.lsdaddsub-switch-open')
        .on('click.lsdAddSubSwitchOpen', '.lsdaddsub-switch-open', function (e) {
            e.preventDefault();

            openSwitchModal($(this));
        });

        // Cancel Switch
        $(document)
        .off('click.lsdAddSubSwitchCancel', '.lsdaddsub-switch-cancel')
        .on('click.lsdAddSubSwitchCancel', '.lsdaddsub-switch-cancel', function (e) {
            e.preventDefault();

            cancelSwitch($(this));
        });

        // Save Switch
        $(document)
        .off('click.lsdAddSubSwitchSave', '.lsdaddsub-switch-save')
        .on('click.lsdAddSubSwitchSave', '.lsdaddsub-switch-save', function (e) {
            e.preventDefault();

            saveSwitch($(this));
        });
    }

    function openSwitchModal($button) {
        let $listingActions = $button.closest('.lsd-dashboard-listing-actions');
        let $modal = $button.siblings('.lsdaddsub-switch-modal').first();
        if (!$modal.length) $modal = $listingActions.find('.lsdaddsub-switch-modal').first();

        if ($modal.length && $listingActions.length && !$modal.parent().is($listingActions)) {
            $listingActions.append($modal);
        }

        ListdomModal.open($modal, {
            appendToBody: false
        });
    }

    function cancelSwitch($button) {
        let $modal = $button.closest('.lsd-modal');
        let $dropdown = $modal.find('.lsdaddsub-switch');

        resetSwitchDropdown($dropdown);
        clearSwitchMessage($modal.find('.lsdaddsub-switch-message'));

        ListdomModal.close($modal);
    }

    function saveSwitch($button) {
        let $modal = $button.closest('.lsd-modal');
        let $dropdown = $modal.find('.lsdaddsub-switch');

        let listing_id = $dropdown.data('listing');
        let original_subscription_id = $dropdown.data('original-subscription');
        let subscription_id = $dropdown.val();
        let nonce = $dropdown.data('nonce');

        let $message = $modal.find('.lsdaddsub-switch-message');
        $message.removeClass(hiddenClass);

        const loading = new ListdomButtonLoader($button);
        loading.start($button.text());

        $.ajax({
            url: lsd.ajaxurl,
            data:
                'id=' +
                listing_id +
                '&subscription=' +
                subscription_id +
                '&_wpnonce=' +
                nonce +
                '&action=lsdaddsub_switch',
            dataType: 'json',
            type: 'post',
            success: function (response) {
                if (response.success) {
                    switchSuccess(response, $modal, $dropdown, $message, subscription_id);
                } else {
                    switchError(response, $dropdown, $message, original_subscription_id);
                }
            },
            error: function () {
                switchError({
                    message: 'Something went wrong. Please try again.'
                }, $dropdown, $message, original_subscription_id);
            },
            complete: function () {
                loading.stop();
            }
        });
    }

    function switchSuccess(response, $modal, $dropdown, $message, subscription_id) {
        $dropdown.data('original-subscription', subscription_id);
        $message.html(response.message);

        setTimeout(function () {
            ListdomModal.close($modal);
            clearSwitchMessage($message);
        }, 2000);
    }

    function switchError(response, $dropdown, $message, original_subscription_id) {
        $message.html(listdom_alertify(response.message, 'lsd-error'));

        if (original_subscription_id) {
            $dropdown.val(original_subscription_id);
        }
    }

    function resetSwitchDropdown($dropdown) {
        let originalSubscriptionId = $dropdown.data('original-subscription');

        $dropdown.val(originalSubscriptionId);
    }

    function clearSwitchMessage($message) {
        $message.html('').addClass(hiddenClass);
    }
})(jQuery);

(function ($) {
    // Document is Ready!
    $(document).ready(function () {
        // Trigger
        listdom_onload();
        if (typeof window.grecaptcha !== 'undefined' && typeof window.grecaptcha.ready === 'function') {
            window.grecaptcha.ready(function () {
                if (typeof window.lsdDashboardInitRecaptcha === 'function') window.lsdDashboardInitRecaptcha($(document));
            });
        }

        // Checkout gateway tabs
        $(document).on('click', '.lsd-checkout-tabs-nav a', function (e) {
            e.preventDefault();

            const $a = $(this);
            const gateway = $a.data('gateway');
            const $wrapper = $a.closest('.lsd-fe-tabs');
            const $li = $a.parent('li');

            $li.siblings().removeClass('lsd-active');
            $li.addClass('lsd-active');

            $wrapper.find('.lsd-gateway-form').addClass('lsd-util-hide');
            $wrapper.find('#lsd-gateway-form-' + gateway).removeClass('lsd-util-hide');
        });

        $(document).on('click', '.lsd-membership-active-package-tabs .lsd-fe-tabs-nav a', function (e) {
            e.preventDefault();

            const $a = $(this);
            const $li = $a.parent('li');
            const tab = $li.data('tab');
            const $wrapper = $a.closest('.lsd-membership-active-package-tabs');

            if (!tab || !$wrapper.length) return;

            $li.siblings().removeClass('lsd-active');
            $li.addClass('lsd-active');

            $wrapper.find('.lsd-tab-content').removeClass('lsd-tab-content-active');
            $wrapper.find('.lsd-tab-content[data-tab-content="' + tab + '"]').addClass('lsd-tab-content-active');
        });

        // Checkout button
        $(document).on('click', '.lsd-checkout-button', function (e) {
            e.preventDefault();

            const $btn = $(this);
            if ($btn.data('lsdCheckoutLoading')) return;

            const nonce = $btn.data('nonce');
            const gateway = $btn.data('gateway');
            const $wrapper = $btn.closest('.lsd-gateway-wrapper');
            const $response = $wrapper.find('.lsd-checkout-response');
            const message = $wrapper.find('.lsd-checkout-message').val() || '';
            const name = $wrapper.find('.lsd-checkout-user-name').val() || '';
            const email = $wrapper.find('.lsd-checkout-user-email').val() || '';
            const failureMessage = (typeof lsd !== 'undefined' && lsd.i18n_checkout_failed)
                ? lsd.i18n_checkout_failed
                : 'Unable to complete checkout. Please try again.';

            const showResponse = function (responseMessage)
            {
                const text = responseMessage || failureMessage;

                if (typeof listdom_alertify === 'function') $response.html(listdom_alertify(text, 'lsd-error'));
                else $response.text(text);
            };

            const consentEl = $wrapper.find('input[name="lsd_privacy_consent"]').get(0);

            if (consentEl && consentEl.required)
            {
                if (!consentEl.checked)
                {
                    if (typeof consentEl.reportValidity === 'function') consentEl.reportValidity();
                    return;
                }

                // Clear message when checked
                consentEl.setCustomValidity('');
            }

            const consentValue = consentEl && consentEl.checked ? '1' : '';
            const ajaxUrl = typeof lsd !== 'undefined' ? lsd.ajaxurl : '';
            if (!ajaxUrl)
            {
                showResponse(failureMessage);
                return;
            }

            const loading = typeof ListdomButtonLoader === 'function' ? new ListdomButtonLoader($btn) : null;
            if (loading) loading.start($btn.text().trim());
            else $btn.prop('disabled', true).addClass('lsd-loading');

            $btn.data('lsdCheckoutLoading', true);
            $response.empty();
            let succeeded = false;

            $.ajax({
                url: ajaxUrl,
                data: {action: 'lsd_checkout', _wpnonce: nonce, gateway: gateway, message: message, name: name, email: email, lsd_privacy_consent: consentValue},
                dataType: 'json',
                type: 'post',
                success: function (res) {
                    if (res && parseInt(res.success, 10) === 1) {
                        succeeded = true;
                        lsdCheckoutComplete(res.key ? res.key : res.order_id);
                        return;
                    }

                    lsdCheckoutRestoreFromProcessing();
                    showResponse(res && res.message ? res.message : failureMessage);
                },
                error: function () {
                    lsdCheckoutRestoreFromProcessing();
                    showResponse(failureMessage);
                },
                complete: function () {
                    $btn.removeData('lsdCheckoutLoading');
                    if (succeeded) return;

                    if (loading) loading.stop();
                    else $btn.prop('disabled', false).removeClass('lsd-loading');
                }
            });
        });

        // Profile Contact Form
        $(document).off("submit.lsdProfileContactForm", ".lsd-profile-contact-form").on("submit.lsdProfileContactForm", ".lsd-profile-contact-form", function (e) {
            e.preventDefault();

            let $form = $(this);
            let $alert = $(".lsd-profile-contact-form-alert");

            let id = $form.data("id");
            let data = $form.serialize();

            // Loading Style
            $form.addClass("lsd-loading");

            // Disable the Button
            $(
                "#lsd_profile_contact_form_" +
                id +
                " .lsd-profile-contact-form-button button"
            ).prop("disabled", "disabled");

            // Alert
            $alert.html("");

            $.ajax({
                url: lsd.ajaxurl,
                data: data,
                dataType: "json",
                type: "post",
                success: function (response) {
                    // Loading Style
                    $form.removeClass("lsd-loading");

                    // Enable the Button
                    $(
                        "#lsd_profile_contact_form_" +
                        id +
                        " .lsd-profile-contact-form-button button"
                    ).removeProp("disabled");

                    if (response.success) {
                        $form.hide();
                        $alert.html(listdom_alertify(response.message, "lsd-success"));
                    } else $alert.html(listdom_alertify(response.message, "lsd-error"));
                },
                error: function () {
                    // Loading Style
                    $form.removeClass("lsd-loading");

                    // Enable the Button
                    $(
                        "#lsd_profile_contact_form_" +
                        id +
                        " .lsd-profile-contact-form-button button"
                    ).removeProp("disabled");
                },
            });
        });

        // Contact Form
        $(document).off("submit.lsdOwnerContactForm", ".lsd-owner-contact-form").on("submit.lsdOwnerContactForm", ".lsd-owner-contact-form", function (e) {
            e.preventDefault();

            let $form = $(this);
            let $alert = $form.siblings(".lsd-owner-contact-form-alert");
            let $button = $form.find('button[type="submit"]');

            let data = $form.serialize();

            // Loading Style
            $form.addClass("lsd-loading");

            // Disable the Button
            $button.prop("disabled", true);

            // Alert
            $alert.html("");

            $.ajax({
                url: lsd.ajaxurl,
                data: data,
                dataType: "json",
                type: "post",
                success: function (response) {
                    // Loading Style
                    $form.removeClass("lsd-loading");

                    // Enable the Button
                    $button.prop("disabled", false);

                    if (response.success) {
                        $form.hide();
                        $alert.html(listdom_alertify(response.message, "lsd-success"));
                    } else $alert.html(listdom_alertify(response.message, "lsd-error"));
                },
                error: function () {
                    // Loading Style
                    $form.removeClass("lsd-loading");

                    // Enable the Button
                    $button.prop("disabled", false);
                    $alert.html(listdom_alertify(lsd.i18n_message_send_failed || "Unable to send your message. Please try again.", "lsd-error"));
                },
            });
        });

        // Report Abuse
        $(document).off("submit.lsdReportAbuseForm", ".lsd-report-abuse-form").on("submit.lsdReportAbuseForm", ".lsd-report-abuse-form", function (e) {
            e.preventDefault();

            let $form = $(this);
            let $alert = $form.siblings(".lsd-report-abuse-form-alert");
            let $button = $form.find('button[type="submit"]');

            let data = $form.serialize();

            // Loading Style
            $form.addClass("lsd-loading");

            // Disable the Button
            $button.prop("disabled", true);

            // Alert
            $alert.html("");

            $.ajax({
                url: lsd.ajaxurl,
                data: data,
                dataType: "json",
                type: "post",
                success: function (response) {
                    // Loading Style
                    $form.removeClass("lsd-loading");

                    // Enable the Button
                    $button.prop("disabled", false);

                    if (response.success) {
                        $form.hide();
                        $alert.html(listdom_alertify(response.message, "lsd-success"));
                    } else $alert.html(listdom_alertify(response.message, "lsd-error"));
                },
                error: function () {
                    // Loading Style
                    $form.removeClass("lsd-loading");

                    // Enable the Button
                    $button.prop("disabled", false);
                    $alert.html(listdom_alertify(lsd.i18n_message_send_failed || "Unable to send your message. Please try again.", "lsd-error"));
                },
            });
        });

        // Claim Form
        $(".lsdaddclm-claim-form").on("submit", function (e) {
            e.preventDefault();

            let id = $(this).data("id");

            // Form Data
            let fd = new FormData();

            let fields = $(this).find($(":input")).serializeArray();
            jQuery.each(fields, function (i, field) {
                fd.append(field.name, field.value);
            });

            // Append File
            let $file = $("#lsd_claim_form_file");
            let files = $file.prop("files");
            if (files && files.length)
                fd.append("claim[file]", files[0]);

            let $alert = $(".lsd-claim-form-alert");
            let $form = $("#lsd_claim_form_" + id);
            let $button = $form.find(".lsd-form-button button");

            // Loading Style
            $form.addClass("lsd-loading");

            // Disable the Button
            $button.prop("disabled", "disabled");

            // Clear and Hide Previous Alert
            $alert.empty().addClass("lsd-util-hide");

            $.ajax({
                url: lsd.ajaxurl,
                type: "POST",
                data: fd,
                dataType: "json",
                processData: false,
                contentType: false,
                success: function (response) {
                    // Enable the Button
                    $button.removeProp("disabled");

                    // Loading Style
                    $form.removeClass("lsd-loading");

                    if (response.success) {
                        // Hide Form
                        $form.hide();

                        // Alert
                        $alert.removeClass("lsd-util-hide").html(listdom_alertify(response.message, "lsd-success"));

                        // Redirect to Payment Page
                        if (response.data.next) {
                            setTimeout(function () {
                                window.location.replace(response.data.next);
                            }, 2000);
                        }
                    } else $alert.removeClass("lsd-util-hide").html(listdom_alertify(response.message, "lsd-error"));
                },
                error: function () {
                    // Loading Style
                    $form.removeClass("lsd-loading");

                    // Enable the Button
                    $button.removeProp("disabled");
                },
            });
        });

        // Claim Checkout Form
        $(".lsdaddclm-claim-checkout-form").on("submit", function (e) {
            e.preventDefault();

            let id = $(this).data("id");
            let data = $(this).serialize();

            // Elements
            let $form = $("#lsd_claim_form_checkout_" + id);
            let $button = $form.find("button");
            let $alert = $(".lsd-claim-checkout-form-alert");

            // Loading Style
            $form.addClass("lsd-loading");

            // Disable the Button
            $button.prop("disabled", "disabled");

            // Remove Alert
            $alert.html("");

            $.ajax({
                url: lsd.ajaxurl,
                data: data,
                dataType: "json",
                type: "post",
                success: function (response) {
                    // Loading Style
                    $form.removeClass("lsd-loading");

                    // Enable the Button
                    $button.removeProp("disabled");

                    if (response.success) {
                        // Alert
                        $alert.html(listdom_alertify(response.message, "lsd-success"));

                        // Redirect to Payment Page
                        if (response.data.next) {
                            setTimeout(function () {
                                window.location.replace(response.data.next);
                            }, 1000);
                        }
                    } else {
                        // Alert
                        $alert.html(listdom_alertify(response.message, "lsd-error"));
                    }
                },
                error: function () {
                    // Loading Style
                    $form.removeClass("lsd-loading");

                    // Enable the Button
                    $button.removeProp("disabled");
                },
            });
        });

        // Top Up Checkout Form
        $(".lsdaddtup-topup-checkout-form").on("submit", function (e) {
            e.preventDefault();

            let $form = $(this);
            let data = $form.serialize();

            // Elements
            let $button = $form.find("button");
            let $alert = $form.closest(".lsd-topup-form").find(".lsd-topup-checkout-form-alert");

            // Loading Style
            $form.addClass("lsd-loading");

            // Disable the Button
            $button.prop("disabled", "disabled");

            // Remove Alert
            $alert.html("");

            $.ajax({
                url: lsd.ajaxurl,
                data: data,
                dataType: "json",
                type: "post",
                success: function (response) {
                    // Loading Style
                    $form.removeClass("lsd-loading");

                    // Enable the Button
                    $button.removeProp("disabled");

                    if (response.success) {
                        // Alert
                        $alert.html(listdom_alertify(response.message, "lsd-success"));

                        // Redirect to Payment Page
                        if (response.data.next) {
                            setTimeout(function () {
                                window.location.replace(response.data.next);
                            }, 1000);
                        }
                    } else {
                        // Alert
                        $alert.html(listdom_alertify(response.message, "lsd-error"));
                    }
                },
                error: function () {
                    // Loading Style
                    $form.removeClass("lsd-loading");

                    // Enable the Button
                    $button.removeProp("disabled");
                },
            });
        });

        // Labelize Checkout Form
        $(document).off("click.lsdLabelize", ".lsd-labelize-button").on("click.lsdLabelize", ".lsd-labelize-button", function (e) {
            e.preventDefault();

            let $button = $(this);
            let listing_id = $button.data("id");
            let nonce = $button.data("nonce");
            let $wrapper = $button.closest(".lsd-labelize-metabox");

            let labels = "";
            $wrapper.find(".lsd-labelize-label:checked").each(function () {
                labels += $(this).val() + ",";
            });

            // Elements
            let $alert = $wrapper.find(".lsd-labelize-checkout-form-alert");

            // Loading Style
            $wrapper.addClass("lsd-loading");

            // Disable the Button
            $button.prop("disabled", "disabled");

            // Remove Alert
            $alert.html("");

            $.ajax({
                url: lsd.ajaxurl,
                data:
                    "id=" +
                    listing_id +
                    "&_wpnonce=" +
                    nonce +
                    "&action=lsdaddlbl_labelize_checkout&labels=" +
                    labels,
                dataType: "json",
                type: "post",
                success: function (response) {
                    // Loading Style
                    $wrapper.removeClass("lsd-loading");

                    // Enable the Button
                    $button.removeProp("disabled");

                    if (response.success) {
                        let html = "";

                        if (response.notice) html += listdom_alertify(response.notice, "lsd-warning");
                        if (response.message) html += listdom_alertify(response.message, "lsd-success");

                        $alert.html(html);
                    } else {
                        // Alert
                        $alert.html(listdom_alertify(response.message, "lsd-error"));
                    }
                },
                error: function () {
                    // Loading Style
                    $wrapper.removeClass("lsd-loading");

                    // Enable the Button
                    $button.removeProp("disabled");
                },
            });
        });

        // Subscription Checkout Form
        $(document).on("submit", ".lsd-package-checkout-form", function (e) {
            e.preventDefault();

            let id = $(this).data("id");
            let data = $(this).serialize();

            // Elements
            let $form = $(this);
            let $button = $form.find("button");
            let $wrapper = $form.closest("#lsd_dashboard_packages");
            let $message = $form.find(".lsd-dashboard-subscription-purchase-message");

            if (!$wrapper.length) {
                $wrapper = $form;
            }

            $message.html("");

            const loading = new ListdomButtonLoader($button);

            loading.start($button.text());

            $.ajax({
                url: lsd.ajaxurl,
                data: data,
                dataType: "json",
                type: "post",
                success: function (response) {

                    loading.stop();

                    if (response.success) {
                        // Redirect to Payment Page
                        if (response.data && response.data.next) {
                            setTimeout(function () {
                                window.location.replace(response.data.next);
                            }, 100);
                        }
                    } else {
                        if (response.message) {
                            $message.html(listdom_alertify(response.message, "lsd-error"));
                        }
                    }
                },
                error: function () {
                    loading.stop();

                    $message.html(listdom_alertify("Unable to start checkout right now.", "lsd-error"));
                },
            });
        });

        // Review Form
        $(document).off("submit.lsdReviewForm", ".lsdaddrev-review-form").on("submit.lsdReviewForm", ".lsdaddrev-review-form", function (e) {
            e.preventDefault();

            let image_module = $(this).data("images");

            let $form = $(this);
            let $alert = $form.closest(".lsd-reviews-form").find(".lsd-review-form-alert");
            let $button = $form.find('button[type="submit"]');

            // Form Data
            let fd = new FormData();

            let fields = $(this).find($(":input")).serializeArray();
            jQuery.each(fields, function (i, field) {
                fd.append(field.name, field.value);
            });

            // Append Images
            let $images = $form.find(".lsd-review-form-images-input");
            if (image_module && typeof $images.prop("files") !== "undefined") {
                jQuery.each($images.prop("files"), function (i, file) {
                    fd.append("review-images[]", file);
                });
            }

            // Loading Style
            $form.addClass("lsd-loading");

            // Disable the Button
            $button.prop("disabled", true);

            // Remove Alert
            $alert.html("");

            $.ajax({
                url: lsd.ajaxurl,
                data: fd,
                type: "POST",
                dataType: "json",
                processData: false,
                contentType: false,
                success: function (response) {
                    // Enable the Button
                    $button.prop("disabled", false);

                    // Loading Style
                    $form.removeClass("lsd-loading");

                    // Reset Recaptcha
                    if (typeof window.lsdResetRecaptcha === 'function') window.lsdResetRecaptcha($form);

                    if (response.success) {
                        // Hide Form
                        $form.hide();

                        // Alert
                        $alert.html(listdom_alertify(response.message, "lsd-success"));
                    } else $alert.html(listdom_alertify(response.message, "lsd-error"));
                },
                error: function () {
                    // Loading Style
                    $form.removeClass("lsd-loading");

                    $alert.html(listdom_alertify(lsd.i18n_review_submit_failed || "Unable to submit your review. Please try again.", "lsd-error"));

                    // Enable the Button
                    $button.prop("disabled", false);
                },
            });
        });

        // Reviews Sort
        $(".lsdaddrev-sort").on("submit", function (e) {
            e.preventDefault();

            let $form = $(this);
            let $module = $form.parent();
            let data = $form.serialize();

            // Loading Style
            $module.addClass("lsd-loading");

            $.ajax({
                url: lsd.ajaxurl,
                data: data,
                type: "post",
                dataType: "json",
                success: function (response) {
                    // Loading Style
                    $module.removeClass("lsd-loading");

                    if (response.success) {
                        // Update HTML
                        $module.find($("ul")).html(response.html);

                        // Trigger
                        listdom_onload();
                    }
                },
                error: function () {
                    // Loading Style
                    $module.removeClass("lsd-loading");
                },
            });
        });

        // Auction Form
        $(".lsdaddauc-auction-form").on("submit", function (e) {
            e.preventDefault();

            let $form = $(this);
            let data = $(this).serialize();

            let $alert = $form.parent().find($(".lsd-auction-form-alert"));
            let $button = $form.find($(".lsd-row-submit button"));

            // Loading Style
            $form.addClass("lsd-loading");

            // Disable the Button
            $button.prop("disabled", "disabled");

            // Remove Alert
            $alert.html("");

            $.ajax({
                url: lsd.ajaxurl,
                data: data,
                type: "post",
                dataType: "json",
                success: function (response) {
                    // Enable the Button
                    $button.removeProp("disabled");

                    // Loading Style
                    $form.removeClass("lsd-loading");

                    if (response.success) {
                        // Hide Form
                        $form.hide();

                        // Alert
                        $alert.html(listdom_alertify(response.message, "lsd-success"));
                    } else $alert.html(listdom_alertify(response.message, "lsd-error"));
                },
                error: function () {
                    // Loading Style
                    $form.removeClass("lsd-loading");

                    // Hide Form
                    $form.hide();

                    // Enable the Button
                    $button.removeProp("disabled");
                },
            });
        });

        // Booking Period
        $(".lsdaddbok-period").on("apply.daterangepicker", function () {
            let $input = $(this);
            let $form = $input.closest("form");
            let invalidMessage = $input.data("lsd-booking-range-invalid-message");

            if (invalidMessage) {
                $form.find(".lsd-booking-inquiry-alert").html(listdom_alertify(invalidMessage, "lsd-error"));
                return;
            }

            $form.submit();
        });

        // Booking Inquiry
        $(".lsd-booking-inquiry-form").on("submit", function (e) {
            e.preventDefault();

            let $form = $(this);
            let $button = $form.find('.lsd-booking-inquiry-submit');
            let $module = $form.parent();
            let $alert = $form.find('.lsd-booking-inquiry-alert');
            let data = $form.serialize();

            // Loading Style
            const loading = new ListdomButtonLoader($button);
            loading.start($button.text());
            $alert.html("");

            $.ajax({
                url: lsd.ajaxurl,
                data: data,
                type: "post",
                dataType: "json",
                success: function (response) {
                    // Loading Style
                    loading.stop();

                    if (response.success) {
                        // Update HTML
                        $module.find($(".lsd-booking-bookables")).html(response.html);

                        setTimeout(function () {
                            let $grecaptcha = $module.find($(".g-recaptcha"));
                            if (typeof grecaptcha !== "undefined" && $grecaptcha.length) {
                                let siteKey = $grecaptcha.data("sitekey");
                                grecaptcha.render($grecaptcha.get(0), {
                                    sitekey: siteKey,
                                });
                            }
                        }, 500);

                        // Trigger
                        listdom_onload();

                        // Booking Form
                        lsdaddbok_trigger_booking_form();
                        lsdaddbok_bind_clear_buttons($module);
                    } else if (response.message) {
                        $alert.html(listdom_alertify(response.message, "lsd-error"));
                    }
                },
                error: function () {
                    // Loading Style
                    loading.stop();
                },
            });
        });

        // Booking Form
        lsdaddbok_trigger_booking_form();
        lsdaddbok_bind_clear_buttons(document);

        // Booking Manage Actions
        lsdaddbok_trigger_booking_manage_actions();

        // Job Application
        $(".lsdaddjob-application-form").on("submit", function (e) {
            e.preventDefault();

            let $form = $(this);
            let $module = $form.parent();
            let $message = $module.find($(".lsdaddjob-application-message"));
            let $resume = $form.find('input[name="resume"]');
            let $cover = $form.find('input[name="cover"]');

            // Form Data
            let fd = new FormData();

            let fields = $form.find($(":input")).serializeArray();
            jQuery.each(fields, function (i, field) {
                fd.append(field.name, field.value);
            });

            // Append Resume
            if (typeof $resume.prop("files")[0] !== "undefined")
                fd.append("resume", $resume.prop("files")[0]);

            // Append Cover Letter
            if (typeof $cover.prop("files")[0] !== "undefined")
                fd.append("cover", $cover.prop("files")[0]);

            // Loading Style
            $module.addClass("lsd-loading");

            // Remove Message
            $message.html("");

            $.ajax({
                url: lsd.ajaxurl,
                data: fd,
                type: "POST",
                dataType: "json",
                processData: false,
                contentType: false,
                success: function (response) {
                    // Loading Style
                    $module.removeClass("lsd-loading");

                    if (response.success) {
                        // Hide Form
                        $form.slideUp();

                        // Show message
                        $message.html(listdom_alertify(response.message, "lsd-success"));
                    } else {
                        // Show message
                        $message.html(listdom_alertify(response.message, "lsd-error"));
                    }
                },
                error: function () {
                    // Loading Style
                    $module.removeClass("lsd-loading");
                },
            });
        });

        // Application Manage Actions
        lsdaddjob_trigger_application_manage_actions();

        // Terms Dropdown
        $(document).off("change.lsdTermsDropdown", ".lsd-terms-dropdown select").on("change.lsdTermsDropdown", ".lsd-terms-dropdown select", function () {
            let dropdown = $(this);
            if (dropdown.val() > 0) dropdown.parent().submit();
        });

        /**
         * Sortable tab system
         */
        $(".lsd-sortable").sortable();

        // Lightbox
        let $gallery = $(".lsd-image-lightbox a");
        if ($gallery.length) {
            $gallery.simpleLightbox({});
        }

        /**
         * Listdom Rate Field
         */
        $(document).off("click.lsdRateField", ".lsd-rate .lsd-rate-stars a").on("click.lsdRateField", ".lsd-rate .lsd-rate-stars a", function (e) {
            e.preventDefault();

            let $star = $(this);
            let $wrapper = $star.parent().parent();
            let $input = $wrapper.find("input.lsd-rate-input");

            // New Rate
            let rate = $star.data("rating-value");

            // Update Dropdown
            $input.val(rate).trigger("change");

            // Update Stars
            $wrapper.find(".lsd-rate-stars a").each(function () {
                let stars = $(this).data("rating-value");
                $(this).attr({'aria-checked': rate === stars ? 'true' : 'false', tabindex: rate === stars ? '0' : '-1'});
                if (rate >= stars) {
                    $(this).addClass("lsd-rate-selected");
                    $(this).find("i").removeClass("far").addClass("fas");
                } else {
                    $(this).removeClass("lsd-rate-selected");
                    $(this).find("i").removeClass("fas").addClass("far");
                }
            });
        });

        $(document).off('keydown.lsdRateField', '.lsd-rate-stars [role="radio"]').on('keydown.lsdRateField', '.lsd-rate-stars [role="radio"]', function (event) {
            const $stars = $(this).parent().children('[role="radio"]');
            let index = $stars.index(this);
            if (event.key === 'ArrowRight' || event.key === 'ArrowUp') index = (index + 1) % $stars.length;
            else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') index = (index - 1 + $stars.length) % $stars.length;
            else if (event.key === 'Home') index = 0;
            else if (event.key === 'End') index = $stars.length - 1;
            else if (event.key !== ' ') return;

            event.preventDefault();
            $stars.eq(index).trigger('click').trigger('focus');
        });

        // Open iframe links in new window
        if ($("body").hasClass("lsd-raw-page")) $("a").attr("target", "_parent");

        // LightSlider
        listdom_image_slider();

        const $modal = jQuery('.lsd-gallery-modal');
        if ($modal.length) {
            $modal.appendTo('body');
        }

        // Linear Gallery
        listdom_linear_gallery_modal();

        if (typeof window.lsdDashboardInitTaxonomyModals === 'function') window.lsdDashboardInitTaxonomyModals($(document));

        /**
         * Listdom Color Picker
         */
        if (typeof $.fn.wpColorPicker !== 'undefined')
        {
            $('.lsd-colorpicker').wpColorPicker();
        }

        // Listing Claims dashboard
        $('.lsd-dashboard-claims').each(function ()
        {
            const $root = $(this);
            if ($root.data('lsdClaimsReady')) return;

            const $modal = $root.find('#lsd_dashboard_claims_popup');
            const ajaxUrl = ($root.data('claimsAjaxUrl') || lsd.ajaxurl || '').toString();
            const listingsNonce = ($root.data('claimsListingsNonce') || '').toString();
            const messageSelectListing = ($root.data('claimsMessageSelectListing') || '').toString();
            const messageRequestFailed = ($root.data('claimsMessageRequestFailed') || '').toString();
            const messageRemoveListing = ($root.data('claimsMessageRemoveListing') || '').toString();
            const selectedListings = {};
            let popupSearchTimer = 0;
            let nextPage = 0;
            let hasMore = false;
            let loading = false;
            let reload = false;

            const showMessage = function (message, type)
            {
                if (!message) return;

                if (typeof listdom_notify === 'function')
                {
                    listdom_notify(message, type || 'lsd-info');
                    return;
                }

                window.alert(message);
            };

            const selectedIds = function ()
            {
                return Object.keys(selectedListings).filter(function (listingId)
                {
                    return !!selectedListings[listingId];
                });
            };

            const updateSelectedListings = function ()
            {
                const listingIds = selectedIds();
                const $selected = $modal.find('.lsd-claim-selected-listings');

                $modal.find('.lsd-claim-selected-listing-count').text(listingIds.length);
                $selected.empty().toggleClass('has-items', listingIds.length > 0);

                $.each(listingIds, function (_, listingId)
                {
                    const listing = selectedListings[listingId];
                    const removeLabel = messageRemoveListing ? messageRemoveListing + ': ' + listing.title : listing.title;
                    const $pill = $('<span>', { class: 'lsd-dashboard-promotions-selected-pill' });
                    const $remove = $('<button>', {
                        type: 'button',
                        class: 'lsd-dashboard-promotions-selected-pill-remove',
                        'data-listing-id': listingId,
                        'aria-label': removeLabel
                    }).append($('<i>', { class: 'lsd-fe-icon fa fa-trash-alt', 'aria-hidden': 'true' }));

                    $pill.append($('<span>').text(listing.title)).append($remove);
                    $selected.append($pill);
                });

                $modal.find('.lsd-claim-popup-listing-checkbox').each(function ()
                {
                    const $checkbox = $(this);
                    const listingId = ($checkbox.val() || '').toString();
                    $checkbox.prop('checked', !!selectedListings[listingId]);
                    $checkbox.closest('.lsd-dashboard-promotions-modal-item').toggleClass('is-selected', !!selectedListings[listingId]);
                });
            };

            const selectListing = function ($checkbox)
            {
                const listingId = ($checkbox.val() || '').toString();
                if (!listingId) return;

                $.each(selectedListings, function (id)
                {
                    delete selectedListings[id];
                });

                if ($checkbox.is(':checked'))
                {
                    selectedListings[listingId] = {
                        title: ($checkbox.data('listingTitle') || '').toString(),
                        url: ($checkbox.data('claimUrl') || '').toString()
                    };
                }

                updateSelectedListings();
            };

            const setLoading = function (state)
            {
                loading = state;
                $modal.find('.lsd-claim-modal-results').toggleClass('is-loading', state);
                $modal.find('.lsd-claim-modal-loading').toggleClass('lsd-util-hide', !state);
            };

            const fetchListings = function (reset)
            {
                if (loading)
                {
                    if (reset) reload = true;
                    return;
                }
                if (!reset && !hasMore) return;

                const page = reset ? 1 : nextPage;
                if (page < 1) return;

                const searchValue = (($modal.find('.lsd-claim-popup-search').val() || '').toString()).trim();
                const $list = $modal.find('.lsd-claim-modal-list');
                if (reset)
                {
                    nextPage = 0;
                    hasMore = false;
                    $list.empty().addClass('lsd-util-hide');
                    $modal.find('.lsd-claim-modal-results').scrollTop(0);
                }

                setLoading(true);
                $.ajax({
                    url: ajaxUrl,
                    type: 'post',
                    dataType: 'json',
                    data: {
                        action: 'lsd_dashboard_claims_listings',
                        _wpnonce: listingsNonce,
                        page: page,
                        search: searchValue.length >= 3 ? searchValue : '',
                        category_id: ($modal.find('.lsd-claim-popup-category').val() || '').toString()
                    },
                    success: function (response)
                    {
                        if (!response || parseInt(response.success, 10) !== 1 || !response.data)
                        {
                            showMessage(response && response.message ? response.message : messageRequestFailed, 'lsd-error');
                            return;
                        }

                        if (reset) $list.html(response.data.html || '');
                        else
                        {
                            const $group = $list.find('.lsd-dashboard-promotions-modal-list-group').first();
                            const $items = $(response.data.html || '').find('.lsd-dashboard-promotions-modal-item');

                            if ($group.length && $items.length) $group.append($items);
                            else $list.append(response.data.html || '');
                        }

                        nextPage = parseInt(response.data.next_page, 10) || 0;
                        hasMore = parseInt(response.data.has_more, 10) === 1;
                        $list.toggleClass('lsd-util-hide', parseInt(response.data.total, 10) < 1);
                        $modal.find('.lsd-claim-modal-empty').toggleClass('lsd-util-hide', parseInt(response.data.total, 10) > 0);
                        updateSelectedListings();
                    },
                    error: function ()
                    {
                        showMessage(messageRequestFailed, 'lsd-error');
                    },
                    complete: function ()
                    {
                        setLoading(false);

                        if (reload)
                        {
                            reload = false;
                            fetchListings(true);
                        }
                    }
                });
            };

            const sortActiveClaims = function ()
            {
                const sort = ($root.find('.lsd-claim-dashboard-sort').val() || '').toString();
                const $section = $root.find('.lsd-claim-dashboard-active-section');
                const cards = $section.children('.lsd-claim-dashboard-active-card').get();

                cards.sort(function (first, second)
                {
                    const $first = $(first);
                    const $second = $(second);
                    const firstTitle = ($first.data('sortTitle') || '').toString();
                    const secondTitle = ($second.data('sortTitle') || '').toString();

                    if (sort === 'title_asc') return firstTitle.localeCompare(secondTitle);
                    if (sort === 'title_desc') return secondTitle.localeCompare(firstTitle);

                    const firstExpiry = parseInt($first.data('sortExpiry'), 10) || 0;
                    const secondExpiry = parseInt($second.data('sortExpiry'), 10) || 0;
                    if (firstExpiry === secondExpiry) return firstTitle.localeCompare(secondTitle);
                    if (!firstExpiry) return 1;
                    if (!secondExpiry) return -1;

                    return sort === 'expiry_desc' ? secondExpiry - firstExpiry : firstExpiry - secondExpiry;
                });

                $.each(cards, function (_, card)
                {
                    $section.append(card);
                });
            };

            $root.on('click.lsdClaimOpenPopup', '.lsd-claim-open-popup', function (event)
            {
                event.preventDefault();
                if (!$modal.length || typeof window.ListdomModal === 'undefined') return;

                $.each(selectedListings, function (listingId)
                {
                    delete selectedListings[listingId];
                });
                updateSelectedListings();

                const $category = $modal.find('.lsd-claim-popup-category');
                if ($category.length && typeof $.fn.select2 !== 'undefined' && !$category.data('lsdClaimPopupSelect2'))
                {
                    $category.select2({
                        allowClear: true,
                        placeholder: $category.attr('placeholder'),
                        width: '100%',
                        minimumResultsForSearch: 0,
                        shouldFocusInput: () => false,
                    });
                    $category.data('lsdClaimPopupSelect2', true);
                }

                window.ListdomModal.open($modal, { appendToBody: true });
                fetchListings(true);
            })
            .on('click.lsdClaimSearch', '.lsd-claim-dashboard-search-submit', function (event)
            {
                event.preventDefault();

                const $search = $(this).closest('.lsd-claim-dashboard-search');
                const term = (($search.find('.lsd-claim-dashboard-search-input').val() || '').toString()).toLowerCase().trim();
                const target = ($search.data('target') || '').toString();
                const items = ($search.data('items') || '').toString();

                if (!target || !items) return;
                $root.find(target).find(items).each(function ()
                {
                    const $item = $(this);
                    const haystack = ($item.data('search') || '').toString().toLowerCase();
                    $item.toggle(term === '' || haystack.indexOf(term) !== -1);
                });
            })
            .on('keydown.lsdClaimSearch', '.lsd-claim-dashboard-search-input', function (event)
            {
                if (event.key === 'Enter')
                {
                    event.preventDefault();
                    $(this).closest('.lsd-claim-dashboard-search').find('.lsd-claim-dashboard-search-submit').trigger('click');
                }
            })
            .on('change.lsdClaimSort', '.lsd-claim-dashboard-sort', sortActiveClaims);

            $modal.on('change.lsdClaimListing', '.lsd-claim-popup-listing-checkbox', function ()
            {
                selectListing($(this));
            })
            .on('click.lsdClaimListingRow', '.lsd-dashboard-listing-item', function (event)
            {
                const $target = $(event.target);
                if ($target.closest('input, .lsd-dashboard-listing-actions').length) return;

                const $checkbox = $(this).find('.lsd-claim-popup-listing-checkbox').first();
                if (!$checkbox.length || $checkbox.is(':disabled')) return;

                event.preventDefault();
                $checkbox.prop('checked', !$checkbox.is(':checked')).trigger('change');
            })
            .on('click.lsdClaimSelectedPill', '.lsd-dashboard-promotions-selected-pill-remove', function (event)
            {
                event.preventDefault();
                delete selectedListings[($(this).data('listingId') || '').toString()];
                updateSelectedListings();
            });

            $modal.find('.lsd-claim-modal-results')
            .off('scroll.lsdClaimInfinite')
            .on('scroll.lsdClaimInfinite', function ()
            {
                if (loading || !hasMore) return;
                if ((this.scrollTop + this.clientHeight) >= (this.scrollHeight - 80)) fetchListings(false);
            });

            $modal
            .on('input.lsdClaimPopupSearch', '.lsd-claim-popup-search', function ()
            {
                window.clearTimeout(popupSearchTimer);
                popupSearchTimer = window.setTimeout(function ()
                {
                    fetchListings(true);
                }, 300);
            })
            .on('change.lsdClaimPopupCategory', '.lsd-claim-popup-category', function ()
            {
                fetchListings(true);
            })
            .on('click.lsdClaimSubmitSelection', '.lsd-claim-submit-selection', function (event)
            {
                event.preventDefault();

                const listingId = selectedIds()[0];
                const listing = listingId ? selectedListings[listingId] : null;
                if (!listing || !listing.url)
                {
                    showMessage(messageSelectListing, 'lsd-error');
                    return;
                }

                window.location.href = listing.url;
            });

            sortActiveClaims();
            $root.data('lsdClaimsReady', true);
        });
    });
})(jQuery);
function listdom_stats_map_event(action, listing) {
    document.dispatchEvent(new CustomEvent("lsd_stats_action", {
        detail: { action: action, listing: listing },
    }));
}

document.addEventListener("DOMContentLoaded", function () {
    // The server has already counted this native GET submission. Refreshes must not count it again.
    const currentUrl = new URL(window.location.href);
    if (currentUrl.searchParams.get("lsd_search_submit") === "1") {
        currentUrl.searchParams.delete("lsd_search_submit");
        window.history.replaceState(window.history.state, "", currentUrl.toString());
    }

    // Stats telemetry is available only when the active add-on supplies a consented nonce.
    if (typeof lsd === "undefined" || !lsd.stats || !lsd.stats.nonce) return;

    // Share one uncached nonce request only when the page has trackable activity.
    let statsNonce;
    function currentStatsNonce() {
        if (!statsNonce) statsNonce = fetch(lsd.ajaxurl, {
            method: "POST",
            body: new URLSearchParams({ action: "lsd_stats_event_nonce" }),
            // The beacon also sends cookies to the admin origin.
            credentials: "include",
            cache: "no-store",
            keepalive: true,
        }).then(function (response) {
            return response.ok ? response.json() : null;
        }).then(function (response) {
            return response && response.success && response.data && response.data.nonce ? response.data.nonce : lsd.stats.nonce;
        }).catch(function () {
            return lsd.stats.nonce;
        });

        return statsNonce;
    }

    function submitStats(data) {
        currentStatsNonce().then(function (nonce) {
            data.append("nonce", nonce);
            if (!navigator.sendBeacon || !navigator.sendBeacon(lsd.ajaxurl, data))
                fetch(lsd.ajaxurl, { method: "POST", body: data, credentials: "include", keepalive: true });
        });
    }

    function actionEnabled(action, listing) {
        return lsd.stats.actions && lsd.stats.actions[action] === 1 && !!listing;
    }

    function sendAction(action, listing, network, source) {
        if (!actionEnabled(action, listing)) return;

        const data = new FormData();
        data.append("action", "lsd_stats_action_event");
        data.append("event", action);
        data.append("listing_id", listing);
        if (action === "social_click") data.append("network", network || "");
        if (source === "author" && lsd.stats.author_source === 1) data.append("source", source);

        submitStats(data);
    }

    // Capture action links and map events without delaying navigation.
    document.addEventListener("click", function (event) {
        const link = event.target.closest ? event.target.closest("a[href]") : null;
        const marker = link && link.closest("[data-lsd-stats-action][data-lsd-stats-listing]");
        if (marker) sendAction(marker.dataset.lsdStatsAction, marker.dataset.lsdStatsListing, marker.dataset.lsdStatsNetwork, marker.dataset.lsdStatsSource);
    });
    document.addEventListener("lsd_stats_action", function (event) {
        const data = event.detail || {};
        sendAction(data.action, data.listing);
    });

    const cardTracking = lsd.stats.impressions === 1 || lsd.stats.clicks === 1;
    const selector = ".lsd-skin-wrapper [data-lsd-stats-listing][data-lsd-stats-url]";
    const actionSelector = "[data-lsd-stats-action][data-lsd-stats-listing]";
    const actionsEnabled = lsd.stats.actions && Object.values(lsd.stats.actions).some(function (enabled) {
        return enabled === 1;
    });

    function prewarmTargets(root) {
        if (statsNonce) return;

        if (actionsEnabled) {
            if (root.matches && root.matches(actionSelector) && actionEnabled(root.dataset.lsdStatsAction, root.dataset.lsdStatsListing)) {
                currentStatsNonce();
                return;
            }
            if (root.querySelectorAll && Array.from(root.querySelectorAll(actionSelector)).some(function (marker) {
                return actionEnabled(marker.dataset.lsdStatsAction, marker.dataset.lsdStatsListing);
            })) {
                currentStatsNonce();
                return;
            }
        }

        if (cardTracking && ((root.matches && root.matches(selector)) || (root.querySelector && root.querySelector(selector)))) currentStatsNonce();
    }

    prewarmTargets(document);

    let watchCards = null;
    if (cardTracking || (actionsEnabled && !statsNonce)) {
        // AJAX can add action links even when both card collectors are disabled.
        const mutationObserver = new MutationObserver(function (mutations) {
            mutations.forEach(function (mutation) {
                mutation.addedNodes.forEach(function (root) {
                    prewarmTargets(root);
                    if (watchCards) watchCards(root);
                });
            });
            if (!cardTracking && statsNonce) mutationObserver.disconnect();
        });
        mutationObserver.observe(document.body || document.documentElement, { childList: true, subtree: true });
    }
    if (!cardTracking) return;

    // Card Impressions
    const observed = new WeakSet();
    const impressed = new WeakSet();
    const carouselImpressions = new WeakMap();
    const clicked = new WeakSet();
    const impressionQueue = [];
    let impressionTimer = null;

    function send(event, ids) {
        if (event === "listing_card_impression" && lsd.stats.impressions === 0) return;
        if (event === "listing_card_click" && lsd.stats.clicks === 0) return;

        const data = new FormData();
        data.append("action", "lsd_stats_card_event");
        data.append("event", event);
        if (event === "listing_card_impression") ids.forEach(function (id) {
            data.append("listing_ids[]", id);
        });
        else data.append("listing_id", ids[0]);

        submitStats(data);
    }

    function flushImpressions() {
        if (impressionTimer !== null) clearTimeout(impressionTimer);
        impressionTimer = null;

        while (impressionQueue.length) send("listing_card_impression", impressionQueue.splice(0, 50));
    }

    function queueImpression(card) {
        if (impressed.has(card)) return;

        // Owl duplicates cards for looping; count each listing once in its carousel.
        const stage = card.closest(".owl-stage");
        if (stage) {
            let ids = carouselImpressions.get(stage);
            if (!ids) {
                ids = new Set();
                carouselImpressions.set(stage, ids);
            }
            if (ids.has(card.dataset.lsdStatsListing)) return;
            ids.add(card.dataset.lsdStatsListing);
        }

        impressed.add(card);
        impressionQueue.push(card.dataset.lsdStatsListing);
        if (impressionTimer === null) impressionTimer = setTimeout(flushImpressions, 100);
    }

    const observer = window.IntersectionObserver ? new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (!entry.isIntersecting || entry.intersectionRatio < 0.5) return;

            observer.unobserve(entry.target);
            queueImpression(entry.target);
        });
    }, { threshold: 0.5 }) : null;

    function watch(root) {
        if (root.matches && root.matches(selector) && !observed.has(root)) {
            observed.add(root);
            observer.observe(root);
        }

        if (!root.querySelectorAll) return;
        const cards = root.querySelectorAll(selector);
        cards.forEach(function (card) {
            if (observed.has(card)) return;
            observed.add(card);
            observer.observe(card);
        });
    }

    if (observer) {
        watchCards = watch;
        watch(document);
    }
    window.addEventListener("pagehide", flushImpressions);

    // Listing Card Clicks
    document.addEventListener("click", function (event) {
        const link = event.target.closest ? event.target.closest("a[href]") : null;
        // Side cards open their detail panel from the container, including non-link content.
        if (!link && (!event.isTrusted || event.target.closest("a, button, input, select, textarea, [role='button']"))) return;
        const card = link ? link.closest(selector) : event.target.closest(".lsd-side-view-wrapper .lsd-listing[data-lsd-stats-listing][data-lsd-stats-url]");
        if (!card || clicked.has(card)) return;
        if (link) {
            if (link.hasAttribute("data-listdom-lightbox") || link.hasAttribute("data-listdom-panel") || link.hasAttribute("data-listdom-map")) return;

            const target = new URL(link.href, window.location.href);
            const listing = new URL(card.dataset.lsdStatsUrl, window.location.href);
            if (target.origin !== listing.origin || target.pathname !== listing.pathname || target.search !== listing.search) return;
        }

        clicked.add(card);
        if (observer) observer.unobserve(card);
        queueImpression(card);
        flushImpressions();
        send("listing_card_click", [card.dataset.lsdStatsListing]);
    });
});

// Shared account-security forms also work in dynamically loaded dashboard content.
jQuery(document).on('submit', '.lsd-security-form', function (event) {
    event.preventDefault();
    const $form = jQuery(this);
    const $message = $form.find('.lsd-security-message');
    const $button = $form.find('button[type="submit"]');
    if ($button.prop('disabled')) return;
    $button.prop('disabled', true);
    $form.addClass('lsd-loading');
    $message.empty();
    jQuery.ajax({
        url: $form.attr('action'),
        type: 'POST',
        data: $form.serialize(),
        dataType: 'json',
    }).done(function (response) {
        const $alert = jQuery('<div>').addClass('lsd-alert ' + (response.success ? 'lsd-success' : 'lsd-error')).text(response.message);
        $message.append($alert);
        ListdomCountdown.mount($alert[0], response.countdown);
        if (!response.success) return;
        $form.find('input[type="password"], input[name="code"], input[name="enrollment_code"]').val('');
        if (response.setup) {
            const $setup = $form.closest('.lsd-account-security').find('.lsd-security-setup');
            $setup.removeClass('lsd-util-hide');
            const qrCode = response.setup.qr_code || '';
            const $qrImage = $setup.find('.lsd-security-qr-image');
            if (qrCode) $qrImage.attr('src', qrCode);
            else $qrImage.removeAttr('src');
            $qrImage.toggleClass('lsd-util-hide', !qrCode);
            $setup.find('.lsd-security-qr-instructions').toggleClass('lsd-util-hide', !qrCode);
            $setup.find('.lsd-security-setup-key').text(response.setup.secret);
            $setup.find('.lsd-security-setup-link').attr('href', response.setup.uri);
        }
        if (response.codes) $message.append(jQuery('<pre>').text(response.codes.join('\n')));
        if (response.refresh) $message.append(jQuery('<button type="button" class="lsd-text-button">').text($form.closest('.lsd-account-security').data('refresh-label')).on('click', function () { window.location.reload(); }));
        if (response.redirect) window.location.href = response.redirect;
    }).fail(function () {
        $message.append(jQuery('<div class="lsd-alert lsd-error">').text($form.closest('.lsd-account-security').data('error-label')));
    }).always(function () {
        $button.prop('disabled', false);
        $form.removeClass('lsd-loading');
    });
});

// Keep security navigation alongside the existing links in this auth instance.
function listdom_auth_security_links($panel) {
    const $content = $panel.closest('.lsd-auth-form-content');
    const $links = $content.children('.lsd-auth-switcher-links').first();
    if (!$links.length) return;
    $links.children('.lsd-auth-security-link').remove();
    const $navigation = $panel.children('.lsd-auth-switcher-links');
    $links.prepend($navigation.children());
    $navigation.remove();
}
jQuery(function () {
    jQuery('.lsd-auth-challenge, .lsd-auth-recovery').each(function () {
        listdom_auth_security_links(jQuery(this));
    });
});

// Restore the initialized form for this instance without retaining a submitted password.
jQuery(document).on('click.lsdAuthBack', '.lsd-auth-back-to-login', function (event) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const $link = jQuery(this);
    let $panel = $link.closest('.lsd-auth-challenge, .lsd-auth-recovery');
    if (!$panel.length) $panel = $link.closest('.lsd-auth-form-content').find('.lsd-auth-challenge, .lsd-auth-recovery').first();
    const $login = $panel.closest('.lsd-login-wrapper');
    const $interface = $panel.closest('.lsd-auth-security-interface');
    const $backup = $interface.children('.lsd-auth-login-backup');
    const $saved = $login.data('auth-login-content');
    if (!$saved && !$backup.length) return;
    event.preventDefault();
    const $form = $panel.find('form');
    if ($panel.data('recovery-busy') || $form.data('challenge-busy') || $form.data('recovery-busy')) return;
    $link.closest('.lsd-auth-switcher-links').children('.lsd-auth-security-link').remove();
    let $restored = $login;
    if ($saved) {
        $login.empty().append($saved).removeData('auth-login-content');
    } else {
        // The clicked link is removed; do not let the outside-click handler close the restored dropdown.
        event.stopPropagation();
        $restored = $backup.children().detach();
        $interface.replaceWith($restored);
        const $dropdown = $restored.filter('.lsd-auth-dropdown');
        $dropdown.addClass('lsd-open');
        $dropdown.children('.lsd-auth-dropdown-toggle').attr('aria-expanded', 'true');
        $dropdown.children('.lsd-auth-dropdown-panel').attr('aria-hidden', 'false');
        $dropdown.trigger('lsd:auth-dropdown-open');
    }
    $restored.find('input[type="password"]').val('');
    $restored.find('input[autocomplete="username"], input[name="log"]').first().trigger('focus');
    const page = new URL(window.location.href);
    ['lsd_challenge', 'lsd_totp_recovery', 'lsd_recovery_key', 'lsd_recovery_dropdown'].forEach(function (key) {
        page.searchParams.delete(key);
    });
    window.history.replaceState(window.history.state, '', page.href);
});

// Shared browser second-factor forms also work inside dynamically rendered login panels.
jQuery(document).on('click.lsdAuthChallenge', '.lsd-auth-challenge-form button[type="submit"], .lsd-auth-challenge-form input[type="submit"]', function () {
    jQuery(this).closest('form').data('challenge-operation', jQuery(this).data('operation') || '');
});
jQuery(document).on('submit.lsdAuthChallenge', '.lsd-auth-challenge-form', function (event) {
    event.preventDefault();
    const $form = jQuery(this);
    if ($form.data('challenge-busy')) return;
    const $panel = $form.closest('.lsd-auth-challenge');
    const $message = $panel.find('.lsd-auth-challenge-message');
    const submitter = event.originalEvent && event.originalEvent.submitter;
    const operation = (submitter && jQuery(submitter).data('operation')) || $form.data('challenge-operation') || $form.find('[name="operation"]').val();
    const fields = $form.serializeArray().filter(function (field) { return field.name !== 'operation'; });
    fields.push({name: 'operation', value: operation}, {name: 'action', value: 'lsd_auth_challenge'});
    $form.data('challenge-busy', true).addClass('lsd-loading').attr('aria-busy', 'true');
    $message.empty().addClass('lsd-util-hide');
    jQuery.ajax({
        url: $panel.data('ajax-url'),
        type: 'POST',
        dataType: 'json',
        data: fields,
    }).done(function (response) {
        if (response.challenge_html) {
            const $next = jQuery(response.challenge_html);
            $panel.replaceWith($next);
            listdom_auth_security_links($next);
            $next.find('input[name="code"], pre, button[type="submit"]').first().trigger('focus');
        } else if (response.success === 1 && response.redirect) {
            $message.removeClass('lsd-util-hide').html(listdom_alertify(ListdomCountdown.message(response), 'lsd-success'));
            setTimeout(function () {
                window.location.href = response.redirect;
            }, 1000);
        } else {
            const $alert = jQuery('<div class="lsd-alert lsd-error">').text(response.message || $panel.data('error-label'));
            $message.removeClass('lsd-util-hide').append($alert);
            ListdomCountdown.mount($alert[0], response.countdown);
            $form.find('input[name="code"]').val('').trigger('focus');
        }
    }).fail(function () {
        $message.removeClass('lsd-util-hide').append(jQuery('<div class="lsd-alert lsd-error">').text($panel.data('error-label')));
    }).always(function () {
        $form.data('challenge-busy', false).removeData('challenge-operation').removeClass('lsd-loading').removeAttr('aria-busy');
    });
});

// Email recovery uses the same Listdom login panel, including dropdown instances.
jQuery(document).on('click.lsdAuthRecovery', '.lsd-totp-recovery-link', function (event) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const $link = jQuery(this);
    let $panel = $link.closest('.lsd-auth-challenge');
    if (!$panel.length) $panel = $link.closest('.lsd-auth-form-content').find('.lsd-auth-challenge').first();
    if (!$panel.length) return;
    event.preventDefault();
    if ($panel.data('recovery-busy') || $panel.find('form').data('challenge-busy')) return;
    const page = new URL(window.location.href);
    page.searchParams.delete('lsd_challenge');
    page.searchParams.delete('lsd_recovery_key');
    if ($panel.closest('.lsd-auth-dropdown').length) page.searchParams.set('lsd_recovery_dropdown', '1');
    else page.searchParams.delete('lsd_recovery_dropdown');
    $panel.data('recovery-busy', true).addClass('lsd-loading').attr('aria-busy', 'true');
    const $message = $panel.find('.lsd-auth-challenge-message');
    jQuery.ajax({
        url: $link.data('ajax-url'),
        type: 'POST',
        dataType: 'json',
        data: {action: 'lsd_auth_recovery', operation: 'view', _wpnonce: $link.data('nonce'), return_url: page.href},
    }).done(function (response) {
        if (response.recovery_html) {
            const $next = jQuery(response.recovery_html);
            $panel.replaceWith($next);
            listdom_auth_security_links($next);
            $next.find('input[name="user_login"], button[type="submit"]').first().trigger('focus');
        } else {
            const $alert = jQuery('<div class="lsd-alert lsd-error">').text(response.message || $panel.data('error-label'));
            $message.empty().removeClass('lsd-util-hide').append($alert);
            ListdomCountdown.mount($alert[0], response.countdown);
        }
    }).fail(function () {
        $message.empty().removeClass('lsd-util-hide').append(jQuery('<div class="lsd-alert lsd-error">').text($panel.data('error-label')));
    }).always(function () {
        $panel.removeData('recovery-busy').removeClass('lsd-loading').removeAttr('aria-busy');
    });
});
jQuery(document).on('submit.lsdAuthRecovery', '.lsd-auth-recovery-form', function (event) {
    event.preventDefault();
    const $form = jQuery(this);
    if ($form.data('recovery-busy')) return;
    const $panel = $form.closest('.lsd-auth-recovery');
    const $message = $panel.find('.lsd-auth-recovery-message');
    $form.data('recovery-busy', true).addClass('lsd-loading').attr('aria-busy', 'true');
    $message.empty().addClass('lsd-util-hide');
    jQuery.ajax({
        url: $panel.data('ajax-url'),
        type: 'POST',
        dataType: 'json',
        data: $form.serialize() + '&action=lsd_auth_recovery&operation=submit',
    }).done(function (response) {
        if (response.recovery_html) {
            const $next = jQuery(response.recovery_html);
            $panel.replaceWith($next);
            listdom_auth_security_links($next);
            $next.find('[role="status"]').attr('tabindex', '-1').trigger('focus');
        } else {
            const $alert = jQuery('<div class="lsd-alert lsd-error">').text(response.message || $panel.data('error-label'));
            $message.removeClass('lsd-util-hide').append($alert);
            ListdomCountdown.mount($alert[0], response.countdown);
        }
    }).fail(function () {
        $message.removeClass('lsd-util-hide').append(jQuery('<div class="lsd-alert lsd-error">').text($panel.data('error-label')));
    }).always(function () {
        $form.removeData('recovery-busy').removeClass('lsd-loading').removeAttr('aria-busy');
    });
});
