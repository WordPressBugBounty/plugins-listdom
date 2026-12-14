/**
 * Listdom Flatpickr
 */
(function ($, window)
{
    'use strict';

    if (typeof window.lsdInitFlatpickr === 'function') return;

    const dateFormats = {
        'yyyy-mm-dd': 'Y-m-d',
        'dd-mm-yyyy': 'd-m-Y',
        'yyyy/mm/dd': 'Y/m/d',
        'dd/mm/yyyy': 'd/m/Y',
        'yyyy.mm.dd': 'Y.m.d',
        'dd.mm.yyyy': 'd.m.Y'
    };

    const getSettings = function ()
    {
        return typeof window.lsd === 'object' && window.lsd ? window.lsd : {};
    };

    const isEnabled = function ()
    {
        const settings = getSettings();

        return parseInt(settings.advanced_datetimepicker || 0, 10) === 1 && typeof window.flatpickr === 'function';
    };

    const getDateAltFormat = function ()
    {
        const settings = getSettings();

        return dateFormats[settings.datepicker_format] || dateFormats['yyyy-mm-dd'];
    };

    const is24Hour = function ()
    {
        return parseInt(getSettings().timepicker_format || 24, 10) !== 12;
    };

    const getTimeAltFormat = function ()
    {
        return is24Hour() ? 'H:i' : 'h:i K';
    };

    const applyPlaceholder = function (instance, placeholder)
    {
        if (!instance || !instance.altInput || !placeholder) return;
        instance.altInput.setAttribute('placeholder', placeholder);
    };

    const syncRequiredState = function (instance)
    {
        if (!instance || !instance.input || !instance.altInput) return;

        const isRequired = instance.input.required;

        instance.altInput.required = isRequired;

        if (isRequired)
        {
            instance.altInput.setAttribute('aria-required', 'true');
        }
        else
        {
            instance.altInput.removeAttribute('aria-required');
        }
    };

    const cleanupFlatpickrMonthSelect = function (instance)
    {
        if (!instance || !instance.calendarContainer) return;

        const $currentMonth = $(instance.calendarContainer).find('.flatpickr-current-month');
        if (!$currentMonth.length) return;

        $currentMonth.find('select').each(function ()
        {
            const $select = $(this);

            if ($select.data('select2')) $select.select2('destroy');
            $select.removeClass('select2-hidden-accessible');
            $select.removeAttr('data-select2-id');
            $select.next('.select2-container').remove();
        });
    };

    const getAltInputClass = function ($input)
    {
        const classes = ['lsd-advanced-picker-alt'];

        if ($input.hasClass('lsd-admin-input')) classes.push('lsd-admin-input');

        return classes.join(' ');
    };

    const syncClearButton = function (input)
    {
        const inputId = input && input.id ? input.id : '';
        if (!inputId) return;

        const $button = $(input).closest('.lsd-range-picker-input-clear-wrap').find('.lsd-range-picker-input-clear[data-for="' + inputId + '"]');
        if (!$button.length) return;

        const hasValue = ((input.value || '').toString().trim() !== '');
        $button.toggleClass('lsd-util-hide', !hasValue);
    };

    const syncInputState = function (instance)
    {
        if (!instance || !instance.input) return;

        const input = instance.input;
        syncClearButton(input);

        $(input).trigger('input').trigger('change');
    };

    const createConfig = function (type, placeholder)
    {
        const config = {
            altInput: true,
            allowInput: false,
            disableMobile: true,
            minuteIncrement: 1,
            onReady: function (_, __, instance)
            {
                applyPlaceholder(instance, placeholder);
                syncRequiredState(instance);
                cleanupFlatpickrMonthSelect(instance);
                instance.config.positionElement = instance.altInput || instance.input;
                syncClearButton(instance.input);
            },
            onOpen: function (_, __, instance)
            {
                syncRequiredState(instance);
                cleanupFlatpickrMonthSelect(instance);
                instance.config.positionElement = instance.altInput || instance.input;
            },
            onChange: function (_, __, instance)
            {
                syncInputState(instance);
            },
            onValueUpdate: function (_, __, instance)
            {
                syncInputState(instance);
            }
        };

        if (type === 'date')
        {
            config.dateFormat = 'Y-m-d';
            config.altFormat = getDateAltFormat();
        }
        else if (type === 'time')
        {
            config.enableTime = true;
            config.noCalendar = true;
            config.dateFormat = 'H:i';
            config.altFormat = getTimeAltFormat();
            config.time_24hr = is24Hour();
        }
        else if (type === 'datetime-local')
        {
            config.enableTime = true;
            config.dateFormat = 'Y-m-d\\TH:i';
            config.altFormat = getDateAltFormat() + ' ' + getTimeAltFormat();
            config.time_24hr = is24Hour();
        }
        else
        {
            return null;
        }

        return config;
    };

    const isInsideModal = function ($input)
    {
        return $input.closest('.lsd-modal-content, .lsd-modal').length > 0;
    };

    const getAppendTarget = function ($input)
    {
        if (isInsideModal($input))
        {
            const $modal = $input.closest('.lsd-modal');
            if ($modal.length) return $modal.get(0);
        }

        const $target = $input.closest('.lsd-modal-content, .lsd-modal');
        return $target.length ? $target.get(0) : null;
    };

    const isDeferredSearchPopupInput = function ($input)
    {
        return $input.closest('.lsd-search-included-in-more').length > 0 && !isInsideModal($input);
    };

    const isTemplateInput = function ($input)
    {
        return $input.closest('[id$="_template"], template').length > 0;
    };

    const initInput = function (input)
    {
        const $input = $(input);
        const originalType = ($input.attr('data-lsd-flatpickr-type') || $input.attr('type') || '').toLowerCase();

        if (!['date', 'time', 'datetime-local'].includes(originalType)) return;
        if (!$input.hasClass('lsd-advanced-picker') || input._flatpickr) return;
        if (isDeferredSearchPopupInput($input)) return;
        if (isTemplateInput($input)) return;

        $input.attr('data-lsd-flatpickr-type', originalType);
        $input.attr('type', 'text');

        const config = createConfig(originalType, $input.attr('placeholder') || '');
        if (!config) return;

        const wpStartOfWeek = window.lsd?.startOfWeek ?? 0;

        config.locale = config.locale || {};
        config.locale.firstDayOfWeek = wpStartOfWeek;

        const appendTarget = getAppendTarget($input);
        if (appendTarget) config.appendTo = appendTarget;

        config.altInputClass = getAltInputClass($input);
        config.prevArrow = '<span class="lsd-flatpickr-nav" aria-hidden="true">&#8249;</span>';
        config.nextArrow = '<span class="lsd-flatpickr-nav" aria-hidden="true">&#8250;</span>';

        const instance = window.flatpickr(input, config);
        if (instance) instance.config.positionElement = instance.altInput || input;
    };

    window.lsdInitFlatpickr = function (context)
    {
        if (!isEnabled()) return;

        const root = context && context.jquery ? context[0] : (context || document);
        if (!root || typeof root.querySelectorAll !== 'function') return;

        const inputs = root.querySelectorAll('input.lsd-advanced-picker, input.lsd-advanced-picker[data-lsd-flatpickr-type]');
        Array.prototype.forEach.call(inputs, initInput);
    };
})(jQuery, window);

/**
 * Address Autocomplete Dropdown
 */
(function($)
{
    'use strict';

    if (typeof window.lsdCreateAddressDropdown === 'function') return;

    const createStub = function($element)
    {
        const noop = function() {};

        return {
            $element: $element || $(),
            reset: noop,
            populate: noop,
            markSelected: noop,
            selectItem: noop,
            hide: noop,
            showLoading: noop,
            show: noop,
            isUpdating: function()
            {
                return false;
            }
        };
    };

    const uniqueNamespace = function()
    {
        return '.lsdDropdown-' + Math.random().toString(36).slice(2);
    };

    window.lsdCreateAddressDropdown = function(element, options)
    {
        const $dropdown = element instanceof $ ? element : $(element);
        if (!$dropdown || !$dropdown.length) return createStub($dropdown);

        const existing = $dropdown.data('lsdDropdownInstance');
        if (existing) return existing;

        const settings = $.extend({
            itemIconClass: 'fa-solid fa-location-dot',
            loadingIconClass: 'fa-solid fa-spinner fa-spin',
            loadingText: null
        }, options || {});

        let updating = false;
        let $list = null;
        const namespace = uniqueNamespace();

        const $originParent = $dropdown.parent();

        const getLoadingText = function()
        {
            return settings.loadingText || $dropdown.data('loading-text') || 'Loading...';
        };

        const setUpdating = function(state)
        {
            updating = !!state;
            $dropdown.data('lsd-dropdown-updating', updating);
            if (!updating) $dropdown.removeClass('lsd-address-autocomplete-popup--loading');
        };

        const ensureStructure = function()
        {
            if (!$dropdown.length) return null;

            if (!$dropdown.hasClass('lsd-address-autocomplete-popup'))
            {
                $dropdown.addClass('lsd-address-autocomplete-popup');
            }

            const $parent = $dropdown.parent();
            if ($parent.length && !$dropdown.hasClass('lsd-address-autocomplete-popup--floating') && $parent.css('position') === 'static')
            {
                $parent.css('position', 'relative');
            }

            if (!$list || !$list.length)
            {
                $dropdown.empty();
                $list = $('<div class="lsd-address-autocomplete-list" role="presentation"></div>');
                $dropdown.append($list);
            }

            return $list;
        };

        const getTrigger = function()
        {
            const $trigger = $dropdown.data('lsdDropdownTrigger');
            if ($trigger && $trigger.length) return $trigger;

            const $fallback = $dropdown.closest('.lsd-radius-search-field').find('.lsd-radius-search-address').first();
            if ($fallback.length)
            {
                $dropdown.data('lsdDropdownTrigger', $fallback);
                return $fallback;
            }

            return null;
        };

        const positionDropdown = function()
        {
            const $trigger = getTrigger();
            if (!$trigger || !$trigger.length) return;

            const offset = $trigger.offset();
            if (!offset) return;

            const $modalContext = $trigger.closest('.lsd-modal');
            const $scrollContext = $trigger.closest('.lsd-search-included-in-more');
            const shouldFloat = $modalContext.length || $scrollContext.length;

            if (shouldFloat)
            {
                const $appendTarget = $modalContext.length ? $modalContext : $('body');

                if ($appendTarget.length && !$dropdown.parent().is($appendTarget))
                {
                    $dropdown.appendTo($appendTarget);
                }

                const width = $trigger.outerWidth();
                const top = offset.top + $trigger.outerHeight();

                $dropdown
                .addClass('lsd-address-autocomplete-popup--floating')
                .css({
                    left: offset.left,
                    top: top,
                    width: width,
                    right: 'auto',
                    zIndex: Math.max(parseInt($appendTarget.css('z-index'), 10) || 0, 10000)
                });
            }
            else
            {
                if ($originParent && $originParent.length && !$dropdown.parent().is($originParent))
                {
                    $originParent.append($dropdown);
                }

                $dropdown
                .removeClass('lsd-address-autocomplete-popup--floating')
                .css({ left: '', top: '', width: '', right: '', zIndex: '' });
            }
        };

        const bindRepositionEvents = function()
        {
            const $trigger = getTrigger();
            if (!$trigger || !$trigger.length) return;

            $(window)
            .off('resize' + namespace + ' scroll' + namespace, positionDropdown)
            .on('resize' + namespace + ' scroll' + namespace, positionDropdown);

            const $scrollable = $trigger.closest('.lsd-search-included-in-more');
            if ($scrollable.length)
            {
                $scrollable
                .off('scroll' + namespace, positionDropdown)
                .on('scroll' + namespace, positionDropdown);
            }
        };

        const hide = function()
        {
            if (!$dropdown.length) return;

            $dropdown.removeClass('lsd-address-autocomplete-popup--open');
            $dropdown.attr('aria-hidden', 'true');
            $dropdown.hide();
        };

        const show = function(force)
        {
            if (!$dropdown.length) return;

            const $structure = ensureStructure();
            if ($structure && ($structure.children().length || force))
            {
                positionDropdown();
                $dropdown.addClass('lsd-address-autocomplete-popup--open');
                $dropdown.attr('aria-hidden', 'false');
                $dropdown.show();
            }
        };

        const reset = function()
        {
            if (!$dropdown.length) return;

            const $structure = ensureStructure();
            if ($structure) $structure.empty();

            hide();
            setUpdating(false);
        };

        const createEntry = function(label, opts)
        {
            const options = opts || {};
            const isMessage = !!options.message;
            const role = options.role || (isMessage ? 'status' : 'option');
            const $entry = $('<div class="lsd-address-autocomplete-item"></div>');

            $entry.attr('role', role);
            if (isMessage)
            {
                $entry.addClass('lsd-address-autocomplete-item--message');
            }
            else
            {
                $entry.attr('tabindex', '0');
            }

            const iconClass = typeof options.iconClass !== 'undefined' ? options.iconClass : settings.itemIconClass;

            if (iconClass)
            {
                const $icon = $('<span class="lsd-address-autocomplete-item-icon" aria-hidden="true"></span>');
                const $iconInner = $('<i class="lsd-fe-icon"></i>');
                $iconInner.addClass(iconClass);
                $icon.append($iconInner);
                $entry.append($icon);
            }

            const $label = $('<span class="lsd-address-autocomplete-item-label"></span>');
            $label.text(label);
            $entry.append($label);

            return $entry;
        };

        const showLoading = function(text)
        {
            if (!$dropdown.length) return;

            const $structure = ensureStructure();
            if (!$structure) return;

            setUpdating(true);
            $dropdown.addClass('lsd-address-autocomplete-popup--loading');
            $structure.empty();

            const message = text || getLoadingText();
            const $entry = createEntry(message, {
                message: true,
                role: 'status',
                iconClass: settings.loadingIconClass
            });

            $structure.append($entry);
            show(true);
        };

        const populate = function(items)
        {
            if (!$dropdown.length) return;

            const $structure = ensureStructure();
            if (!$structure) return;

            $dropdown.removeClass('lsd-address-autocomplete-popup--loading');
            $structure.empty();

            if (!items || !items.length)
            {
                hide();
                setUpdating(false);
                return;
            }

            const normalized = $.map(items, function(item)
            {
                if (!item) return null;
                const label = item.label || item.value || '';
                if (!label) return null;

                const value = item.value || label;
                const data = $.extend({}, item, {label: label, value: value});
                const $entry = createEntry(label, {iconClass: item.iconClass});

                $entry.data('lsdDropdownItem', data);
                return $entry;
            });

            if (!normalized.length)
            {
                hide();
                setUpdating(false);
                return;
            }

            normalized.forEach(function($entry)
            {
                $structure.append($entry);
            });

            show();
            setUpdating(false);
        };

        const markSelected = function(label, meta)
        {
            if (!$dropdown.length) return;

            const $structure = ensureStructure();
            if (!$structure) return;

            const selection = (label || '').toString().trim();
            $structure.children('.lsd-address-autocomplete-item').each(function()
            {
                const $item = $(this);
                const data = $item.data('lsdDropdownItem') || {};
                const itemLabel = (data.label || data.value || '').toString().trim();

                if (selection && itemLabel === selection)
                {
                    $item.addClass('lsd-address-autocomplete-item--selected');
                    $item.data('lsdDropdownItem', $.extend({}, data, meta || {}));
                }
                else
                {
                    $item.removeClass('lsd-address-autocomplete-item--selected');
                }
            });
        };

        const selectItem = function(item)
        {
            if (!$dropdown.length || !item) return;

            const data = item.data('lsdDropdownItem');
            if (!data) return;

            const $trigger = $dropdown.data('lsdDropdownTrigger');
            if ($trigger && $trigger.length)
            {
                const event = $.Event('lsd-autocomplete-select');
                $dropdown.trigger(event, [data]);

                if (!event.isDefaultPrevented())
                {
                    $trigger.trigger('lsd-autocomplete-select', [data]);
                }
            }
            else
            {
                $dropdown.trigger('lsd-autocomplete-select', [data]);
            }

            hide();
        };

        const isUpdating = function()
        {
            return updating;
        };

        const handleKeyboard = function(event)
        {
            if (!$dropdown.length) return;

            const $structure = ensureStructure();
            if (!$structure || !$structure.children().length) return;

            const $items = $structure.children('.lsd-address-autocomplete-item').filter(function()
            {
                return !$(this).hasClass('lsd-address-autocomplete-item--message');
            });

            if (!$items.length) return;

            const KEY_UP = 38;
            const KEY_DOWN = 40;
            const KEY_ENTER = 13;

            const activeIndex = $items.index($items.filter('.lsd-address-autocomplete-item--active'));

            if (event.which === KEY_DOWN)
            {
                const nextIndex = activeIndex < 0 ? 0 : Math.min(activeIndex + 1, $items.length - 1);
                $items.removeClass('lsd-address-autocomplete-item--active');
                $items.eq(nextIndex).addClass('lsd-address-autocomplete-item--active').focus();
                event.preventDefault();
            }
            else if (event.which === KEY_UP)
            {
                const prevIndex = activeIndex <= 0 ? 0 : activeIndex - 1;
                $items.removeClass('lsd-address-autocomplete-item--active');
                $items.eq(prevIndex).addClass('lsd-address-autocomplete-item--active').focus();
                event.preventDefault();
            }
            else if (event.which === KEY_ENTER && activeIndex >= 0)
            {
                selectItem($items.eq(activeIndex));
                event.preventDefault();
            }
        };

        const bindEvents = function()
        {
            if (!$dropdown.length) return;

            $dropdown
                .off(namespace)
                .on('mousedown' + namespace, '.lsd-address-autocomplete-item', function(event)
                {
                    event.preventDefault();
                })
                .on('click' + namespace, '.lsd-address-autocomplete-item', function(event)
                {
                    event.preventDefault();
                    selectItem($(this));
                })
                .on('mouseenter' + namespace, '.lsd-address-autocomplete-item', function()
                {
                    $(this)
                        .addClass('lsd-address-autocomplete-item--active')
                        .siblings()
                        .removeClass('lsd-address-autocomplete-item--active');
                })
                .on('mouseleave' + namespace, '.lsd-address-autocomplete-item', function()
                {
                    $(this).removeClass('lsd-address-autocomplete-item--active');
                });

            $(document)
                .off('keydown' + namespace)
                .on('keydown' + namespace, function(event)
                {
                    const $trigger = $dropdown.data('lsdDropdownTrigger');
                    if ($trigger && $trigger.length && $(event.target).closest($trigger).length)
                    {
                        handleKeyboard(event);
                    }
                })
                .off('click' + namespace)
                .on('click' + namespace, function(event)
                {
                    const $target = $(event.target);
                    if (!$target.closest($dropdown).length)
                    {
                        hide();
                    }
                });
        };

        bindEvents();
        bindRepositionEvents();

        const api = {
            $element: $dropdown,
            reset: reset,
            populate: populate,
            markSelected: markSelected,
            selectItem: function(item)
            {
                if (!item) return;
                if (item.jquery) selectItem(item);
                else
                {
                    const $structure = ensureStructure();
                    if (!$structure) return;

                    const match = $structure
                        .children('.lsd-address-autocomplete-item')
                        .filter(function()
                        {
                            const data = $(this).data('lsdDropdownItem') || {};
                            const value = data.value || data.label || '';
                            return value === item.value || value === item.label;
                        })
                        .first();

                    if (match.length) selectItem(match);
                }
            },
            hide: hide,
            showLoading: showLoading,
            show: show,
            isUpdating: isUpdating
        };

        $dropdown.data('lsdDropdownInstance', api);
        return api;
    };

    window.lsdGetAddressDropdownController = function(target, options)
    {
        const config = options || {};
        const $target = target instanceof $ ? target : $(target);

        const $storeElement = config.storeElement
            ? (config.storeElement instanceof $ ? config.storeElement : $(config.storeElement))
            : $target;

        const storeKey = config.storeKey || 'lsdAddressDropdownController';
        const existing = $storeElement && $storeElement.length ? $storeElement.data(storeKey) : null;
        if (existing) return existing;

        let $dropdownElement = null;

        if (config.dropdown)
        {
            $dropdownElement = config.dropdown instanceof $ ? config.dropdown : $(config.dropdown);
        }

        if ((!$dropdownElement || !$dropdownElement.length) && config.dropdownSelector)
        {
            $dropdownElement = $target.find(config.dropdownSelector).first();
        }

        if (!$dropdownElement || !$dropdownElement.length)
        {
            if ($target.hasClass('lsd-address-autocomplete-popup'))
            {
                $dropdownElement = $target;
            }
            else if ($target && $target.length)
            {
                $dropdownElement = $target.find('.lsd-address-autocomplete-popup').first();
            }
        }

        if ((!$dropdownElement || !$dropdownElement.length) && config.create)
        {
            $dropdownElement = $('<div class="lsd-address-autocomplete-popup" aria-hidden="true"></div>');

            const $appendTarget = config.createAppendTo
                ? (config.createAppendTo instanceof $ ? config.createAppendTo : $(config.createAppendTo))
                : $target;

            if ($appendTarget && $appendTarget.length)
            {
                $appendTarget.append($dropdownElement);
            }
        }

        let dropdown = null;

        if ($dropdownElement && $dropdownElement.length && typeof window.lsdCreateAddressDropdown === 'function')
        {
            dropdown = window.lsdCreateAddressDropdown($dropdownElement, config.dropdownOptions || {});
        }

        if (!dropdown)
        {
            dropdown = createStub($dropdownElement || $());
        }

        const $trigger = config.trigger
            ? (config.trigger instanceof $ ? config.trigger : $(config.trigger))
            : null;

        if ($trigger && $trigger.length && dropdown.$element && dropdown.$element.length)
        {
            dropdown.$element.data('lsdDropdownTrigger', $trigger);
        }

        if ($storeElement && $storeElement.length)
        {
            $storeElement.data(storeKey, dropdown);
        }

        return dropdown;
    };
})(jQuery);

jQuery(function($)
{
    const parseBookingSelectConfig = function($select, attribute)
    {
        if (!$select.length) return {};

        try
        {
            return JSON.parse($select.attr(attribute) || '{}');
        }
        catch (e)
        {
            return {};
        }
    };

    const syncBookingSelectOptions = function($select, options, fallbackValue)
    {
        if (!$select.length || typeof options !== 'object' || !options) return;

        const currentValue = $select.val();
        const entries = Object.entries(options);

        if (!entries.length) return;

        $select.empty();

        $.each(entries, function(index, entry)
        {
            const value = entry[0];
            const label = entry[1];

            $select.append($('<option></option>').attr('value', value).text(label));
        });

        let nextValue = Object.prototype.hasOwnProperty.call(options, currentValue) ? currentValue : fallbackValue;
        if (!nextValue || !Object.prototype.hasOwnProperty.call(options, nextValue)) nextValue = entries[0][0];

        $select.val(nextValue);
    };

    const syncBookingPriceFields = function($module)
    {
        if (!$module || !$module.length) return;

        const pricingModel = $module.find('[id^="lsd_bo_pricing_model"]').first().val();
        const isFree = pricingModel === 'free';

        $module.find('.lsd-bookable-price-field')
        .toggleClass('lsd-util-hide', isFree);
    };

    const syncBookingSetupUI = function($module)
    {
        if (!$module || !$module.length) return;

        const $bookingEnabled = $module.find('[id^="lsd_bo_enabled"]').first();
        const $guestCapacity = $module.find('[id^="lsd_bo_guest_capacity_enabled"]').first();
        const bookingEnabled = $bookingEnabled.is(':checked');
        const setup = $module.find('[id^="lsd_bo_setup"]').first().val() || 'date_range';
        const legacyType = (setup === 'single_event') ? 'event' : ((setup === 'date_range' && $guestCapacity.is(':checked')) ? 'property' : 'general');

        $module.find('[id^="lsd_bo_type"]').first().val(legacyType);
        $module.find('[id^="lsd-booking-availability-section"], [id^="lsd-booking-pricing-section"], [id^="lsd-booking-advanced-section"], .lsd-listing-bookable-container').toggleClass('lsd-util-hide', !bookingEnabled);

        const $shell = $module.find('.lsd-booking-setup-shell');
        $shell.attr('data-booking-setup', setup);

        $.each(['date_range', 'single_event', 'time_slot', 'quantity', 'request'], function(index, key)
        {
            $shell.toggleClass('lsd-booking-setup-' + key, key === setup);
            $module.find('.lsd-booking-setup-panel-' + key).toggleClass('lsd-util-hide', key !== setup);
        });

        const pricingContext = (setup === 'date_range' && $guestCapacity.is(':checked')) ? 'date_range_guests' : setup;
        const $pricingModel = $module.find('[id^="lsd_bo_pricing_model"]').first();
        const pricingOptions = parseBookingSelectConfig($pricingModel, 'data-setup-options');
        const pricingDefaults = parseBookingSelectConfig($pricingModel, 'data-setup-defaults');

        syncBookingSelectOptions($pricingModel, pricingOptions[pricingContext] || {}, pricingDefaults[pricingContext] || '');
        syncBookingPriceFields($module);

        const guestEnabled = setup === 'date_range' && $guestCapacity.is(':checked');

        $module.find('.lsd-bookable-setup-date-range').toggleClass('lsd-util-hide', setup !== 'date_range');
        $module.find('.lsd-bookable-setup-guest').toggleClass('lsd-util-hide', !guestEnabled);
        $module.find('.lsd-bookable-setup-event').toggleClass('lsd-util-hide', setup !== 'single_event');
        $module.find('.lsd-bookable-setup-time-slot').toggleClass('lsd-util-hide', setup !== 'time_slot');
        $module.find('.lsd-bookable-setup-quantity').toggleClass('lsd-util-hide', setup !== 'quantity');
        $module.find('.lsd-bookable-setup-request').toggleClass('lsd-util-hide', setup !== 'request');

        $module
        .find('.lsd-listing-bookable-container')
        .removeClass('lsd-listing-bookables-general lsd-listing-bookables-property lsd-listing-bookables-event lsd-listing-bookables-setup-date_range lsd-listing-bookables-setup-single_event lsd-listing-bookables-setup-time_slot lsd-listing-bookables-setup-quantity lsd-listing-bookables-setup-request')
        .addClass('lsd-listing-bookables-' + legacyType)
        .addClass('lsd-listing-bookables-setup-' + setup);
    };

    const syncBookingPaymentUI = function($module)
    {
        if (!$module || !$module.length) return;

        const paymentModel = $module.find('[id^="lsd_bo_payment_model"]').first().val();
        $module.find('[id^="lsd_bo_listing_payable_wrapper"]').first().toggleClass('lsd-util-hide', paymentModel !== 'partial');
    };

    $(document).on('change', '[id^="lsd_bo_payment_model"]', function()
    {
        syncBookingPaymentUI($(this).closest('.lsd-listing-module-booking'));
    });

    $(document).on('change', '[id^="lsd_bo_setup"], [id^="lsd_bo_guest_capacity_enabled"], [id^="lsd_bo_enabled"], [id^="lsd_bo_pricing_model"]', function()
    {
        const $module = $(this).closest('.lsd-listing-module-booking');
        syncBookingSetupUI($module);
        syncBookingPriceFields($module);
    });

    window.lsdInitBookingModuleControls = function(root)
    {
        const $root = root && root.jquery ? root : $(root || document);
        const $modules = $root.is('.lsd-listing-module-booking')
            ? $root
            : $root.find('.lsd-listing-module-booking');

        $modules.each(function()
        {
            const $module = $(this);
            syncBookingPaymentUI($module);
            syncBookingSetupUI($module);
            syncBookingPriceFields($module);
        });
    };

    window.lsdInitBookingModuleControls($(document));
});

/**
 * Address Autocomplete Sources
 */
(function($)
{
    'use strict';

    if (typeof window.lsdAddressAutocompleteSources === 'object') return;

    const MIN_LENGTH = 3;
    const DEFAULT_LIMIT = 5;

    const ensureGoogleServices = function(options)
    {
        const config = options || {};
        const services = config.services || {};

        if (typeof google === 'undefined' || typeof google.maps === 'undefined' || typeof google.maps.places === 'undefined')
        {
            return null;
        }

        if (!services.autocomplete && typeof google.maps.places.AutocompleteService === 'function')
        {
            services.autocomplete = new google.maps.places.AutocompleteService();
        }

        if (!services.places && typeof google.maps.places.PlacesService === 'function')
        {
            const element = config.map || config.placesElement || document.createElement('div');
            services.places = new google.maps.places.PlacesService(element);
        }

        services.statusEnum = typeof google.maps.places.PlacesServiceStatus !== 'undefined'
            ? google.maps.places.PlacesServiceStatus
            : {};

        return services;
    };

    const fetchGooglePredictions = function(term, options)
    {
        const deferred = $.Deferred();
        const config = options || {};
        const minLength = typeof config.minLength === 'number' ? config.minLength : MIN_LENGTH;

        const services = ensureGoogleServices(config);
        if (!services || !services.autocomplete || !term || term.length < minLength)
        {
            deferred.resolve({items: [], services: services || null});
            return {promise: deferred.promise(), cancel: function() {}, services: services || null};
        }

        if (typeof google.maps.places.AutocompleteSessionToken === 'function' && !services.sessionToken)
        {
            services.sessionToken = new google.maps.places.AutocompleteSessionToken();
        }

        services.autocomplete.getPlacePredictions({input: term, sessionToken: services.sessionToken}, function(predictions, status)
        {
            const statusEnum = services.statusEnum || {};

            if (status !== statusEnum.OK || !predictions || !predictions.length)
            {
                deferred.resolve({items: [], services: services});
                return;
            }

            const items = $.map(predictions, function(prediction)
            {
                return {
                    label: prediction.description,
                    value: prediction.description,
                    placeId: prediction.place_id
                };
            });

            deferred.resolve({items: items, services: services});
        });

        return {
            promise: deferred.promise(),
            cancel: function() {},
            services: services
        };
    };

    const fetchOpenStreetMap = function(term, options)
    {
        const deferred = $.Deferred();
        const config = options || {};
        const minLength = typeof config.minLength === 'number' ? config.minLength : MIN_LENGTH;

        if (!term || term.length < minLength)
        {
            deferred.resolve({items: []});
            return {promise: deferred.promise(), cancel: function() {}, request: null};
        }

        const endpoint = config.endpoint || 'https://nominatim.openstreetmap.org/search';
        const params = $.extend({format: 'json', limit: config.limit || DEFAULT_LIMIT, q: term}, config.query || {});

        const request = $.getJSON(endpoint, params)
            .done(function(data)
            {
                if (!Array.isArray(data) || !data.length)
                {
                    deferred.resolve({items: []});
                    return;
                }

                const items = $.map(data, function(item)
                {
                    return {
                        label: item.display_name,
                        value: item.display_name,
                        lat: item.lat,
                        lon: item.lon
                    };
                });

                deferred.resolve({items: items});
            })
            .fail(function()
            {
                deferred.resolve({items: []});
            });

        return {
            promise: deferred.promise(),
            cancel: function()
            {
                if (request && typeof request.abort === 'function') request.abort();
            },
            request: request
        };
    };

    const fetchProviderSuggestions = function(provider, term, options)
    {
        const normalized = (provider || '').toLowerCase();
        if (normalized === 'googlemap' || normalized === 'google' || normalized === 'googlemaps')
        {
            return fetchGooglePredictions(term, options || {});
        }

        return fetchOpenStreetMap(term, options || {});
    };

    window.lsdAddressAutocompleteSources = {
        fetch: fetchProviderSuggestions,
        ensureGoogleServices: ensureGoogleServices
    };
})(jQuery);

/**
 * Listing Submission
 */
(function($)
{
    class ListdomModal
    {
        constructor(target, options = {})
        {
            this.$modal = ListdomModal.resolve(target);
            this.options = $.extend({
                appendToBody: false,
                hideClass: undefined,
            }, options);

            if (this.$modal.length)
            {
                this.$modal.data('listdomModalInstance', this);
            }
        }

        static resolve(target)
        {
            if (!target) return $();
            if (target instanceof ListdomModal) return target.$modal;
            if (target.jquery) return target;
            return $(target);
        }

        updateOptions(options = {})
        {
            if ($.isPlainObject(options) && !$.isEmptyObject(options))
            {
                this.options = $.extend({}, this.options, options);
            }

            return this;
        }

        open(options = {})
        {
            this.updateOptions(options);

            const $modal = this.$modal;
            if (!$modal.length) return $();

            const settings = this.options;

            if (settings.appendToBody && !$modal.parent().is('body'))
            {
                $modal.appendTo('body');
            }

            if (typeof settings.hideClass !== 'undefined')
            {
                $modal.data('lsdModalHideClass', settings.hideClass);
            }
            else if (typeof $modal.data('lsdModalHideClass') === 'undefined')
            {
                const attrHideClass = $modal.attr('data-lsd-modal-hide-class');
                if (typeof attrHideClass !== 'undefined') $modal.data('lsdModalHideClass', attrHideClass);
            }

            const hideClass = $modal.data('lsdModalHideClass');
            if (hideClass) $modal.removeClass(hideClass);

            // The top layer escapes ancestor stacking and clipping without moving form fields.
            const modal = $modal.get(0);
            if (typeof modal.showPopover === 'function')
            {
                modal.setAttribute('popover', 'manual');
                if (!modal.matches(':popover-open')) modal.showPopover();
            }

            // Select2 dropdowns must render inside the dialog's layer rather than on body.
            $modal.find('select').each(function ()
            {
                const $select = $(this);
                const select2 = $select.data('select2');
                if (!select2 || $(select2.options.get('dropdownParent')).is($modal)) return;

                const options = $.extend({}, select2.options.options, {dropdownParent: $modal});
                $select.select2('destroy').select2(options);
            });

            if (!$modal.data('lsdModalActive'))
            {
                $modal.data('lsdModalActive', true);
                ListdomModal.activeCount = (ListdomModal.activeCount || 0) + 1;

                if (typeof ListdomPageScroll !== 'undefined' && ListdomModal.activeCount === 1)
                {
                    ListdomPageScroll.stop();
                }
            }

            $modal.css('display', 'flex').hide().fadeIn(100, function ()
            {
                $(this).trigger('listdom:modal:opened');
            });

            return $modal;
        }

        close(options = {})
        {
            this.updateOptions(options);

            const $modal = this.$modal;
            if (!$modal.length) return $();

            let hideClass = this.options.hideClass;
            if (typeof hideClass !== 'undefined')
            {
                $modal.data('lsdModalHideClass', hideClass);
            }
            else
            {
                hideClass = $modal.data('lsdModalHideClass');
            }

            $modal.fadeOut(100, function ()
            {
                const $element = $(this);
                const modal = this;

                if (typeof modal.hidePopover === 'function' && modal.matches(':popover-open'))
                {
                    modal.hidePopover();
                }

                if ($element.data('lsdModalActive'))
                {
                    $element.removeData('lsdModalActive');

                    if (ListdomModal.activeCount > 0) ListdomModal.activeCount--;

                    if (typeof ListdomPageScroll !== 'undefined' && ListdomModal.activeCount === 0)
                    {
                        ListdomPageScroll.start();
                    }
                }

                if (hideClass) $element.addClass(hideClass);
                $element.trigger('listdom:modal:closed');
            });

            return $modal;
        }

        static get(target, options = {})
        {
            if (target instanceof ListdomModal)
            {
                return target.updateOptions(options);
            }

            const $modal = ListdomModal.resolve(target);
            if (!$modal.length)
            {
                return new ListdomModal(target, options);
            }

            let instance = $modal.data('listdomModalInstance');

            if (!(instance instanceof ListdomModal))
            {
                instance = new ListdomModal($modal, options);
            }
            else
            {
                instance.updateOptions(options);
            }

            return instance;
        }

        static open(target, options = {})
        {
            return ListdomModal.get(target, options).open();
        }

        static close(target, options = {})
        {
            return ListdomModal.get(target, options).close(options);
        }
    }

    window.ListdomModal = ListdomModal;
    ListdomModal.activeCount = 0;

    $(document)
    .off('click.listdomModalClose', '.lsd-modal-close')
    .on('click.listdomModalClose', '.lsd-modal-close', function (e)
    {
        e.preventDefault();
        ListdomModal.close($(this).closest('.lsd-modal'));
    });

    $(document)
    .off('click.listdomModalOverlay', '.lsd-modal')
    .on('click.listdomModalOverlay', '.lsd-modal', function (e)
    {
        if ($(e.target).closest('.lsd-modal-content').length) return;

        const $modal = $(this);
        const overlayPreference = $modal.data('lsdModalOverlayClose');
        if (overlayPreference === false || overlayPreference === 'false') return;

        ListdomModal.close($modal);
    });

    // Document is Ready!
    $(document).ready(function()
    {
        function listdomSwitchForm(buttonsSelector, fadeDuration)
        {
            // Delegate so it works for multiple instances (dropdown tabs, etc.)
            jQuery(document).on('click', buttonsSelector, function (e)
            {
                e.preventDefault();

                var $btn = jQuery(this);

                // Limit switching to the current auth wrapper instance
                var $wrapper = $btn.closest('.lsd-auth-wrapper');
                if (!$wrapper.length) return;

                var targetSelector = $btn.data('target'); // e.g. "#lsd-login-form"
                if (!targetSelector) return;

                // Find target ONLY inside this wrapper (important when IDs are duplicated)
                var $target = $wrapper.find(targetSelector).first();
                if (!$target.length) return;

                var $forms = $wrapper.find('.lsd-auth-form-content');
                var $visible = $forms.filter(':visible');

                // Switch active class only inside this wrapper (buttons + links)
                $wrapper.find('.lsd-auth-switch-button').removeClass('active');
                $btn.addClass('active');

                // If you want "all buttons/links pointing to same target" to be active:
                $wrapper.find('.lsd-auth-switch-button').filter(function () {
                    return jQuery(this).data('target') === targetSelector;
                }).addClass('active');

                // Show/hide with fade
                if (fadeDuration && fadeDuration > 0)
                {
                    if ($visible.length)
                    {
                        $visible.stop(true, true).fadeOut(fadeDuration, function () {
                            $target.stop(true, true).fadeIn(fadeDuration);
                        });
                    }
                    else
                    {
                        $target.stop(true, true).fadeIn(fadeDuration);
                    }
                }
                else
                {
                    $forms.hide();
                    $target.show();
                }
            });

            // Optional: initialize each wrapper (show first form, set first button active)
            jQuery('.lsd-auth-wrapper').each(function () {
                var $w = jQuery(this);
                var $firstForm = $w.find('.lsd-auth-form-content').first();
                var $firstBtn  = $w.find('.lsd-auth-switch-button').first();

                if ($firstForm.length) $firstForm.show();
                if ($firstBtn.length)
                {
                    $w.find('.lsd-auth-switch-button').removeClass('active');
                    $firstBtn.addClass('active');
                }
            });
        }

        function lsdUpdateGalleryPlaceholder(context)
        {
            let $containers;

            if (typeof context !== 'undefined' && context !== null)
            {
                $containers = $(context);

                if ($containers.is('.lsd-listing-gallery-container'))
                {
                    // Already the container
                }
                else
                {
                    $containers = $containers.closest('.lsd-listing-gallery-container');
                }
            }
            else
            {
                $containers = $('.lsd-listing-gallery-container');
            }

            if (!$containers.length) return;

            $containers.each(function()
            {
                const $container = $(this);
                const $list = $container.find('.lsd-listing-gallery');
                const $placeholder = $container.find('.lsd-gallery-placeholder');
                const $removeButton = $container.find('.lsd-remove-gallery-button');
                const $addMoreButton = $container.find('.lsd-gallery-add-more-button');

                if (!$list.length || !$placeholder.length) return;

                const hasItems = $list.find('li').length > 0;

                if (hasItems)
                {
                    $list.removeClass('lsd-util-hide');
                    $placeholder.addClass('lsd-util-hide');
                    $removeButton.removeClass('lsd-util-hide');
                    $addMoreButton.removeClass('lsd-util-hide');
                }
                else
                {
                    $list.addClass('lsd-util-hide');
                    $placeholder.removeClass('lsd-util-hide');
                    $removeButton.addClass('lsd-util-hide');
                    $addMoreButton.addClass('lsd-util-hide');
                }
            });
        }

        window.lsdUpdateGalleryPlaceholder = lsdUpdateGalleryPlaceholder;

        listdomSwitchForm('.lsd-auth-switch-button', 200);
        lsdUpdateGalleryPlaceholder();

        // Check for the 'tab' query parameter
        const urlParams = new URLSearchParams(window.location.search);
        const tab = urlParams.get('tab');
        const action = urlParams.get('action');

        let desired = null;
        if (tab === 'login')
        {
            desired = 'login';
        }
        else if (tab === 'register')
        {
            desired = 'register';
        }
        else if (tab === 'lostpassword' || action === 'rp' || action === 'resetpass')
        {
            desired = 'forgot';
        }

        if (desired)
        {
            const prefixMap = {
                login: '#lsd-login-form-',
                register: '#lsd-register-form-',
                forgot: '#lsd-forgot-password-form-'
            };

            jQuery('.lsd-auth-wrapper').each(function () {
                const $wrapper = jQuery(this);
                const prefix = prefixMap[desired];
                let $btn = $wrapper.find('.lsd-auth-switch-button').filter(function () {
                    const target = jQuery(this).data('target');
                    return target && target.indexOf(prefix) === 0;
                }).first();

                if (!$btn.length)
                {
                    $btn = $wrapper.find('.lsd-auth-switch-button[data-target="#' + prefix.replace('#', '').replace(/-$/, '') + '"]');
                }

                if ($btn.length)
                {
                    $btn.trigger('click').addClass('active');
                }
            });
        }

        /**
         * Listdom tab system
         */
        $(document).off('click.lsdDashboardTabs', '.lsd-tabs .nav-tab').on('click.lsdDashboardTabs', '.lsd-tabs .nav-tab', function()
        {
            const $tab = $(this);
            const key = $tab.data('key');
            const $tabs = $tab.closest('.lsd-tabs');
            const $discussion = $tabs.closest('.lsd-discussion');
            const $scope = $discussion.length ? $discussion : $tabs.closest('.lsd-metabox');
            const $contents = $discussion.length ? $discussion.children('.lsd-tab-contents').children('.lsd-tab-content') : ($scope.length ? $scope.find('.lsd-tab-content') : $('.lsd-tab-content'));
            let $target = $contents.filter(function()
            {
                return $(this).data('key') === key;
            });

            $tabs.find('.nav-tab').removeClass('nav-tab-active');
            $tab.addClass('nav-tab-active');
            $tabs.find('[role="tab"]').attr({'aria-selected': 'false', tabindex: '-1'});
            if ($tab.is('[role="tab"]')) $tab.attr({'aria-selected': 'true', tabindex: '0'});

            $contents.removeClass('lsd-tab-content-active');
            if (!$target.length && !$discussion.length) $target = $('#lsd_tab_content_' + key);
            $target.addClass('lsd-tab-content-active');
        });

        $(document).off('keydown.lsdDiscussionTabs', '.lsd-discussion [role="tab"]').on('keydown.lsdDiscussionTabs', '.lsd-discussion [role="tab"]', function(event)
        {
            const $tab = $(this);
            const $tabs = $tab.closest('[role="tablist"]').children('[role="tab"]');
            let index = $tabs.index(this);
            if (event.key === 'ArrowRight') index = (index + 1) % $tabs.length;
            else if (event.key === 'ArrowLeft') index = (index - 1 + $tabs.length) % $tabs.length;
            else if (event.key === 'Home') index = 0;
            else if (event.key === 'End') index = $tabs.length - 1;
            else if (event.key !== 'Enter' && event.key !== ' ') return;

            event.preventDefault();
            $tabs.eq(index).trigger('click').trigger('focus');
        });

        /**
         * Listdom Profile picker -- Upload/Select Button
         */
        $('.lsd-select-profile-button').on('click', function(event)
        {
            event.preventDefault();

            const button = $(this);

            let frame;
            if(frame)
            {
                frame.open();
                return;
            }

            frame = wp.media({
                multiple: true
            });

            frame.on('select', function()
            {
                // Grab the selected attachments.
                const attachments = frame.state().get('selection');

                const target = $(button).data('for');
                const name = $(button).data('name');

                attachments.map(function(attachment)
                {
                    attachment = attachment.toJSON();
                    $(target).append('<li data-id="'+attachment.id+'"><input type="hidden" name="'+name+'" value="'+attachment.id+'"><img src="'+attachment.url+'" alt=""><div class="lsd-profile-actions"><i class="lsd-icon fas fa-trash-alt lsd-remove-profile-single-button"></i> <i class="lsd-icon fas fa-arrows-alt lsd-handler"></i></div></li>');
                });

                $('.lsd-remove-profile-button').toggleClass('lsd-util-hide');
                frame.close();

                // Trigger Remove Button
                $('.lsd-remove-profile-single-button').off('click').on('click', function(event)
                {
                    event.preventDefault();
                    $(this).parent().parent().remove();
                });
            });

            frame.open();
        });

        /**
         * Listdom Profile picker -- Remove All Button
         */
        $('.lsd-remove-profile-button').on('click', function(event)
        {
            event.preventDefault();
            const target = $(this).data('for');

            $(target).html('');

            $(this).toggleClass('lsd-util-hide');
        });

        /**
         * Listdom Gallery picker -- Upload/Select Button
         */
        $(document).off('click.lsdSelectGallery', '.lsd-select-gallery-button').on('click.lsdSelectGallery', '.lsd-select-gallery-button', function(event)
        {
            event.preventDefault();

            const button = $(this);
            const $galleryContainer = button.closest('.lsd-listing-gallery-container');

            let frame;
            if(frame)
            {
                frame.open();
                return;
            }

            frame = wp.media({
                multiple: true
            });

            frame.on('select', function()
            {
                // Grab the selected attachments.
                const attachments = frame.state().get('selection');

                const target = button.data('for');
                const name = button.data('name');
                const targetId = (target || '').toString().replace(/^#/, '');
                const $target = $galleryContainer.find('[id="' + targetId + '"]');
                const customAlt = $target.data('customAlt') === 1;
                const altLabel = $target.data('altLabel') || 'Alt Text';
                const altPlaceholder = $target.data('altPlaceholder') || 'Optional image alt text';
                const altIdSuffix = ($target.data('altIdSuffix') || '').toString();
                const ratioLabel = ($galleryContainer.data('aspectRatio') || '').toString().trim();
                const ratioValue = parseAspectRatio(ratioLabel);
                const aspectMessage =
                    ($galleryContainer.data('aspectMessage') || '').toString().trim() ||
                    (ratioLabel ? 'Please upload images with an aspect ratio close to ' + ratioLabel + '.' : '');
                let hasRatioMismatch = false;

                attachments.map(function(attachment)
                {
                    attachment = attachment.toJSON();
                    const mediaAlt = attachment.alt || '';

                    if (ratioValue)
                    {
                        const width = parseInt(attachment.width, 10) || 0;
                        const height = parseInt(attachment.height, 10) || 0;

                        if (width && height && !isAspectRatioAllowed(width, height, ratioValue, aspectRatioTolerance))
                        {
                            hasRatioMismatch = true;
                            return;
                        }
                    }

                    const $item = $('<li>').attr('data-id', attachment.id);
                    $('<input>', {type: 'hidden', name: name, value: attachment.id}).appendTo($item);
                    const $image = $('<div>', {class: 'lsd-gallery-image'}).appendTo($item);
                    $('<img>', {src: attachment.url, alt: ''}).appendTo($image);
                    $('<div class="lsd-gallery-actions"><i class="lsd-icon fas fa-trash-alt lsd-remove-gallery-single-button"></i> <i class="lsd-icon fas fa-arrows-alt lsd-handler"></i></div>').appendTo($image);

                    if (customAlt)
                    {
                        const $altFields = $('<div>', {class: 'lsd-gallery-alt-fields'}).appendTo($item);
                        const altId = 'lsd_gallery_alt_' + attachment.id + altIdSuffix;
                        $('<label>', {for: altId, text: altLabel}).appendTo($altFields);
                        $('<input>', {
                            class: 'lsd-admin-input lsd-gallery-alt-text',
                            type: 'text',
                            name: 'lsd[_gallery_alt][' + attachment.id + ']',
                            id: altId,
                            value: '',
                            placeholder: mediaAlt || altPlaceholder,
                        }).appendTo($altFields);
                    }

                    $target.append($item);
                });

                lsdUpdateGalleryPlaceholder($target);

                if (hasRatioMismatch)
                {
                    const $message = $galleryContainer.find('[id^="lsd_listing_gallery_uploader_message"]').first();
                    if ($message.length)
                    {
                        if (typeof listdom_alertify === 'function') $message.html(listdom_alertify(aspectMessage, 'lsd-error'));
                        else $message.text(aspectMessage);

                        setTimeout(function()
                        {
                            $message.html('');
                        }, 60000);
                    }
                }
                frame.close();
            });

            frame.open();
        });

        /**
         * Listdom Gallery Uploader
         */
        $(document).off('click.lsdUploadGallery', '.lsd-upload-gallery-button').on('click.lsdUploadGallery', '.lsd-upload-gallery-button', function(event)
        {
            event.preventDefault();

            $(this).closest('.lsd-listing-gallery-container')
                .find('input[id^="lsd_listing_gallery_uploader"]')
                .first()
                .trigger('click');
        });

        /**
         * Listdom Gallery picker -- Remove All Button
         */
        $(document).off('click.lsdRemoveGallery', '.lsd-remove-gallery-button').on('click.lsdRemoveGallery', '.lsd-remove-gallery-button', function(event)
        {
            event.preventDefault();
            const target = $(this).data('for');
            const targetId = (target || '').toString().replace(/^#/, '');
            const $target = $(this).closest('.lsd-listing-gallery-container').find('[id="' + targetId + '"]');

            $target.html('');

            lsdUpdateGalleryPlaceholder($target);
        });

        /**
         * Listdom Gallery picker -- Single Remove Button
         */
        $(document).off('click.lsdRemoveGallerySingle', '.lsd-remove-gallery-single-button').on('click.lsdRemoveGallerySingle', '.lsd-remove-gallery-single-button', function(event)
        {
            event.preventDefault();

            const $item = $(this).closest('li');
            const $container = $item.closest('.lsd-listing-gallery-container');

            $item.remove();

            lsdUpdateGalleryPlaceholder($container);
        });

        /**
         * Listdom Embed -- Toggle Featured
         */
        $(document).off('click.lsdEmbedFeatured', '.lsd-embed-featured-icon').on('click.lsdEmbedFeatured', '.lsd-embed-featured-icon', function()
        {
            let $icon = $(this);
            let isCurrentlyFeatured = $icon.attr('data-featured') === '1';
            const $embedList = $icon.closest('.lsd-listing-embed-list');

            if(!isCurrentlyFeatured)
            {
                $embedList.find('.lsd-embed-featured-icon[data-featured="1"]').removeClass('fas fa-star')
                    .addClass('far fa-star')
                    .attr('title', 'Add as Featured Video')
                    .attr('data-featured', '0')
                    .closest('li').find('.lsd-embed-featured-status').val('0');

                $icon.removeClass('far fa-star')
                    .addClass('fas fa-star')
                    .attr('title', 'Remove From Featured Video')
                    .attr('data-featured', '1')
                    .closest('li').find('.lsd-embed-featured-status').val('1');
            }
            else
            {
                $icon.removeClass('fas fa-star')
                    .addClass('far fa-star')
                    .attr('title', 'Add as Featured Video')
                    .attr('data-featured', '0')
                    .closest('li').find('.lsd-embed-featured-status').val('0');
            }
        });

        /**
         * Listdom Embed -- Add Button
         */
        $(document).off('click.lsdAddEmbed', '.lsd-add-embed-button').on('click.lsdAddEmbed', '.lsd-add-embed-button', function(event)
        {
            event.preventDefault();

            const template = $(this).data('template');
            const target = $(this).data('for');
            const templateId = (template || '').toString().replace(/^#/, '');
            const targetId = (target || '').toString().replace(/^#/, '');
            const $container = $(this).closest('.lsd-listing-embed-container');
            const $target = $container.find('[id="' + targetId + '"]');
            const $template = $container.find('[id="' + templateId + '"]');

            // New Index
            const $index = $target.closest('.lsd-listing-embed-list').find('[id^="lsd_listing_embeds_index"]').first();
            const index = $index.val();
            const new_index = parseInt(index)+1;

            // Update Index
            $index.val(new_index);

            // Content
            const content = $template.html().replace(/:i:/g, index);

            $target.append(content);
            $container.find('.lsd-remove-embed-button').removeClass('lsd-util-hide');
        });

        /**
         * Listdom Embed -- Remove All Button
         */
        $(document).off('click.lsdRemoveEmbeds', '.lsd-remove-embed-button').on('click.lsdRemoveEmbeds', '.lsd-remove-embed-button', function(event)
        {
            event.preventDefault();
            const target = $(this).data('for');
            const targetId = (target || '').toString().replace(/^#/, '');

            $(this).closest('.lsd-listing-embed-container').find('[id="' + targetId + '"]').html('');

            $(this).addClass('lsd-util-hide');
        });

        /**
         * Listdom Embed -- Single Remove Button
         */
        $(document).off('click.lsdRemoveEmbedSingle', '.lsd-remove-embed-single-button').on('click.lsdRemoveEmbedSingle', '.lsd-remove-embed-single-button', function(event)
        {
            event.preventDefault();
            const $container = $(this).closest('.lsd-listing-embed-container');
            $(this).closest('li').remove();

            if (!$container.find('.lsd-listing-embeds > li').length)
            {
                $container.find('.lsd-remove-embed-button').addClass('lsd-util-hide');
            }
        });

        /**
         * Listdom FAQ -- Add Button
         */
        $(document).off('click.lsdAddFaq', '.lsd-add-faq-button').on('click.lsdAddFaq', '.lsd-add-faq-button', function(event)
        {
            event.preventDefault();

            const template = $(this).data('template');
            const target = $(this).data('for');
            const templateId = (template || '').toString().replace(/^#/, '');
            const targetId = (target || '').toString().replace(/^#/, '');
            const $container = $(this).closest('.lsd-listing-faqs-container');
            const $target = $container.find('[id="' + targetId + '"]');
            const $template = $container.find('[id="' + templateId + '"]');

            // New Index
            const $index = $target.closest('.lsd-listing-faqs-list').find('[id^="lsd_listing_faqs_index"]').first();
            const index = $index.val();
            const new_index = parseInt(index)+1;

            // Update Index
            $index.val(new_index);

            // Content
            const content = $template.html().replace(/:i:/g, index);

            $target.append(content);
            $container.find('.lsd-remove-faq-button').removeClass('lsd-util-hide');
        });

        /**
         * Listdom FAQ -- Remove All Button
         */
        $(document).off('click.lsdRemoveFaqs', '.lsd-remove-faq-button').on('click.lsdRemoveFaqs', '.lsd-remove-faq-button', function(event)
        {
            event.preventDefault();
            const target = $(this).data('for');
            const targetId = (target || '').toString().replace(/^#/, '');

            $(this).closest('.lsd-listing-faqs-container').find('[id="' + targetId + '"]').html('');

            $(this).addClass('lsd-util-hide');
        });

        /**
         * Listdom FAQ -- Single Remove Button
         */
        $(document).off('click.lsdRemoveFaqSingle', '.lsd-remove-faq-single-button').on('click.lsdRemoveFaqSingle', '.lsd-remove-faq-single-button', function(event)
        {
            event.preventDefault();
            const $container = $(this).closest('.lsd-listing-faqs-container');
            $(this).closest('li').remove();

            if (!$container.find('.lsd-listing-faqs > li').length)
            {
                $container.find('.lsd-remove-faq-button').addClass('lsd-util-hide');
            }
        });

        /**
         * Listdom file picker -- Upload/Select Button
         */
        $(document).off('click.lsdSelectFile', '.lsd-select-file-button').on('click.lsdSelectFile', '.lsd-select-file-button', function(event)
        {
            event.preventDefault();

            const button = $(this);
            const $scope = button.closest('.lsd-filepicker-wrapper');

            let frame;
            if(frame)
            {
                frame.open();
                return;
            }

            frame = wp.media();
            frame.on('select', function()
            {
                // Grab the selected attachment.
                const attachment = frame.state().get('selection').first();

                const target = button.data('for');
                const targetId = (target || '').toString().replace(/^#/, '');
                const $target = $scope.find('[id="' + targetId + '"]');
                const url = attachment.attributes.url;
                const label = attachment.attributes.filename || url;
                const $preview = $scope.find('[id="' + targetId + '_file"]');
                const $fieldWrapper = $target.closest('.lsd-attribute-file');
                const $rulesSource = $fieldWrapper.length ? $fieldWrapper : $scope;
                const $message = $fieldWrapper.length ? $fieldWrapper.find('.lsd-attribute-file-message') : $scope.find('.lsd-attribute-file-message');

                if ($message.length) $message.html('');

                const allowedExtensionsRaw = (($rulesSource.data('allowed-extensions') || '') + '').toLowerCase();
                const allowedExtensions = allowedExtensionsRaw
                    ? allowedExtensionsRaw.split(',').map(function (item) {
                        return (item || '').toLowerCase().replace(/^\./, '').trim();
                    }).filter(Boolean)
                    : [];

                const extensionFromLabel = ((label || '') + '').split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '');
                const extensionFromUrl = ((url || '').split('?')[0].split('.').pop() || '').toLowerCase().replace(/[^a-z0-9]/g, '');
                const extension = extensionFromLabel || extensionFromUrl;
                const extensionMessage = $rulesSource.data('extension-message') || 'The selected file has an invalid extension.';

                if (allowedExtensions.length && (!extension || allowedExtensions.indexOf(extension) === -1))
                {
                    if ($message.length)
                    {
                        if (typeof listdom_alertify === 'function') $message.html(listdom_alertify(extensionMessage, 'lsd-error'));
                        else $message.text(extensionMessage);
                    }
                    frame.close();
                    return;
                }

                const maxUploadSize = parseInt($rulesSource.data('max-upload-size'), 10);
                const sizeMessage = $rulesSource.data('size-message') || 'The selected file exceeds the maximum allowed size.';
                let fileSize = 0;

                if (attachment && attachment.attributes)
                {
                    const size = parseInt(attachment.attributes.filesizeInBytes, 10);
                    if (!Number.isNaN(size) && size > 0) fileSize = size;
                }

                if (!fileSize && typeof attachment.get === 'function')
                {
                    const size = parseInt(attachment.get('filesizeInBytes'), 10);
                    if (!Number.isNaN(size) && size > 0) fileSize = size;
                }

                if (!Number.isNaN(maxUploadSize) && maxUploadSize > 0 && fileSize > 0 && fileSize > maxUploadSize * 1024)
                {
                    if ($message.length)
                    {
                        if (typeof listdom_alertify === 'function') $message.html(listdom_alertify(sizeMessage, 'lsd-error'));
                        else $message.text(sizeMessage);
                    }
                    frame.close();
                    return;
                }

                $preview.html(
                    $('<a>', {
                        href: url,
                        target: '_blank',
                        rel: 'noopener'
                    }).text(label)
                );
                $target.val(attachment.id);

                if ($scope.length)
                {
                    $scope.find('.lsd-image-placeholder-preview').removeClass('lsd-util-hide');
                    $scope.find('.lsd-image-placeholder-empty').addClass('lsd-util-hide');
                    $scope.find('.lsd-imagepicker-image-placeholder').addClass('lsd-image-placeholder-has-image');
                    $scope.find('.lsd-filepicker-preview').removeClass('lsd-checkbox-error lsd-attribute-error');
                    $scope.find('.lsd-file-error-msg, .lsd-attribute-error-msg').remove();
                }

                $scope.find('.lsd-select-file-button').addClass('lsd-util-hide');
                $scope.find('.lsd-remove-file-button').removeClass('lsd-util-hide');

                frame.close();
            });

            frame.open();
        });

        /**
         * Listdom File picker -- Remove Button
         */
        $(document).off('click.lsdRemoveFile', '.lsd-remove-file-button').on('click.lsdRemoveFile', '.lsd-remove-file-button', function(event)
        {
            event.preventDefault();
            const target = $(this).data('for');
            const targetId = (target || '').toString().replace(/^#/, '');
            const $scope = $(this).closest('.lsd-filepicker-wrapper');
            const $target = $scope.find('[id="' + targetId + '"]');

            $scope.find('[id="' + targetId + '_file"]').html('');
            $target.val('');

            const $fieldWrapper = $target.closest('.lsd-attribute-file');
            if ($scope.length)
            {
                $scope.find('.lsd-image-placeholder-preview').addClass('lsd-util-hide');
                $scope.find('.lsd-image-placeholder-empty').removeClass('lsd-util-hide');
                $scope.find('.lsd-imagepicker-image-placeholder').removeClass('lsd-image-placeholder-has-image');
            }
            if ($fieldWrapper.length) $fieldWrapper.find('.lsd-attribute-file-message').html('');

            $scope.find('.lsd-select-file-button').removeClass('lsd-util-hide');
            $scope.find('.lsd-remove-file-button').addClass('lsd-util-hide');
        });

        /**
         * Bookables -- Add Button
         */
        $(document).off('click.lsdAddBookable', '.lsd-add-bookable-button').on('click.lsdAddBookable', '.lsd-add-bookable-button', function(event)
        {
            event.preventDefault();

            const template = $(this).data('template');
            const target = $(this).data('for');
            const templateId = (template || '').toString().replace(/^#/, '');
            const targetId = (target || '').toString().replace(/^#/, '');
            const $module = $(this).closest('.lsd-listing-module-booking');
            const $target = $module.find('[id="' + targetId + '"]');
            const $template = $module.find('[id="' + templateId + '"]');

            // New Index
            const $index = $module.find('[id^="lsd_listing_bookables_index"]').first();
            const index = $index.val();
            const new_index = parseInt(index)+1;

            // Update Index
            $index.val(new_index);

            // Content
            const content = $template.html().replace(/:i:/g, index);

            $target.append(content);

            listdom_trigger_bookable_remove();
            listdom_trigger_bookable_advanced();
            listdom_trigger_bookable_prices();
            listdom_trigger_toggle();
            if (typeof window.lsdInitFlatpickr === 'function') window.lsdInitFlatpickr($target);
        });

        /**
         * Booking -- Bookables Type
         */
        $(document).off('change.lsdBookableType', '[id^="lsd_bo_type"]').on('change.lsdBookableType', '[id^="lsd_bo_type"]', function()
        {
            const type = $(this).val();

            $(this).closest('.lsd-listing-module-booking').find('.lsd-listing-bookable-container')
                .removeClass('lsd-listing-bookables-general')
                .removeClass('lsd-listing-bookables-property')
                .removeClass('lsd-listing-bookables-event')
                .addClass('lsd-listing-bookables-'+type);
        });

        /**
         * Booking -- Event Visual Checkbox State
         */
        $(document).on('input change', '.lsd-booking-bookable-ticket-count', function()
        {
            const $input = $(this);
            const count = parseInt($input.val(), 10) || 0;
            const $bookable = $input.closest('.lsd-booking-bookable-item');
            const $checkbox = $bookable.find('.lsd-booking-bookable-visual-checkbox').first();

            const selected = count > 0;

            $checkbox.prop('checked', selected);
            $bookable.toggleClass('lsd-booking-bookable-selected', selected);
        });

        /**
         * Booking -- Empty Bookable Notify
         */
        $(document).on('submit', '.lsd-booking-empty-notify-form', function(e)
        {
            e.preventDefault();

            const $form = $(this);
            const $alert = $form.closest('.lsd-booking-empty-state').find('.lsd-booking-empty-notify-alert');
            const $button = $form.find('button[type="submit"]');

            const loading = new ListdomButtonLoader($button);
            loading.start($button.text());

            $.ajax({
                url: (typeof lsd !== 'undefined' && lsd.ajaxurl) ? lsd.ajaxurl : ajaxurl,
                type: 'POST',
                dataType: 'json',
                data: $form.serialize(),

                beforeSend: function()
                {
                    $alert
                    .removeClass('lsd-alert lsd-success lsd-error')
                    .empty();
                },

                success: function(response)
                {
                    if(response.success) $alert.html(listdom_alertify(response.message, "lsd-success"));
                    else $alert.html(listdom_alertify(response.message, "lsd-error"));

                    if(response.success) $form[0].reset();
                },

                error: function(xhr)
                {
                    let message = "An error occurred while sending the notification request.";

                    if(xhr.responseJSON)
                    {
                        if(xhr.responseJSON.message)
                        {
                            message = xhr.responseJSON.message;
                        }
                        else if(xhr.responseJSON.data && xhr.responseJSON.data.message)
                        {
                            message = xhr.responseJSON.data.message;
                        }
                    }

                    $alert.html(listdom_alertify(message, "lsd-error"));
                },

                complete: function()
                {
                    loading.stop();
                }
            });
        });

        const lsdBookingQuoteRequests = {};

        const lsdBookingCountSelector = ['.lsd-booking-bookable-ticket-count', '.lsd-booking-bookable-quantity-count',].join(',');
        const lsdBookingToggleSelector = ['.lsd-booking-bookable-visual-checkbox', '.lsd-booking-bookable-quantity-toggle',].join(',');

        const lsdBookingCheckboxSelector = 'input[type="checkbox"][name="booking[items][]"]';
        const lsdBookingCheckboxEventSelector = '.lsd-booking-bookable-item ' + lsdBookingCheckboxSelector;

        function lsdBookingNormalizeCount($input)
        {
            let count = parseInt($input.val(), 10);
            if (Number.isNaN(count)) count = 0;

            count = Math.max(0, count);

            const maximum = parseInt($input.attr('max'), 10);
            if (!Number.isNaN(maximum)) count = Math.min(count, maximum);

            $input.val(count);

            return count;
        }

        function lsdBookingSyncCountSelection($input)
        {
            const count = lsdBookingNormalizeCount($input);
            const selected = count > 0;
            const $bookable = $input.closest('.lsd-booking-bookable-item');

            $bookable.find(lsdBookingToggleSelector).first().prop('checked', selected);
            $bookable.toggleClass('lsd-booking-bookable-selected', selected).attr('aria-selected', selected ? 'true' : 'false');

            return count;
        }

        function lsdBookingQuoteAlert($form, message = '')
        {
            const $alert = $form.find('.lsd-booking-form-alert');
            if (!$alert.length) return;

            if (!message)
            {
                $alert.empty();
                return;
            }

            if (typeof listdom_alertify === 'function')
            {
                $alert.html(listdom_alertify(message, 'lsd-error'));
                return;
            }

            $alert.text(message);
        }

        function lsdBookingGetAjaxUrl()
        {
            if (typeof lsd !== 'undefined' && lsd.ajaxurl) return lsd.ajaxurl;
            if (typeof ajaxurl !== 'undefined') return ajaxurl;

            return '';
        }

        function lsdBookingApplyQuote($bookable, quote)
        {
            $bookable.find('.lsd-booking-total-price').html(quote.total?.rendered || '');

            const $payableSection = $bookable.find('.lsd-booking-payable-section');
            const notice = quote.partial_notice || '';

            $payableSection.toggleClass('lsd-util-hide', !quote.show_payable).find('.lsd-booking-payable-price').html(quote.payable?.rendered || '');

            $payableSection.find('.lsd-booking-partial-payment-note').text(notice).toggleClass('lsd-util-hide', !notice);
        }

        function lsdBookingSetQuoteLoading($bookable, loading)
        {
            const $stage = $bookable.find('.lsd-booking-bookable-price-stage').first();
            const $price = $stage.find('.lsd-booking-bookable-price').first();
            const $loader = $stage.find('.lsd-booking-bookable-price-loader').first();

            $bookable
            .toggleClass('lsd-booking-price-updating', loading)
            .attr('aria-busy', loading ? 'true' : 'false');

            $stage.toggleClass('is-loading', loading);
            $price.attr('aria-hidden', loading ? 'true' : 'false');
            $loader.attr('aria-hidden', loading ? 'false' : 'true');
        }

        function lsdBookingUpdateQuote($input)
        {
            const count = lsdBookingSyncCountSelection($input);
            const $bookable = $input.closest('.lsd-booking-bookable-item');
            const $form = $input.closest('.lsd-booking-form');

            const bookableId = parseInt($bookable.data('bookable-id'), 10);
            const listingId = parseInt($form.find('input[name="booking[listing_id]"]').val(), 10);
            const nonce = $form.find('input[name="_wpnonce"]').val();
            const period = $form.find('input[name="booking[period]"]').val() || '';
            const ajaxUrl = lsdBookingGetAjaxUrl();

            if (!ajaxUrl || !bookableId || !listingId || !nonce) return;

            const previousRequest = lsdBookingQuoteRequests[bookableId];
            if (previousRequest && typeof previousRequest.abort === 'function') previousRequest.abort();

            lsdBookingSetQuoteLoading($bookable, true);

            const request = $.ajax({
                url: ajaxUrl,
                type: 'POST',
                dataType: 'json',
                data: {
                    action: 'lsdaddbok_quote',
                    _wpnonce: nonce,
                    listing_id: listingId,
                    bookable_id: bookableId,
                    period,
                    count,
                },
            });

            lsdBookingQuoteRequests[bookableId] = request;

            request.done(function(response)
            {
                if (!response || !response.success || !response.data)
                {
                    lsdBookingQuoteAlert($form, response && response.message ? response.message : 'The price could not be updated.');
                    return;
                }

                lsdBookingApplyQuote($bookable, response.data);
                lsdBookingQuoteAlert($form);

            }).fail(function(xhr, status)
            {
                if (status === 'abort') return;

                const message = xhr.responseJSON && xhr.responseJSON.message ? xhr.responseJSON.message : 'The price could not be updated.';

                lsdBookingQuoteAlert($form, message);

            }).always(function()
            {
                // A newer request may already be active for this item.
                if (lsdBookingQuoteRequests[bookableId] !== request) return;

                delete lsdBookingQuoteRequests[bookableId];
                lsdBookingSetQuoteLoading($bookable, false);
            });
        }

        function lsdBookingQueueQuote($input)
        {
            const previousTimer = $input.data('lsd-booking-quote-timer');
            if (previousTimer) window.clearTimeout(previousTimer);

            const timer = window.setTimeout(function()
            {
                lsdBookingUpdateQuote($input);
            }, 150);

            $input.data('lsd-booking-quote-timer', timer);
        }

        function lsdBookingToggleCountInput($input)
        {
            const currentValue = parseInt($input.val(), 10) || 0;
            const maximum = parseInt($input.attr('max'), 10);

            let newValue = currentValue > 0 ? 0 : 1;
            if (!Number.isNaN(maximum)) newValue = Math.min(newValue, maximum);

            $input.val(newValue).trigger('input');
        }

        /**
         * Booking -- Select Bookable Item
         */
        $(document).on('click', '.lsd-booking-bookable-item', function(event)
        {
            const $target = $(event.target);

            // Native controls should handle their own interaction.
            if ($target.closest('input, button, a, select, textarea, label, .lsd-toggle').length) return;

            const $bookable = $(this);
            const $countInput = $bookable.find(lsdBookingCountSelector).first();

            // Single-event and quantity booking.
            if ($countInput.length && !$countInput.is(':disabled'))
            {
                event.preventDefault();
                lsdBookingToggleCountInput($countInput);
                return;
            }

            // Date-range, time-slot and request booking.
            const $checkbox = $bookable.find(lsdBookingCheckboxSelector).first();

            if (!$checkbox.length || $checkbox.is(':disabled')) return;

            $checkbox.prop('checked', !$checkbox.prop('checked')).trigger('change');
        });

        /**
         * Booking -- Event/Quantity Visual Toggle
         */
        $(document).on('change', lsdBookingToggleSelector, function()
        {
            const $toggle = $(this);
            const $countInput = $toggle.closest('.lsd-booking-bookable-item').find(lsdBookingCountSelector).first();

            if (!$countInput.length || $countInput.is(':disabled')) return;

            const currentValue = parseInt($countInput.val(), 10) || 0;
            const newValue = $toggle.is(':checked') ? Math.max(1, currentValue) : 0;

            $countInput.val(newValue).trigger('input');
        });

        /**
         * Booking -- Event/Quantity Count
         */
        $(document).on('input change', lsdBookingCountSelector, function()
        {
            const $input = $(this);

            lsdBookingSyncCountSelection($input);
            lsdBookingQueueQuote($input);
        });

        /**
         * Booking -- Standard Checkbox State
         */
        $(document).on('change', lsdBookingCheckboxEventSelector, function()
        {
            const $checkbox = $(this);
            const selected = $checkbox.is(':checked');

            $checkbox.closest('.lsd-booking-bookable-item').toggleClass('lsd-booking-bookable-selected', selected)
            .attr('aria-selected', selected ? 'true' : 'false');
        });

        listdom_trigger_bookable_remove();
        listdom_trigger_bookable_advanced();
        listdom_trigger_bookable_prices();

        /**
         * Add/Edit Listing
         */
        const lsdListingCategorySelector = '.lsd-dashboard form.lsd-dashboard-form select[id^="lsd_listing_category"], #post select#lsd_listing_category';
        $(document).off('change.lsdListingCategory', lsdListingCategorySelector)
        .on('change.lsdListingCategory', lsdListingCategorySelector, function()
        {
            const $select = $(this);
            const $form = $select.closest('form.lsd-dashboard-form');
            const $scope = $form.length ? $form : $select.closest('#post');
            let category = $select.val();

            const $fields = $scope.find('.lsd-category-specific');
            const $all = $scope.find('.lsd-category-specific-all');
            const $category = $scope.find('.lsd-category-specific-' + category);
            const $required_fields = $scope.find('input[data-required="1"], select[data-required="1"], textarea[data-required="1"]');

            $fields.addClass('lsd-util-hide');
            $all.removeClass('lsd-util-hide');
            $category.removeClass('lsd-util-hide');

            $fields.find('input[required], select[required], textarea[required]').removeAttr('required');
            $all.find($required_fields).attr('required', true);
            $category.find($required_fields).attr('required', true);

            lsdaddjob_new_category(category, $scope);
        });

        // Opening Hours Off
        const lsdListingAvailabilitySelector = '.lsd-dashboard form.lsd-dashboard-form input.lsd-ava-off, #post input.lsd-ava-off';
        $(document).off('change.lsdListingAvailability', lsdListingAvailabilitySelector)
        .on('change.lsdListingAvailability', lsdListingAvailabilitySelector, function()
        {
            const $hours = $(this).closest('.lsd-listing-availability-day').find('.lsd-ava-hours input');

            if($(this).is(':checked')) $hours.attr('disabled', 'disabled').addClass('disabled');
            else $hours.removeAttr('disabled').removeClass('disabled');
        });

        // Disable Form Submit on Enter of Address Field
        const lsdListingAddressSelector = '.lsd-dashboard form.lsd-dashboard-form input[id^="lsd_object_type_address"], #post input#lsd_object_type_address';
        $(document).off('keyup.lsdListingAddress keypress.lsdListingAddress', lsdListingAddressSelector)
        .on('keyup.lsdListingAddress keypress.lsdListingAddress', lsdListingAddressSelector, function(e)
        {
            const keyCode = e.keyCode || e.which;
            if(keyCode === 13)
            {
                e.preventDefault();
                return false;
            }
        });

        /**
         * Listdom Auto Suggest Field
         */
        let $lsd_autosuggest_ajax;
        $(document).off('keyup.lsdAutosuggest', '.lsd-autosuggest').on('keyup.lsdAutosuggest', '.lsd-autosuggest', function()
        {
            const $input = $(this);

            const term = $input.val();
            const min_characters = $input.data('min-characters');
            const max_items = $input.data('max-items');
            const source = $input.data('source');
            const name = $input.data('name');
            const nonce = $input.data('nonce');

            const append = $input.data('append');
            const $append = $(append);

            const $wrapper = $input.parent();
            const $suggestions = $($input.data('suggestions'));

            // Term is too short
            if(term.length < min_characters)
            {
                $wrapper.removeClass('lsd-has-suggestions');
                $suggestions.html('');

                return false;
            }

            // Abort Previous AJAX Request
            if($lsd_autosuggest_ajax) $lsd_autosuggest_ajax.abort();

            $lsd_autosuggest_ajax = $.ajax(
            {
                url: lsd.ajaxurl,
                data: 'action=lsd_autosuggest&_wpnonce='+nonce+'&term='+term+'&source='+source,
                dataType: 'json',
                type: 'post',
                success: function(data)
                {
                    if(data.success)
                    {
                        if(data.total) $wrapper.addClass('lsd-has-suggestions');
                        else $wrapper.removeClass('lsd-has-suggestions');

                        $suggestions.html(data.items);
                        $suggestions.find($('li')).off('click').on('click', function()
                        {
                            const $item = $(this);
                            const value = $item.data('value');
                            const label = $item.text();

                            // Certain Amount of Items are Allowed
                            if(max_items && $append.find($('span')).length >= max_items)
                            {
                                return;
                            }

                            // Append if not exists
                            if(!$append.find($('.lsd-autosuggest-items-'+value)).length)
                            {
                                $append.append('<span class="lsd-tooltip lsd-autosuggest-items-'+value+'" data-lsd-tooltip="Click twice to delete">'+label+' <i class="lsd-icon far fa-trash-alt" data-value="'+value+'" data-confirm="0"></i><input type="hidden" name="'+name+'[]" value="'+value+'"></span>');
                                listdom_trigger_autosuggest_remove();

                                // Toggle
                                const toggle = $wrapper.data('toggle');
                                if(toggle) $(toggle).removeClass('lsd-util-hide');
                            }

                            // Empty Value and Suggestions
                            $input.val('');
                            $suggestions.html('');

                            $wrapper.removeClass('lsd-has-suggestions');
                        });
                    }
                    else
                    {
                        $wrapper.removeClass('lsd-has-suggestions');
                        $suggestions.empty();
                        if(data.message) $suggestions.append($('<div class="lsd-alert lsd-error lsd-m-0" role="alert"></div>').text(data.message));
                    }
                }
            });
        });

        window.lsdDashboardInitCoreControls = function(root)
        {
            const $root = root && root.jquery ? root : $(root || document);
            const $sortable = $root.is('.lsd-sortable') ? $root : $root.find('.lsd-sortable');
            if ($sortable.length && typeof $.fn.sortable === 'function') $sortable.not('.ui-sortable').sortable();
            $root.find(lsdListingCategorySelector).trigger('change');
            $root.find(lsdListingAvailabilitySelector).trigger('change');
            if (typeof window.lsdInitBookingModuleControls === 'function') window.lsdInitBookingModuleControls($root);
            listdom_trigger_bookable_remove();
            listdom_trigger_bookable_advanced();
            listdom_trigger_bookable_prices();
            listdom_trigger_autosuggest_remove();
        };

        window.lsdDashboardInitCoreControls($(document));

        const syncSearchInputClear = function($input)
        {
            if (!$input.length) return;

            const inputId = ($input.attr('id') || '').toString();
            if (!inputId) return;

            const hasValue = (($input.val() || '').toString().trim() !== '');

            $input.closest('.lsd-range-picker-input-clear-wrap')
            .find('.lsd-range-picker-input-clear[data-for="' + inputId + '"]')
            .toggleClass('lsd-util-hide', !hasValue);
        };

        const resetDateRangePickerSelection = function($input)
        {
            const picker = $input.data('daterangepicker');
            if (!picker) return;

            const now = moment();
            picker.setStartDate(now.clone());
            picker.setEndDate(now.clone());
            picker.updateView();
            picker.updateCalendars();
            picker.updateFormInputs();
        };

        const clearSearchInput = function($input)
        {
            if (!$input.length) return;

            if ($input.hasClass('lsd-date-range-picker')) resetDateRangePickerSelection($input);

            $input.val('');
            $input.removeData('lsd-booking-range-invalid-message');
            syncSearchInputClear($input);
            $input.trigger('input').trigger('change');
        };

        $(document).on('click', '.lsd-range-picker-input-clear', function(event)
        {
            event.preventDefault();

            const target = ($(this).attr('data-for') || '').toString();
            if (!target) return;

            clearSearchInput($('#' + target));
        });

        $(document).on('keydown', '.lsd-range-picker-input-clear', function(event)
        {
            if (event.key !== 'Enter' && event.key !== ' ') return;

            event.preventDefault();
            $(this).trigger('click');
        });

        $(document).on('input change', '.lsd-range-picker-input-clear-wrap input', function()
        {
            syncSearchInputClear($(this));
        });

        // Date Range Picker
        if(typeof $.fn.daterangepicker !== 'undefined')
        {
            $('input.lsd-date-range-picker').each(function()
            {
                // Input
                const $input = $(this);

                // Periods
                const periods = $input.data('periods') || {};

                // Format
                const df = $input.data('format');
                const singleDate = parseInt($input.attr('data-single-date') || '0', 10) === 1;
                const minStay = parseInt($input.attr('data-min-stay') || '0', 10) || 0;
                const maxStay = parseInt($input.attr('data-max-stay') || '0', 10) || 0;
                const maxAdvanceDays = parseInt($input.attr('data-max-advance-days') || '0', 10) || 0;
                const rawUnavailableRanges = $input.attr('data-unavailable-ranges');
                const rawAvailableWeekdays = $input.attr('data-available-weekdays');
                const rawAvailableDates = $input.attr('data-available-dates');
                let unavailableRanges = [];
                let availableWeekdays = [];
                let availableDates = [];

                if (typeof rawUnavailableRanges === 'string' && rawUnavailableRanges.length)
                {
                    try
                    {
                        unavailableRanges = JSON.parse(rawUnavailableRanges);
                    }
                    catch (e)
                    {
                        unavailableRanges = [];
                    }
                }

                unavailableRanges = Array.isArray(unavailableRanges) ? unavailableRanges.map(function (range)
                {
                    if (range && typeof range.start === 'string' && typeof range.end === 'string')
                    {
                        return {
                            start: range.start,
                            end: range.end
                        };
                    }

                    if (typeof range === 'string')
                    {
                        const parts = range.split(',', 2);
                        const start = (parts[0] || '').trim();
                        const end = (parts[1] || '').trim();

                        if (start && end)
                        {
                            return {
                                start: start,
                                end: end
                            };
                        }
                    }

                    return null;
                }).filter(function (range)
                {
                    return range && range.start !== '' && range.end !== '';
                }) : [];

                if (typeof rawAvailableWeekdays === 'string' && rawAvailableWeekdays.length)
                {
                    try
                    {
                        availableWeekdays = JSON.parse(rawAvailableWeekdays);
                    }
                    catch (e)
                    {
                        availableWeekdays = [];
                    }
                }

                if (typeof rawAvailableDates === 'string' && rawAvailableDates.length)
                {
                    try
                    {
                        availableDates = JSON.parse(rawAvailableDates);
                    }
                    catch (e)
                    {
                        availableDates = [];
                    }
                }

                availableWeekdays = Array.isArray(availableWeekdays) ? availableWeekdays.map(function (day)
                {
                    return (day || '').toString().toLowerCase().trim();
                }).filter(Boolean) : [];

                availableDates = Array.isArray(availableDates) ? availableDates.map(function (date)
                {
                    return (date || '').toString().trim();
                }).filter(Boolean) : [];

                const isUnavailableDate = function (date)
                {
                    const current = date.format('YYYY-MM-DD');
                    const weekday = date.format('dddd').toLowerCase();

                    if (singleDate && availableDates.length && !availableDates.includes(current)) return true;
                    if (availableWeekdays.length && !availableWeekdays.includes(weekday)) return true;

                    return unavailableRanges.some(function (range)
                    {
                        return current >= range.start && current <= range.end;
                    });
                };

                let ranges = {};
                for(const p in periods)
                {
                    const label = periods[p];
                    ranges[label] = [moment().add(p, 'month').startOf('month'), moment().add(p, 'month').endOf('month')];
                }

                // Init Date Range Picker
                $input.daterangepicker(
                {
                    minDate: moment(),
                    maxDate: maxAdvanceDays > 0 ? moment().add(maxAdvanceDays, 'days') : false,
                    ranges: ranges,
                    alwaysShowCalendars: true,
                    showCustomRangeLabel: false,
                    autoUpdateInput: false,
                    singleDatePicker: singleDate,
                    maxSpan: maxStay > 0 && !singleDate ? { days: maxStay } : false,
                    dateLimit: maxStay > 0 && !singleDate ? { days: maxStay } : false,
                    isInvalidDate: function (date)
                    {
                        return isUnavailableDate(date);
                    },
                    isCustomDate: function (date)
                    {
                        return isUnavailableDate(date) ? ['lsd-date-unavailable'] : [];
                    },
                    locale:
                    {
                        format: df
                    }
                });

                $input.on('apply.daterangepicker', function(ev, picker) {
                    if (!singleDate)
                    {
                        const nights = picker.endDate.diff(picker.startDate, 'days');
                        if (minStay > 0 && nights < minStay)
                        {
                            $(this).data('lsd-booking-range-invalid-message', 'Minimum stay is ' + minStay + ' nights.');
                            return;
                        }
                    }

                    $(this).removeData('lsd-booking-range-invalid-message');
                    const start = picker.startDate.format(df);
                    const end = singleDate ? start : picker.endDate.format(df);
                    $(this).val(start + ' - ' + end);
                    syncSearchInputClear($(this));
                });

                $input.on('cancel.daterangepicker', function() {
                    clearSearchInput($(this));
                });

                syncSearchInputClear($input);
            });
        }

        // Uploader Field
        $('.lsd-uploader input[type=file]').on('change', function(e)
        {
            e.preventDefault();

            const $input = $(this);
            const key = $input.data('key');
            const nonce = $input.data('nonce');

            // Elements
            const $wrapper = $('#lsd_uploader_'+key+'_wrapper');
            const $preview = $wrapper.find($('.lsd-uploader-preview'));
            const $value = $wrapper.find($('input.lsd-uploader-value'))
            const $alert = $('#lsd_uploader_'+key+'_message');

            let fd = new FormData();
            fd.append('action', 'lsd_uploader');
            fd.append('key', key);
            fd.append('_wpnonce', nonce);

            // Append Images
            const ins = $input.prop('files').length;
            for(let x = 0; x < ins; x++) fd.append('files[]', $input.prop('files')[x]);

            // Empty Alert
            $alert.html('');

            $.ajax(
            {
                url: lsd.ajaxurl,
                type: 'POST',
                data: fd,
                dataType: 'json',
                processData: false,
                contentType: false
            })
            .done(function(response)
            {
                if(response.success)
                {
                    let value = '';
                    if($preview.length)
                    {
                        // Empty Preview
                        $preview.html('');

                        response.data.map(function(attachment)
                        {
                            $preview.append('<a href="'+attachment.url+'" target="_blank">'+attachment.url+'</a><br>');
                        });
                    }

                    response.data.map(function(attachment)
                    {
                        value += attachment.id+',';
                    });

                    // Show Alert
                    $alert.html(listdom_alertify(response.message, 'lsd-success'));

                    // Set Value
                    $value.val(value);
                }
                else
                {
                    // Show Alert
                    $alert.html(listdom_alertify(response.message, 'lsd-error'));
                }

                // Empty Alert
                setTimeout(function()
                {
                    $alert.html('');
                }, 5000);
            });
        });

        // Horizontal Scroll Shadow
        $('.lsd-h-scroll-shadow-wrapper').each(function()
        {
            const $wrapper = $(this);
            const $content = $wrapper.find('.lsd-h-scroll-shadow-content');
            const $shadow_left = $wrapper.find('.lsd-h-scroll-shadow-left');
            const $shadow_right = $wrapper.find('.lsd-h-scroll-shadow-right');

            const updateShadows = function()
            {
                const content = $content[0];
                const scrollable = content.scrollWidth - content.clientWidth;

                if (scrollable <= 0)
                {
                    $shadow_left.css('opacity', 0);
                    $shadow_right.css('opacity', 0);
                    return;
                }

                const current = content.scrollLeft / scrollable;
                $shadow_left.css('opacity', current);
                $shadow_right.css('opacity', 1 - current);
            };

            $content.on('scroll.lsdScrollShadow lsd:update-scroll-shadow', updateShadows);
            updateShadows();
        });

        $(window).on('resize.lsdScrollShadow', function()
        {
            $('.lsd-h-scroll-shadow-content').trigger('lsd:update-scroll-shadow');
        });

        // Collapsible
        $('.lsd-collapsible .lsd-collapsible-trigger').on('click', function()
        {
            const $collapsible = $(this).parent();
            $collapsible.removeClass('lsd-collapsible-close');
        });

        // Inline Popup
        $(document).off('click.lsdInlinePopup', '.lsd-inline-popup-trigger').on('click.lsdInlinePopup', '.lsd-inline-popup-trigger', function(e)
        {
            e.preventDefault();
            e.stopPropagation();

            const $popup = $($(this).data('for'));
            const $body = $('body');

            const hidePopup = (event) => {
                const $target = $(event.target);

                // Check if click is inside popup
                const insidePopup = $popup.is($target) || $popup.has($target).length > 0;

                // Check if Select2 inside popup is open
                const hasOpenSelect2 = $popup.find('.select2-hidden-accessible').toArray().some(el => {
                    const select2 = $(el).data('select2');
                    return select2 && select2.isOpen();
                });

                // If click is outside popup and no Select2 is open, close popup
                if (!insidePopup && !hasOpenSelect2) {
                    $body.find('.lsd-inline-popup-active').removeClass('lsd-inline-popup-active');
                    $body.removeClass('lsd-inline-popup-is-open');
                    $body.off('click.lsd-inline-popup', hidePopup);
                }
            };

            // Close current popup if the same button is clicked
            if ($popup.hasClass('lsd-inline-popup-active')) {
                return hidePopup(e);
            }

            // Close any other opened popup and remove previous handlers
            $body.off('click.lsd-inline-popup');
            $body.find('.lsd-inline-popup-active').removeClass('lsd-inline-popup-active');
            $body.removeClass('lsd-inline-popup-is-open');

            $popup.addClass('lsd-inline-popup-active');

            const focus = $(this).data('focus');
            if (focus) $(focus).focus();

            setTimeout(() => {
                $body.addClass('lsd-inline-popup-is-open');
                $body.on('click.lsd-inline-popup', hidePopup);
            }, 200);
        });
    });

    /**
     * Listdom Image picker -- Upload/Select Button
     */
    $(document).on('click', '.lsd-select-image-files-button, .lsd-add-images-button', function (event)
    {
        event.preventDefault();

        const target = $(this).data('for');
        const $input = $(target);

        if (!$input.length) return;

        if ($input.prop('multiple'))
        {
            const existingFiles = $input.prop('files') || [];
            if (existingFiles.length)
            {
                $input.data('lsdExistingFiles', Array.from(existingFiles));
            }
            else
            {
                $input.removeData('lsdExistingFiles');
            }
        }

        $input.trigger('click');
    });

    function updateMultiImagepicker($input)
    {
        const files = $input.prop('files') || [];
        const $wrapper = $input.closest('.lsd-imagepicker-wrapper');
        const $placeholder = $wrapper.find('.lsd-imagepicker-image-placeholder');
        const $preview = $placeholder.find('.lsd-imagepicker-multiple-preview');
        const $list = $preview.find('.lsd-imagepicker-multiple-list');
        const $emptyState = $placeholder.find('.lsd-image-placeholder-empty');
        const target = '#' + $input.attr('id');
        const $removeButton = $wrapper.find('.lsd-remove-images-button[data-for="' + target + '"]');
        const $addButton = $wrapper.find('.lsd-add-images-button[data-for="' + target + '"]');
        const isMultiple = $input.prop('multiple');

        $list.html('');

        if (!files.length)
        {
            $preview.addClass('lsd-util-hide');
            $emptyState.removeClass('lsd-util-hide');
            $placeholder.removeClass('lsd-image-placeholder-has-image');
            $removeButton.addClass('lsd-util-hide');
            $addButton.addClass('lsd-util-hide');
            return;
        }

        $.each(files, function (index, file)
        {
            const $item = $('<li class="lsd-imagepicker-multiple-item"></li>');

            if (file && file.type && file.type.indexOf('image') === 0 && typeof FileReader !== 'undefined')
            {
                const reader = new FileReader();
                const $img = $('<img alt="">');
                $img.attr('alt', file.name || '');
                reader.onload = function (event)
                {
                    $img.attr('src', event.target.result || '');
                };
                reader.readAsDataURL(file);
                $item.append($img);
            }
            else if (file && file.name)
            {
                $item.append($('<span class="lsd-imagepicker-multiple-filename"></span>').text(file.name));
            }

            $list.append($item);
        });

        $preview.removeClass('lsd-util-hide');
        $emptyState.addClass('lsd-util-hide');
        $placeholder.addClass('lsd-image-placeholder-has-image');
        $removeButton.removeClass('lsd-util-hide');
        if (isMultiple) $addButton.removeClass('lsd-util-hide');
        else $addButton.addClass('lsd-util-hide');
    }

    const aspectRatioTolerance = 0.05;

    function parseAspectRatio(value)
    {
        if (!value || typeof value !== 'string') return null;

        const trimmed = value.trim();
        if (!trimmed || trimmed === 'none') return null;

        const parts = trimmed.split(':');
        if (parts.length !== 2) return null;

        const width = parseFloat(parts[0]);
        const height = parseFloat(parts[1]);

        if (!width || !height || Number.isNaN(width) || Number.isNaN(height)) return null;

        return width / height;
    }

    function isAspectRatioAllowed(width, height, ratio, tolerance)
    {
        if (!ratio || !width || !height) return true;
        const actual = width / height;
        return Math.abs(actual - ratio) / ratio <= tolerance;
    }

    $(document).on('change', '.lsd-imagepicker-file-input', function ()
    {
        const $input = $(this);
        const existingFiles = $input.data('lsdExistingFiles');
        const newFiles = $input.prop('files') || [];

        if (existingFiles && existingFiles.length && $input.prop('multiple') && typeof DataTransfer !== 'undefined')
        {
            const dataTransfer = new DataTransfer();
            existingFiles.forEach((file) => dataTransfer.items.add(file));
            Array.from(newFiles).forEach((file) => dataTransfer.items.add(file));
            $input[0].files = dataTransfer.files;
        }

        $input.removeData('lsdExistingFiles');
        updateMultiImagepicker($input);
    });

    $(document).on('click', '.lsd-remove-images-button', function (event)
    {
        event.preventDefault();

        const target = $(this).data('for');
        const $input = $(target);
        if (!$input.length) return;

        $input.val('');
        $input.removeData('lsdExistingFiles');
        updateMultiImagepicker($input);
    });

    /**
     * Listdom Image picker -- Upload/Select Button
     */
    $(document).on('change', '.lsd-imagepicker-upload-input', function ()
    {
        const $uploadInput = $(this);
        const file = this.files && this.files[0] ? this.files[0] : null;

        if (!file) return;

        const target = $uploadInput.data('target');
        const action = $uploadInput.data('action');
        const nonce = $uploadInput.data('nonce');
        const $input = $(target);
        const $wrapper = $input.closest('.lsd-imagepicker-wrapper');
        const selector = $uploadInput.data('message') || '';
        let $message = selector ? $(selector).first() : $();

        if (!target || !action || !nonce || !$input.length)
        {
            $uploadInput.val('');
            return;
        }

        if (!$message.length)
        {
            const $attributeWrapper = $wrapper.closest('.lsd-attribute-image');
            if ($attributeWrapper.length)
            {
                $message = $attributeWrapper.find('.lsd-attribute-image-message');

                if (!$message.length)
                {
                    $message = $('<div class="lsd-attribute-image-message"></div>');
                    $attributeWrapper.append($message);
                }
            }
        }

        const data = new FormData();
        data.append('action', action);
        data.append('_wpnonce', nonce);
        data.append('file', file);

        if ($message.length) $message.html('');
        $wrapper.addClass('lsd-loading');

        $.ajax({
            url: lsd.ajaxurl,
            type: 'POST',
            data: data,
            dataType: 'json',
            processData: false,
            contentType: false
        }).done(function (response)
        {
            if (response && response.success && response.data && response.data.attachment_id && response.data.url)
            {
                const $placeholder = $(target + '_img');
                const $preview = $placeholder.find('.lsd-image-placeholder-preview');
                const $emptyState = $placeholder.find('.lsd-image-placeholder-empty');
                const $selectButton = $wrapper.find('.lsd-select-image-button[data-for="' + target + '"]');
                const $removeButton = $wrapper.find('.lsd-remove-image-button[data-for="' + target + '"]');

                $preview.html('<img alt="" src="' + response.data.url + '">').removeClass('lsd-util-hide');
                $placeholder.addClass('lsd-image-placeholder-has-image');
                $emptyState.addClass('lsd-util-hide');
                $input.val(response.data.attachment_id);
                $selectButton.addClass('lsd-util-hide');
                $removeButton.removeClass('lsd-util-hide');

                if ($message.length)
                {
                    if (typeof listdom_alertify === 'function') $message.html(listdom_alertify(response.message || 'The image is uploaded!', 'lsd-success'));
                    else $message.text(response.message || 'The image is uploaded!');
                }
            }
            else
            {
                if ($message.length)
                {
                    if (typeof listdom_alertify === 'function') $message.html(listdom_alertify((response && response.message) ? response.message : 'Unable to upload the image.', 'lsd-error'));
                    else $message.text((response && response.message) ? response.message : 'Unable to upload the image.');
                }
            }
        }).fail(function ()
        {
            if ($message.length)
            {
                if (typeof listdom_alertify === 'function') $message.html(listdom_alertify('Unable to upload the image.', 'lsd-error'));
                else $message.text('Unable to upload the image.');
            }
        }).always(function ()
        {
            $wrapper.removeClass('lsd-loading');
            $uploadInput.val('');
        });
    });

    $(document).on('click', '.lsd-select-image-button', function (event)
    {
        event.preventDefault();

        const $button = $(this);
        const target = $button.data('for');
        const $input = $(target);
        const $wrapper = $input.closest('.lsd-imagepicker-wrapper');
        const $uploadInput = $wrapper.find('.lsd-imagepicker-upload-input[data-target="' + target + '"]');

        if ($uploadInput.length)
        {
            $uploadInput.trigger('click');
            return;
        }

        if (typeof wp === 'undefined' || typeof wp.media === 'undefined')
        {
            const selector = $uploadInput.data('message') || '';
            let $message = selector ? $(selector).first() : $();

            if (!$message.length)
            {
                const $attributeWrapper = $button.closest('.lsd-attribute-image');
                if ($attributeWrapper.length)
                {
                    $message = $attributeWrapper.find('.lsd-attribute-image-message');

                    if (!$message.length)
                    {
                        $message = $('<div class="lsd-attribute-image-message"></div>');
                        $attributeWrapper.append($message);
                    }
                }
            }

            if ($message.length)
            {
                if (typeof listdom_alertify === 'function') $message.html(listdom_alertify('The media uploader is not available on this page.', 'lsd-error'));
                else $message.text('The media uploader is not available on this page.');
            }

            return;
        }

        let frame;
        if (frame)
        {
            frame.open();
            return;
        }

        frame = wp.media({});
        frame.on('select', function ()
        {
            // Grab the selected attachment.
            const attachment = frame.state().get('selection').first();
            if (!attachment || !attachment.attributes) {
                frame.close();
                return;
            }

            const $input = $(target);
            const $wrapper = $button.closest('.lsd-attribute-image');
            const $placeholder = $(target + '_img');
            let $message = $wrapper.find('.lsd-attribute-image-message');

            if (!$message.length) {
                $message = $('<div class="lsd-attribute-image-message"></div>');
                $wrapper.append($message);
            }

            $message.html('');
            $wrapper.removeClass('lsd-attribute-error');
            $placeholder.removeClass('lsd-attribute-error');

            const maxUploadSize = parseInt($wrapper.data('maxUploadSize'), 10);
            let fileSize = 0;

            if (typeof attachment.get === 'function') {
                const bytes = parseInt(attachment.get('filesizeInBytes'), 10);
                if (!Number.isNaN(bytes) && bytes) fileSize = bytes;
            }

            if (!fileSize && attachment.attributes) {
                const bytes = parseInt(attachment.attributes.filesizeInBytes, 10);
                if (!Number.isNaN(bytes) && bytes) fileSize = bytes;
            }

            if (!fileSize && typeof attachment.get === 'function') {
                const readable = attachment.get('filesizeHumanReadable') || '';
                const match = readable.match(/([\d.,]+)\s*(KB|MB|GB)/i);
                if (match) {
                    const value = parseFloat(match[1].replace(',', '.'));
                    const unit = match[2].toUpperCase();
                    const multipliers = { KB: 1024, MB: 1024 * 1024, GB: 1024 * 1024 * 1024 };
                    if (!Number.isNaN(value) && multipliers[unit]) fileSize = value * multipliers[unit];
                }
            }

            if (!Number.isNaN(maxUploadSize) && maxUploadSize > 0 && fileSize && fileSize > maxUploadSize * 1024)
            {
                const sizeMessage = $wrapper.data('sizeMessage') || '';
                const messageContent = sizeMessage || 'The selected image exceeds the maximum allowed size.';

                if (typeof listdom_alertify === 'function') $message.html(listdom_alertify(messageContent, 'lsd-error'));
                else $message.text(messageContent);

                $wrapper.addClass('lsd-attribute-error');
                $placeholder.addClass('lsd-attribute-error');

                setTimeout(() => {
                    $message.html('');
                }, 9000);

                frame.close();
                return;
            }

            const ratioLabel = ($wrapper.data('aspectRatio') || '').toString().trim();
            const ratioValue = parseAspectRatio(ratioLabel);
            const aspectMessage =
                ($wrapper.data('aspectMessage') || '').toString().trim() ||
                (ratioLabel ? 'Please upload an image with an aspect ratio close to ' + ratioLabel + '.' : '');

            if (ratioValue)
            {
                let width = 0;
                let height = 0;

                if (typeof attachment.get === 'function')
                {
                    width = parseInt(attachment.get('width'), 10) || 0;
                    height = parseInt(attachment.get('height'), 10) || 0;
                }

                if ((!width || !height) && attachment.attributes)
                {
                    width = parseInt(attachment.attributes.width, 10) || 0;
                    height = parseInt(attachment.attributes.height, 10) || 0;
                }

                if (width && height && !isAspectRatioAllowed(width, height, ratioValue, aspectRatioTolerance))
                {
                    const messageContent = aspectMessage || 'The selected image does not match the required aspect ratio.';

                    if (typeof listdom_alertify === 'function') $message.html(listdom_alertify(messageContent, 'lsd-error'));
                    else $message.text(messageContent);

                    $wrapper.addClass('lsd-attribute-error');
                    $placeholder.addClass('lsd-attribute-error');

                    setTimeout(() => {
                        $message.html('');
                    }, 9000);

                    frame.close();
                    return;
                }
            }

            const $preview = $placeholder.find('.lsd-image-placeholder-preview');
            const $emptyState = $placeholder.find('.lsd-image-placeholder-empty');
            const $removeButton = $('.lsd-remove-image-button[data-for="' + target + '"]');

            $preview.html('<img alt="" src="' + attachment.attributes.url + '">').removeClass('lsd-util-hide');
            $placeholder.addClass('lsd-image-placeholder-has-image');
            $emptyState.addClass('lsd-util-hide');

            $input.val(attachment.id);

            $button.addClass('lsd-util-hide');
            $removeButton.removeClass('lsd-util-hide');

            setTimeout(() => {
                $message.html('');
            }, 9000);

            frame.close();
        });

        frame.open();
    });

    /**
     * Listdom Image picker -- Remove Button
     */
    $(document).on('click', '.lsd-remove-image-button', function (event)
    {
        event.preventDefault();

        const $button = $(this);
        const target = $button.data('for');

        const $placeholder = $(target + '_img');
        const $wrapper = $button.closest('.lsd-attribute-image');
        const $selectButton = $placeholder.find('.lsd-select-image-button');
        const $emptyState = $placeholder.find('.lsd-image-placeholder-empty');
        const $preview = $placeholder.find('.lsd-image-placeholder-preview');

        $preview.html('').addClass('lsd-util-hide');
        $placeholder.removeClass('lsd-image-placeholder-has-image');
        $emptyState.removeClass('lsd-util-hide');
        $(target).val('');

        if ($wrapper.length)
        {
            $wrapper.removeClass('lsd-attribute-error');
            $wrapper.find('.lsd-attribute-image-message').html('');
        }

        $selectButton.removeClass('lsd-util-hide');
        $button.addClass('lsd-util-hide');
    });
}(jQuery));

/**
 * Listdom Toggle System
 */
function listdom_trigger_toggle()
{
    jQuery('.lsd-toggle').off('click').on('click', function()
    {
        const $toggle = jQuery(this);
        const target = $toggle.data('for');
        const target2 = $toggle.data('for2');
        const all = $toggle.data('all');
        const isRadio = $toggle.is('input[type="radio"]');
        const isCheckbox = $toggle.is('input[type="checkbox"]');

        if (isRadio)
        {
            if (all) jQuery(all).not(target).addClass('lsd-util-hide').hide();

            jQuery(target).removeClass('lsd-util-hide').show();
            if (target2) jQuery(target2).addClass('lsd-util-hide').hide();
            $toggle.addClass('lsd-toggle-open');

            $toggle.data('triggered', 1);
            setTimeout(function()
            {
                $toggle.data('triggered', 0);
            }, 200);

            return;
        }

        const status = isCheckbox
            ? ($toggle.is(':checked') ? 'hide' : 'show')
            : (jQuery(target).is(':visible') ? 'show' : 'hide');

        // Hide All Elements if defined
        if(all) jQuery(all).hide();

        // Show/Hide target element
        if(status === 'show')
        {
            jQuery(target).addClass('lsd-util-hide').hide();
            if(target2) jQuery(target2).removeClass('lsd-util-hide').show();
            $toggle.removeClass('lsd-toggle-open');
        }
        else if(status === 'hide')
        {
            jQuery(target).removeClass('lsd-util-hide').show();
            if(target2) jQuery(target2).addClass('lsd-util-hide').hide();
            $toggle.addClass('lsd-toggle-open');
        }

        $toggle.data('triggered', 1);
        setTimeout(function()
        {
            $toggle.data('triggered', 0);
        }, 200);
    });
}

function listdom_trigger_select()
{
    jQuery('.lsd-trigger-select-options').off('change').on('change', function()
    {
        const $select = jQuery(this);
        const $selectedOption = $select.find('option:selected');
        const show = $selectedOption.data('lsd-show');
        const hide = $selectedOption.data('lsd-hide');

        if (show) jQuery(show).removeClass('lsd-util-hide').show();
        if (hide) jQuery(hide).addClass('lsd-util-hide').hide();

        if ($select.attr('id') === 'lsd_addons_booking_payment_mode')
        {
            const mode = $select.val();
            jQuery('#lsd_addons_booking_payment').val(mode === 'none' ? 0 : 1);
            jQuery('#lsd_addons_booking_partial_payment').val(mode === 'partial' ? 1 : 0);
        }
    });
}

function listdom_trigger_bookable_remove()
{
    jQuery('.lsd-remove-bookable-button').off('click').on('click', function(e)
    {
        e.preventDefault();

        const $icon = jQuery(this);

        // Delete Confirm
        const confirm = $icon.data('confirm');
        if(confirm === 0)
        {
            $icon.data('confirm', 1);
            $icon.addClass('lsd-need-confirm');

            setTimeout(function()
            {
                $icon.data('confirm', 0);
                $icon.removeClass('lsd-need-confirm');
            }, 5000);

            return;
        }

        $icon.closest('.lsd-listing-bookables > li').remove();
    });
}

function listdom_trigger_bookable_advanced()
{
    // Trigger Advanced Button
    jQuery('.lsd-bookable-advanced').off('click').on('click', function()
    {
        const $button = jQuery(this);
        const i = $button.data('i');
        const $advanced = $button.closest('.lsd-listing-module-booking').find('[id^="lsd_listing_bookables_'+i+'_advanced"]').first();

        if($advanced.hasClass('lsd-util-hide')) $advanced.removeClass('lsd-util-hide');
        else $advanced.addClass('lsd-util-hide');
    });
}

function listdom_trigger_bookable_prices()
{
    // Trigger Price Button
    jQuery('.lsd-bookable-add-price-button').off('click').on('click', function()
    {
        const $button = jQuery(this);
        const i = $button.data('i');
        const $advanced = $button.closest('.lsd-listing-module-booking').find('[id^="lsd_listing_bookables_'+i+'_advanced"]').first();
        const $start = $advanced.find(jQuery('.lsd-bookable-adv-start-date'));
        const $end = $advanced.find(jQuery('.lsd-bookable-adv-end-date'));
        const $price = $advanced.find(jQuery('.lsd-bookable-adv-price'));
        const $list = $advanced.find(jQuery('.lsd-listing-bookables-prices'));

        const start = $start.val();
        const end = $end.val();
        const price = $price.val();

        if(start === '')
        {
            $start.trigger('focus');
            return;
        }

        if(end === '')
        {
            $end.trigger('focus');
            return;
        }

        if(price === '')
        {
            $price.trigger('focus');
            return;
        }

        $list.prepend('<li><i class="lsd-icon fas fa-trash-alt lsd-remove-bookable-price-button" data-confirm="0"></i> <span>'+start+' - '+end+': '+price+'</span><input type="hidden" name="lsd[bookables]['+i+'][prices][]" value="'+start+','+end+','+price+'"></li>');
        listdom_trigger_bookable_price_remove();
    });

    listdom_trigger_bookable_price_remove();

    // Trigger Unavailable Button
    jQuery('.lsd-bookable-add-unavailable-button').off('click').on('click', function()
    {
        const $button = jQuery(this);
        const i = $button.data('i');
        const $advanced = $button.closest('.lsd-listing-module-booking').find('[id^="lsd_listing_bookables_'+i+'_advanced"]').first();
        const $start = $advanced.find(jQuery('.lsd-bookable-unavailable-start-date'));
        const $end = $advanced.find(jQuery('.lsd-bookable-unavailable-end-date'));
        const $list = $advanced.find(jQuery('.lsd-listing-bookables-unavailable-periods'));

        const start = $start.val();
        const end = $end.val();

        if(start === '')
        {
            $start.trigger('focus');
            return;
        }

        if(end === '')
        {
            $end.trigger('focus');
            return;
        }

        $list.prepend('<li><i class="lsd-icon fas fa-trash-alt lsd-remove-bookable-unavailable-button" data-confirm="0"></i> <span>'+start+' - '+end+'</span><input type="hidden" name="lsd[bookables]['+i+'][unavailable][]" value="'+start+','+end+'"></li>');
        listdom_trigger_bookable_unavailable_remove();
    });

    listdom_trigger_bookable_unavailable_remove();
}

function listdom_trigger_bookable_price_remove()
{
    jQuery('.lsd-remove-bookable-price-button').off('click').on('click', function(e)
    {
        e.preventDefault();

        const $icon = jQuery(this);

        // Delete Confirm
        const confirm = $icon.data('confirm');
        if(confirm === 0)
        {
            $icon.data('confirm', 1);
            $icon.addClass('lsd-need-confirm');

            setTimeout(function()
            {
                $icon.data('confirm', 0);
                $icon.removeClass('lsd-need-confirm');
            }, 5000);

            return;
        }

        $icon.parent().remove();
    });
}

function listdom_trigger_bookable_unavailable_remove()
{
    jQuery('.lsd-remove-bookable-unavailable-button').off('click').on('click', function(e)
    {
        e.preventDefault();

        const $icon = jQuery(this);

        // Delete Confirm
        const confirm = $icon.data('confirm');
        if(confirm === 0)
        {
            $icon.data('confirm', 1);
            $icon.addClass('lsd-need-confirm');

            setTimeout(function()
            {
                $icon.data('confirm', 0);
                $icon.removeClass('lsd-need-confirm');
            }, 5000);

            return;
        }

        $icon.parent().remove();
    });
}

function listdom_trigger_autosuggest_remove()
{
    // Remove Button
    jQuery('.lsd-autosuggest-current .lsd-icon').off('click').on('click', function(e)
    {
        e.preventDefault();

        const $button = jQuery(this);
        const $wrapper = $button.closest('.lsd-autosuggest-wrapper');
        const $current = $button.closest('.lsd-autosuggest-current');

        // Delete Confirm
        const confirm = $button.data('confirm');
        if(confirm === 0)
        {
            $button.data('confirm', 1);
            $button.parent().addClass('lsd-need-confirm');

            setTimeout(function()
            {
                $button.data('confirm', 0);
                $button.parent().removeClass('lsd-need-confirm');
            }, 5000);

            return;
        }

        // Remove Item
        $button.parent().remove();

        // Toggle
        setTimeout(() => {
            const toggle = $wrapper.data('toggle');
            if(toggle && !$current.find(jQuery('span')).length) jQuery(toggle).addClass('lsd-util-hide');
        }, 10);
    });
}

function lsdaddjob_new_category(category, $form)
{
    const $dashboard = $form && $form.length ? $form.closest('.lsd-dashboard') : jQuery('#lsd_dashboard');
    if(!$dashboard.data('job-addon-installed')) return;

    jQuery.ajax(
    {
        url: lsd.ajaxurl,
        type: 'POST',
        data: {
            'action': 'lsdaddjob_is_job',
            'category': category
        },
        dataType: 'json',
    })
    .done(function(response)
    {
        if(response.success)
        {
            // Hide Modules
            if(response.is_job && typeof response.modules)
            {
                response.modules.forEach(function(item)
                {
                    const $module = $dashboard.find('.lsd-listing-module-'+item);

                    $module.addClass('lsd-util-hide');
                    $module.find('[required]').removeAttr('required');

                    if(item === 'attributes') $dashboard.find('.lsd-dashboard-attributes > h4').addClass('lsd-util-hide');
                    else if(item === 'address') $dashboard.find('.lsd-dashboard-address > h4').addClass('lsd-util-hide');
                });
            }
            // Show Modules
            else
            {
                response.modules.forEach(function(item)
                {
                    $dashboard.find('.lsd-listing-module-'+item).removeClass('lsd-util-hide');

                    if(item === 'attributes') $dashboard.find('.lsd-dashboard-attributes > h4').removeClass('lsd-util-hide');
                    else if(item === 'address') $dashboard.find('.lsd-dashboard-address > h4').removeClass('lsd-util-hide');
                });
            }
        }
    });
}

/**
 * Google Maps
 */
var listdom_googlemaps_callbacks = window.listdom_googlemaps_callbacks || [];
function listdom_add_googlemaps_callbacks(func)
{
    if(typeof func === 'function')
    {
        // Push the function to callbacks if the callbacks didn't call already
        if(!listdom_did_googlemaps_callbacks) listdom_googlemaps_callbacks.push(func);
        // Run the function if callbacks called already
        else func();

        return true;
    }

    return false;
}

function listdom_get_googlemaps_callbacks()
{
    return listdom_googlemaps_callbacks;
}

var listdom_did_googlemaps_callbacks = window.listdom_did_googlemaps_callbacks || false;
function listdom_googlemaps_callback()
{
    listdom_did_googlemaps_callbacks = true;
    for(let i in listdom_get_googlemaps_callbacks())
    {
        listdom_googlemaps_callbacks[i]();
    }
}

/**
 * Utilities
 */
function listdom_alertify(alert, type)
{
    return '<div class="lsd-alert '+type+'">'+alert+'</div>';
}

function ListdomButtonLoader($button) {
    this.$button = $button;
    this.originalHtml = $button.html();

    this.iconSelector = 'i, .lsd-icon, .lsd-fe-icon, .lsdi, .wui-icon, svg';

    this.iconPosition = (() => {
        const $temp = jQuery('<div>').html(this.originalHtml);

        const nodes = $temp.contents().filter(function () {
            return this.nodeType === 1 || (this.textContent || '').trim().length;
        });

        if (!nodes.length) return 'right';

        const firstNode = nodes[0];
        const lastNode = nodes[nodes.length - 1];

        const isIcon = (node) => {
            if (node.nodeType !== 1) return false;

            const $node = jQuery(node);

            return $node.is(this.iconSelector) || $node.find(this.iconSelector).length;
        };

        if (isIcon(firstNode)) return 'left';
        if (isIcon(lastNode)) return 'right';

        return 'right';
    })();

    // Start Loading Style
    this.start = (loadingText) => {
        const loader = '<i class="lsd-loader"></i>';

        this.$button
        .html(this.iconPosition === 'left' ? loader + ' ' + loadingText : loadingText + ' ' + loader)
        .attr('disabled', 'disabled');
    };

    // Stop Loading Style
    this.stop = () => {
        this.$button
        .html(this.originalHtml)
        .removeAttr('disabled');
    };
}

var ListdomPageScroll = window.ListdomPageScroll || {
    isLocked: false,
    lockedClass: 'lsd-modal-scroll-locked',
    blockedKeys: ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '],
    touchStartX: null,
    touchStartY: null,

    getScrollableModalContainers(target) {
        const modalContent = target.closest('.lsd-modal-content');
        const select2Dropdown = target.closest('.select2-dropdown');
        if (!modalContent && !select2Dropdown) return [];

        const containers = [];
        let node = target;

        while (node)
        {
            if (node instanceof HTMLElement)
            {
                const styles = window.getComputedStyle(node);
                const canScrollY = ['auto', 'scroll'].includes(styles.overflowY) && node.scrollHeight > node.clientHeight;
                const canScrollX = ['auto', 'scroll'].includes(styles.overflowX) && node.scrollWidth > node.clientWidth;

                if (canScrollY || canScrollX) containers.push(node);
            }

            if (node === modalContent || node === select2Dropdown) break;
            node = node.parentElement;
        }

        return containers;
    },

    canScrollContainer(container, event) {
        if (!container) return false;

        const deltaY = typeof event.deltaY === 'number' ? event.deltaY : 0;
        const deltaX = typeof event.deltaX === 'number' ? event.deltaX : 0;

        const canScrollDown = deltaY > 0 && container.scrollTop + container.clientHeight < container.scrollHeight;
        const canScrollUp = deltaY < 0 && container.scrollTop > 0;
        const canScrollRight = deltaX > 0 && container.scrollLeft + container.clientWidth < container.scrollWidth;
        const canScrollLeft = deltaX < 0 && container.scrollLeft > 0;

        if (deltaY !== 0) return canScrollDown || canScrollUp;
        if (deltaX !== 0) return canScrollRight || canScrollLeft;

        return false;
    },

    getModalScrollEventTarget(target, event) {
        const containers = target ? ListdomPageScroll.getScrollableModalContainers(target) : [];

        for (let i = 0; i < containers.length; i++)
        {
            if (ListdomPageScroll.canScrollContainer(containers[i], event)) return containers[i];
        }

        return null;
    },

    getKeyScrollEvent(event) {
        switch (event.key)
        {
            case 'ArrowUp':
            case 'PageUp':
                return {deltaY: -1, deltaX: 0};
            case 'ArrowDown':
            case 'PageDown':
                return {deltaY: 1, deltaX: 0};
            case 'Home':
                return {deltaY: -1, deltaX: 0};
            case 'End':
                return {deltaY: 1, deltaX: 0};
            case ' ':
                return {deltaY: event.shiftKey ? -1 : 1, deltaX: 0};
            default:
                return null;
        }
    },

    preventWheelScroll(event) {
        const target = event.target instanceof Element ? event.target : null;
        const scrollableContainer = target ? ListdomPageScroll.getModalScrollEventTarget(target, event) : null;

        if (scrollableContainer) return;

        event.preventDefault();
    },

    recordTouchStart(event) {
        const touch = event.touches && event.touches[0];
        if (!touch) return;

        ListdomPageScroll.touchStartX = touch.clientX;
        ListdomPageScroll.touchStartY = touch.clientY;
    },

    preventTouchScroll(event) {
        const touch = event.touches && event.touches[0];
        const target = event.target instanceof Element ? event.target : null;

        if (touch && target)
        {
            const startX = ListdomPageScroll.touchStartX;
            const startY = ListdomPageScroll.touchStartY;

            if (startX !== null && startY !== null)
            {
                const simulatedEvent = {
                    deltaX: startX - touch.clientX,
                    deltaY: startY - touch.clientY,
                };

                if (ListdomPageScroll.getModalScrollEventTarget(target, simulatedEvent))
                {
                    ListdomPageScroll.touchStartX = touch.clientX;
                    ListdomPageScroll.touchStartY = touch.clientY;
                    return;
                }
            }
        }

        event.preventDefault();
    },

    preventKeyScroll(event) {
        if (!ListdomPageScroll.blockedKeys.includes(event.key)) return;

        const target = event.target instanceof Element ? event.target : null;
        const tagName = (target && target.tagName ? target.tagName : '').toLowerCase();
        const isInteractive =
            (target && target.isContentEditable) ||
            ['input', 'textarea', 'select', 'button'].includes(tagName) ||
            (target && target.closest('button, [role="button"]'));

        if (isInteractive) return;
        if (target)
        {
            const scrollEvent = ListdomPageScroll.getKeyScrollEvent(event);
            if (scrollEvent && ListdomPageScroll.getModalScrollEventTarget(target, scrollEvent)) return;
        }

        event.preventDefault();
    },

    stop() {
        if (this.isLocked) return;

        document.documentElement.classList.add(this.lockedClass);
        document.body.classList.add(this.lockedClass);
        document.addEventListener('touchstart', this.recordTouchStart, {passive: true});
        document.addEventListener('wheel', this.preventWheelScroll, {passive: false});
        document.addEventListener('touchmove', this.preventTouchScroll, {passive: false});
        document.addEventListener('keydown', this.preventKeyScroll, {passive: false});

        this.isLocked = true;
    },

    start() {
        if (!this.isLocked) return;

        document.documentElement.classList.remove(this.lockedClass);
        document.body.classList.remove(this.lockedClass);
        document.removeEventListener('touchstart', this.recordTouchStart, {passive: true});
        document.removeEventListener('wheel', this.preventWheelScroll, {passive: false});
        document.removeEventListener('touchmove', this.preventTouchScroll, {passive: false});
        document.removeEventListener('keydown', this.preventKeyScroll, {passive: false});

        this.touchStartX = null;
        this.touchStartY = null;

        this.isLocked = false;
    }
};

window.ListdomPageScroll = ListdomPageScroll;

function listdom_toast_root()
{
    let root = document.querySelector('[data-listdom-toast-root]');
    if (!root)
    {
        root = document.createElement('div');
        root.className = 'wui lsd-ui';
        root.dataset.listdomToastRoot = '';
        document.body.append(root);
    }

    return root;
}

function listdom_notify(message, type, options = {})
{
    // Legacy endpoints may return escaped markup; Webilia UI toasts display text.
    const template = document.createElement('template');
    template.innerHTML = String(message || '');
    template.content.querySelectorAll('script, style').forEach((element) => element.remove());
    message = template.content.textContent;

    const tones = {
        'lsd-natural': 'neutral',
        'lsd-info': 'info',
        'lsd-success': 'success',
        'lsd-warning': 'warning',
        'lsd-error': 'danger',
        'lsd-in-progress': 'loading'
    };
    const tone = tones[type] || 'info';
    const config = {
        tone: tone,
        position: options.position ? options.position.replace(/^lsd-/, '') : (document.documentElement.dir === 'rtl' ? 'bottom-left' : 'bottom-right'),
        durationMs: typeof options.hideTime === 'number' ? options.hideTime : (tone === 'loading' ? 0 : 8000),
        progress: options.progress !== false,
        root: listdom_toast_root(),
        closeLabel: window.lsd && window.lsd.i18n_toast_close ? window.lsd.i18n_toast_close : 'Dismiss notification'
    };

    if (options.update && typeof options.update.update === 'function')
    {
        options.update.update(message, config);
        return options.update;
    }

    return window.WebiliaUI.toast.show(message, config);
}

/**
 * Locate Control Binding
 */
(function($)
{
    'use strict';

    if (typeof window.lsdBindLocateControl === 'function') return;

    let locateNamespaceCounter = 0;

    const defaultShowError = function(message)
    {
        if (!message) return;

        if (window.WebiliaUI && window.WebiliaUI.toast)
        {
            listdom_notify(message, 'lsd-error');
            return;
        }

        window.alert(message);
    };

    const mapErrorType = function(error)
    {
        if (!error || typeof error.code === 'undefined') return 'failed';

        const code = error.code;
        const deniedCodes = [1];
        const unavailableCodes = [2];
        const timeoutCodes = [3];

        if (typeof error.PERMISSION_DENIED !== 'undefined') deniedCodes.push(error.PERMISSION_DENIED);
        if (typeof error.POSITION_UNAVAILABLE !== 'undefined') unavailableCodes.push(error.POSITION_UNAVAILABLE);
        if (typeof error.TIMEOUT !== 'undefined') timeoutCodes.push(error.TIMEOUT);

        if (deniedCodes.indexOf(code) !== -1) return 'denied';
        if (unavailableCodes.indexOf(code) !== -1) return 'failed';
        if (timeoutCodes.indexOf(code) !== -1) return 'failed';

        return 'failed';
    };

    window.lsdBindLocateControl = function(element, options)
    {
        const $button = element instanceof $ ? element : $(element);
        if (!$button || !$button.length) return null;

        const previous = $button.data('lsdLocateControl');
        if (previous && typeof previous.destroy === 'function') previous.destroy();

        const defaults = {
            messages: {
                unsupported: $button.data('error-unsupported') || '',
                denied: $button.data('error-denied') || '',
                failed: $button.data('error-failed') || ''
            },
            keydown: true,
            expectsFinalize: false,
            geolocationOptions: {},
            loadingClass: 'lsd-is-loading'
        };

        const settings = $.extend(true, {}, defaults, options || {});

        const showError = function(type)
        {
            const message = settings.messages && settings.messages[type] ? settings.messages[type] : '';
            if (typeof settings.showError === 'function') settings.showError(message, type);
            else defaultShowError(message);
        };

        const startLoading = function()
        {
            if (typeof settings.onRequestStart === 'function') settings.onRequestStart();

            if (typeof settings.setLoading === 'function') settings.setLoading(true);
            else if (settings.loadingClass) $button.addClass(settings.loadingClass);
        };

        const stopLoading = function()
        {
            if (typeof settings.setLoading === 'function') settings.setLoading(false);
            else if (settings.loadingClass) $button.removeClass(settings.loadingClass);

            if (typeof settings.onRequestComplete === 'function') settings.onRequestComplete();
        };

        const finalize = function()
        {
            stopLoading();
            if (typeof settings.onComplete === 'function') settings.onComplete();
        };

        const namespace = '.lsdLocateControl-' + (++locateNamespaceCounter);

        const requestGeolocation = function()
        {
            if (!navigator.geolocation)
            {
                if (typeof settings.onUnsupported === 'function') settings.onUnsupported();
                showError('unsupported');
                return;
            }

            startLoading();

            navigator.geolocation.getCurrentPosition(
                function(position)
                {
                    let finalizeCalled = false;
                    const done = function()
                    {
                        if (finalizeCalled) return;
                        finalizeCalled = true;
                        finalize();
                    };

                    if (typeof settings.onSuccess !== 'function')
                    {
                        done();
                        return;
                    }

                    let result;

                    try
                    {
                        result = settings.onSuccess(position.coords.latitude, position.coords.longitude, done);
                    }
                    catch (err)
                    {
                        if (typeof settings.onError === 'function') settings.onError(err, 'failed');
                        showError('failed');
                        finalize();
                        return;
                    }

                    if (!settings.expectsFinalize)
                    {
                        if (result && typeof result.then === 'function')
                        {
                            result.then(done).catch(function()
                            {
                                if (typeof settings.onError === 'function') settings.onError(null, 'failed');
                                showError('failed');
                                finalize();
                            });
                        }
                        else done();
                    }
                    else if (result && typeof result.then === 'function')
                    {
                        result.then(done).catch(function()
                        {
                            if (typeof settings.onError === 'function') settings.onError(null, 'failed');
                            showError('failed');
                            finalize();
                        });
                    }
                },
                function(error)
                {
                    if (typeof settings.onError === 'function') settings.onError(error, mapErrorType(error));
                    showError(mapErrorType(error));
                    finalize();
                },
                settings.geolocationOptions || {}
            );
        };

        const handlePermission = function()
        {
            if (!navigator.permissions || typeof navigator.permissions.query !== 'function')
            {
                requestGeolocation();
                return;
            }

            navigator.permissions
                .query({name: 'geolocation'})
                .then(function(status)
                {
                    if (status.state === 'denied')
                    {
                        if (typeof settings.onDenied === 'function') settings.onDenied(status);
                        showError('denied');
                        return;
                    }

                    requestGeolocation();
                })
                .catch(function()
                {
                    requestGeolocation();
                });
        };

        const clickHandler = function(event)
        {
            if (event) event.preventDefault();
            handlePermission();
        };

        const keydownHandler = function(event)
        {
            if (!event) return;
            if (event.key !== 'Enter' && event.key !== ' ') return;

            event.preventDefault();
            handlePermission();
        };

        $button.off(namespace).on('click' + namespace, clickHandler);
        if (settings.keydown) $button.on('keydown' + namespace, keydownHandler);

        const instance = {
            destroy: function()
            {
                $button.off(namespace);
                $button.removeData('lsdLocateControl');
            },
            trigger: function()
            {
                handlePermission();
            },
            element: $button
        };

        $button.data('lsdLocateControl', instance);
        return instance;
    };

    if (typeof $.fn.select2 === 'function') $(".lsd-select-multiple").select2();
})(jQuery);

(function ($) {
    if (window.lsdAuthDropdownInitialized) return;
    window.lsdAuthDropdownInitialized = true;

    function positionPanel(dropdown) {
        const panel = dropdown.children(".lsd-auth-dropdown-panel")[0];
        if (!panel || !panel.getClientRects().length) return;

        const gutter = 12;
        const viewport = document.documentElement;
        panel.style.setProperty("--lsd-auth-panel-max-width", Math.max(0, viewport.clientWidth - gutter * 2) + "px");
        panel.style.removeProperty("--lsd-auth-panel-offset");
        const rect = panel.getBoundingClientRect();
        const offset = Math.max(gutter - rect.left, Math.min(0, viewport.clientWidth - gutter - rect.right));
        panel.style.setProperty("--lsd-auth-panel-offset", offset + "px");

        const top = dropdown[0].getBoundingClientRect().top + panel.offsetTop;
        panel.style.setProperty("--lsd-auth-panel-height", Math.max(120, viewport.clientHeight - top - gutter) + "px");
    }

    function positionPanels() {
        $(".lsd-auth-dropdown").each(function () {
            positionPanel($(this));
        });
    }

    $(positionPanels);
    $(window).on("resize scroll", positionPanels);
    $(document).on("lsd:auth-dropdown-open", ".lsd-auth-dropdown", function () {
        positionPanel($(this));
    });

    const closeAll = function (except) {
        $(".lsd-auth-dropdown").each(function () {
            const dropdown = $(this);
            if (except && dropdown.is(except)) return;

            dropdown.removeClass("lsd-open");
            dropdown.find(".lsd-auth-dropdown-panel").attr("aria-hidden", "true");
            dropdown.find(".lsd-auth-dropdown-toggle").attr("aria-expanded", "false");
        });
    };

    $(document).on("click", ".lsd-auth-dropdown-toggle", function (e) {
        e.preventDefault();

        const dropdown = $(this).closest(".lsd-auth-dropdown");

        if (dropdown.hasClass("lsd-open")) {
            closeAll();
            return;
        }

        closeAll(dropdown);
        dropdown.addClass("lsd-open");
        positionPanel(dropdown);
        dropdown.find(".lsd-auth-dropdown-panel").attr("aria-hidden", "false");
        dropdown.find(".lsd-auth-dropdown-toggle").attr("aria-expanded", "true");
    });

    $(document).on("click", function (e) {
        if (!$(e.target).closest(".lsd-auth-dropdown").length) closeAll();
    });

    $(document).on("keydown", function (e) {
        if (e.key !== "Escape") return;
        const dropdown = $(e.target).closest(".lsd-auth-dropdown.lsd-open");
        closeAll();
        dropdown.children(".lsd-auth-dropdown-toggle").trigger("focus");
    });

    $(document).on("click", ".lsd-auth-dropdown-role-tab", function (e) {
        e.preventDefault();

        const tab = $(this);
        const dropdown = tab.closest(".lsd-auth-dropdown, .lsd-auth-inline");
        const target = tab.data("target");
        if (!target) return;

        dropdown
        .find(".lsd-auth-dropdown-role-tab")
        .removeClass("lsd-active")
        .attr("aria-selected", "false");

        tab.addClass("lsd-active").attr("aria-selected", "true");

        dropdown
        .find(".lsd-auth-dropdown-role-panel")
        .removeClass("lsd-active")
        .attr("hidden", "hidden");

        dropdown.find(target).addClass("lsd-active").removeAttr("hidden");
    });

    $(document).on("mouseenter", ".lsd-auth-dropdown[data-hover='1']", function () {
        const dropdown = $(this);
        closeAll(dropdown);
        dropdown.addClass("lsd-open");
        positionPanel(dropdown);
        dropdown.find(".lsd-auth-dropdown-panel").attr("aria-hidden", "false");
        dropdown.find(".lsd-auth-dropdown-toggle").attr("aria-expanded", "true");
    });

    $(document).on("mouseleave", ".lsd-auth-dropdown[data-hover='1']", function () {
        closeAll();
    });
})(jQuery);
