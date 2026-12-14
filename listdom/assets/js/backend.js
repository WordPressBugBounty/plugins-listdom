// Listdom Search Builder PLUGIN
(function ($)
{
    $.fn.listdomSearchBuilder = function (options)
    {
        // Default Options
        const settings = $.extend(
            {
                // These are the defaults.
                has_more_features: false,
                post_id: 0
            }, options);

        const $builder = $('#lsd-search-fields');

        // Device Key
        let device_key = $builder.data('active-device');
        if (device_key === 'desktop') device_key = 'fields';

        let $device = $('.lsd-search-fields-device-' + $builder.data('active-device'));

        let $sandbox = $device.find($(".lsd-search-sandbox"));
        let $available_fields = $device.find($(".lsd-search-available-fields-container"));
        let $rows = $device.find($(".lsd-search-row"));

        // HTML Elements
        const $wrapper = $(".lsd-search-fields-metabox");
        const $search_style = $('#lsd_search_form_style');
        const $body = $('body');
        const $btn_add_row = $('#lsd_search_add_row');
        const $btn_more_options = $("#lsd_search_more_options");
        const $btn_delete_row = $('.lsd-search-row-actions-delete');
        const $btn_delete_field = $('.lsd-search-field-actions-delete');
        const $field_method = $('.lsd-search-method');
        const $device_tabs = $('.lsd-search-device-tabs');
        const $all_terms_dropdowns = $(".lsd-search-field-all-terms select");
        const $page_selection = $("#lsd_search_form_results_page");

        // Set the listener
        setListeners();

        // Disable More Options
        if ($device.find($(".lsd-search-more-options")).length) $btn_more_options.prop('disabled', 'disabled');

        function apply_search_style_classes()
        {
            const style = ($search_style.val() || 'default').toString();

            if (style === 'mobile_app')
            {
                const active_device = ($builder.data('active-device') || 'desktop').toString();
                if (active_device !== 'desktop') show_device('desktop', false);
            }

            const clear_style_classes = function ($element)
            {
                const classes = ($element.attr('class') || '')
                    .split(/\s+/)
                    .filter((class_name) => class_name && class_name.indexOf('lsd-search-style-') !== 0);

                $element.attr('class', classes.join(' '));
            };

            clear_style_classes($builder);
            clear_style_classes($body);

            $builder.addClass('lsd-search-style-' + style);
            $body.addClass('lsd-search-style-' + style.replace(/_/g, '-'));

            sync_mobile_app_method_options();
        }

        function sync_mobile_app_method_options($context)
        {
            const style = ($search_style.val() || 'default').toString();
            const is_mobile_app = style === 'mobile_app';
            const $root = ($context && $context.length) ? $context : $builder;

            $root.find('.lsd-search-method').each(function ()
            {
                const $method = $(this);
                const previous_method = ($method.val() || '').toString();
                const method_options = $method.data('lsd-method-options') || $method.html();

                if (!$method.data('lsd-method-options')) $method.data('lsd-method-options', method_options);

                $method.html(method_options);

                if (is_mobile_app)
                {
                    ['hierarchical', 'dropdown-multiple', 'radio'].forEach(function (method)
                    {
                        $method.find('option[value="' + method + '"]').remove();
                    });
                }

                if ($method.find('option[value="' + previous_method + '"]').length)
                {
                    $method.val(previous_method);
                    return;
                }

                if ($method.find('option').length) $method.prop('selectedIndex', 0).trigger('change');
            });
        }

        function init_iconpicker($context)
        {
            if (typeof $.fn.fontIconPicker === 'undefined') return;

            const $root = ($context && $context.length) ? $context : $builder;
            $root.find('select.lsd-iconpicker').each(function ()
            {
                const $iconpicker = $(this);
                if ($iconpicker.next('.icons-selector').length) return;

                $iconpicker.fontIconPicker(
                {
                    emptyIcon: false,
                    emptyIconValue: '',
                    iconsPerPage: 16,
                });
            });
        }

        function sortable_listeners()
        {
            $sandbox.sortable(
                {
                    handle: '.lsd-row-handler'
                });

            $device.find($(".lsd-search-row")).find('.lsd-search-filters').sortable(
                {
                    handle: '.lsd-field-handler',
                    start: function (event, ui)
                    {
                        $(ui.item).addClass('lsd-field-dragging');
                    },
                    stop: function (event, ui)
                    {
                        $(ui.item).removeClass('lsd-field-dragging');
                    }
                });
        }

        function setListeners()
        {
            $search_style.off('change').on('change', function ()
            {
                apply_search_style_classes();
            }).trigger('change');

            $btn_add_row.off('click').on('click', function ()
            {
                add_row();
            });

            $btn_more_options.off('click').on('click', function ()
            {
                add_more_options();
                add_row();
            });

            $device_tabs.find($('li')).off('click').on('click', function ()
            {
                show_device($(this).data('device'));
            });

            $btn_delete_row.off('click').on('click', function ()
            {
                delete_row($(this));
            });

            $btn_delete_field.off('click').on('click', function ()
            {
                delete_field($(this));
            });

            $(document)
                .off('click', '.lsd-search-field-actions-visibility')
                .on('click', '.lsd-search-field-actions-visibility', function ()
            {
                field_visibility($(this));
            });

            $(document)
                .off('click', '.lsd-search-field-param-title-visibility')
                .on('click', '.lsd-search-field-param-title-visibility', function ()
            {
                field_title_visibility($(this));
            });

            $(document)
                .off('change', '.lsd-search-row-params .lsd-switch input[type=checkbox]')
                .on('change', '.lsd-search-row-params .lsd-switch input[type=checkbox]', function ()
            {
                const checked = $(this).is(':checked');

                if (checked) $(this).closest('.lsd-search-row-button-wrapper-params').addClass('lsd-search-row-button-enabled');
                else $(this).closest('.lsd-search-row-button-wrapper-params').removeClass('lsd-search-row-button-enabled');
            });

            $available_fields.off('mouseover').on('mouseover', 'div:not(.ui-draggable)', function ()
            {
                $(this).draggable(
                {
                    revert: "invalid"
                });
            });

            $rows.droppable(
            {
                accept: '.lsd-search-field',
                drop: function (event, ui)
                {
                    add_field($(this), ui.draggable);
                }
            });

            // Sortable
            sortable_listeners();

            $field_method.off('change').on('change', function (event, options)
            {
                method_changed($(this), options || {});
            });

            $(document)
                .off('change', '.lsd-search-field select[name$="[buttons_multiple]"]')
                .on('change', '.lsd-search-field select[name$="[buttons_multiple]"]', function ()
            {
                sync_button_default_inputs($(this).closest('.lsd-search-field'));
            });

            sync_mobile_app_method_options();
            $field_method.trigger('change', {initial: true});

            $all_terms_dropdowns.off('change').on('change', function ()
            {
                const $dropdown = $(this);
                const value = $dropdown.val();

                if (value === '1') $dropdown.parent().parent().find($('.lsd-search-field-terms')).addClass('lsd-util-hide');
                else $dropdown.parent().parent().find($('.lsd-search-field-terms')).removeClass('lsd-util-hide');
            })

            $rows.find('select[multiple=""]').each(function ()
            {
                $(this).select2(
                {
                    allowClear: $(this).attr('multiple'),
                    placeholder: $(this).attr('placeholder'),
                    minimumResultsForSearch: 0,
                    shouldFocusInput: () => false,
                });
            })

            $page_selection.off('change').on('change', function ()
            {
                const $target_shortcode = $('.lsd-search-target-shortcode');
                const $connected_shortcodes = $('.lsd-search-connected-shortcodes');
                const value = $(this).val();

                if (value)
                {
                    $target_shortcode.removeClass('lsd-util-hide');
                    $connected_shortcodes.addClass('lsd-util-hide');
                }
                else
                {
                    $target_shortcode.addClass('lsd-util-hide');
                    $connected_shortcodes.removeClass('lsd-util-hide');
                }
            });

            $('.lsd-searchable-select').each(function ()
            {
                const $select = $(this);

                if (!$select.hasClass('select2-hidden-accessible'))
                {
                    $select.select2({
                        allowClear: $(this).attr('multiple'),
                        placeholder: $(this).attr('placeholder'),
                        width: '100%',
                        minimumResultsForSearch: 0,
                        shouldFocusInput: () => false,
                    });
                }
            });

            $(document)
                .off('change', '.lsd-more-options-type-toggle')
                .on('change', '.lsd-more-options-type-toggle', function ()
            {
                const $type = $(this);
                const $target = $($type.data('for'));
                const type = $type.val();

                if (type === 'popup') $target.removeClass('lsd-util-hide');
                else $target.addClass('lsd-util-hide');
            });
        }

        function add_row()
        {
            const i = $(".lsd-search-sandbox > div").length + 1;
            const $row = $('<div class="lsd-search-row" id="lsd_' + device_key + '_search_row_' + i + '" data-i="' + i + '"><ul class="lsd-search-row-actions"><li class="lsd-search-row-actions-sort lsd-row-handler"><i class="lsd-icon fas fa-arrows-alt"></i></li><li class="lsd-search-row-actions-delete lsd-tooltip" data-lsd-tooltip="' + lsd.i18n_field_delete + '" data-confirm="0" data-i="' + i + '"><i class="lsd-icon fas fa-trash-alt"></i></li></ul><input type="hidden" name="lsd[' + device_key + '][' + i + '][type]" value="row"><div class="lsd-search-filters"></div></div>');

            // Append New Row
            $sandbox.append($row);

            $row.droppable(
                {
                    accept: '.lsd-search-field',
                    drop: function (event, ui)
                    {
                        add_field($(this), ui.draggable);
                    }
                });

            $row.find('.lsd-search-filters').sortable(
                {
                    handle: '.lsd-handler',
                    start: function (event, ui)
                    {
                        $(ui.item).addClass('lsd-field-dragging');
                    },
                    stop: function (event, ui)
                    {
                        $(ui.item).removeClass('lsd-field-dragging');
                    }
                });

            // Sortable
            sortable_listeners();

            // Register Delete Button
            $row.find('.lsd-search-row-actions-delete').off('click').on('click', function ()
            {
                delete_row($(this));
            });

            $.ajax(
                {
                    url: settings.ajax_url,
                    data: "action=lsd_search_builder_row_params&type=row&i=" + i + "&device_key=" + device_key + "&post_id=" + settings.post_id,
                    dataType: "json",
                    type: "post",
                    success: function (response)
                    {
                        if (response.success === 1)
                        {
                            $row.find('.lsd-search-filters').after(response.html);
                            init_iconpicker($row);
                        }
                    },
                    error: function ()
                    {
                    }
                });
        }

        function add_more_options()
        {
            // One More Options Added Already
            if ($device.find($(".lsd-search-more-options")).length)
            {
                $btn_more_options.prop('disabled', 'disabled');
                return false;
            }

            const i = $(".lsd-search-row").length + 1;
            const $row = $('<div class="lsd-search-more-options" id="lsd_' + device_key + '_search_row_' + i + '" data-i="' + i + '"><span class="lsd-search-more-options-label">' + lsd.i18n_field_search + '</span><input type="hidden" name="lsd[' + device_key + '][' + i + '][type]" value="more_options"><ul class="lsd-search-row-actions"><li class="lsd-search-row-actions-sort lsd-row-handler"><i class="lsd-icon fas fa-arrows-alt"></i></li><li class="lsd-search-row-actions-delete lsd-tooltip" data-lsd-tooltip="' + lsd.i18n_field_delete + '" data-confirm="0" data-i="' + i + '"><i class="lsd-icon fas fa-trash-alt"></i></li></ul></div>');

            // Append New Row
            $sandbox.append($row);

            // Disable Button
            $btn_more_options.prop('disabled', 'disabled');

            // Update Rows Sort
            $sandbox.sortable('refresh');

            // Register Delete Button
            $row.find('.lsd-search-row-actions-delete').off('click').on('click', function ()
            {
                delete_row($(this));
            });

            $.ajax(
                {
                    url: settings.ajax_url,
                    data: "action=lsd_search_builder_row_params&type=more_options&i=" + i + "&device_key=" + device_key + "&post_id=" + settings.post_id,
                    dataType: "json",
                    type: "post",
                    success: function (response)
                    {
                        if (response.success === 1)
                        {
                            $row.find('.lsd-search-row-actions').after(response.html);
                        }
                    },
                    error: function ()
                    {
                    }
                });
        }

        function show_device(device, reset_listeners = true)
        {
            // Device
            $device = $('.lsd-search-fields-device-' + device);

            // Tab
            $device_tabs.find($('li')).removeClass('lsd-tab-active');
            $device_tabs.find($('li[data-device=' + device + ']')).addClass('lsd-tab-active');

            // Content
            const $device_contents = $('.lsd-search-fields-device');

            $device_contents.addClass('lsd-util-hide');
            $device.removeClass('lsd-util-hide');

            // Active Device
            $builder.data('active-device', device);
            device_key = device === 'desktop' ? 'fields' : device;

            $sandbox = $device.find($(".lsd-search-sandbox"));
            $available_fields = $device.find($(".lsd-search-available-fields-container"));
            $rows = $device.find($(".lsd-search-row"));

            // More Options Button Toggle
            if ($device.find($(".lsd-search-more-options")).length) $btn_more_options.attr('disabled', 'disabled');
            else $btn_more_options.removeAttr('disabled');

            if (reset_listeners) setListeners();
        }

        function add_field($row, $field)
        {
            const i = $row.data('i');
            const key = $field.data('key');
            const id = $field.prop('id');

            // It's a change in sort so don't add the field again
            if ($row.find('#' + id).length) return false;

            // Loading Style
            $wrapper.fadeTo(200, 0.7);

            let title = $field.find($('strong')).text();
            const $search_filters = $row.find('.lsd-search-filters');

            // It's a row change for field so don't add it again
            if ($field.find('.lsd-search-field-actions').length) title = $field.find('input[name*="title\]"]').val();

            // Remove Field from Available Options
            $field.remove();

            $.ajax(
                {
                    url: settings.ajax_url,
                    data: "action=lsd_search_builder_params&i=" + i + "&key=" + key + "&title=" + encodeURIComponent(title) + "&device_key=" + device_key,
                    dataType: "json",
                    type: "post",
                    success: function (response)
                    {
                        if (response.success === 1)
                        {
                            $search_filters.append(response.html);

                            // Sortable
                            sortable_listeners();

                            const $field = $('#lsd_' + device_key + '_search_field_' + i + '_' + key);

                            // Register Delete Button
                            $field.find('.lsd-search-field-actions-delete').off('click').on('click', function ()
                            {
                                delete_field($(this));
                            });

                            $field.find('.lsd-search-method').on('change', function ()
                            {
                                method_changed($(this));
                            });

                            sync_mobile_app_method_options($field);
                            init_iconpicker($field);
                            $field.find('.lsd-search-method').trigger('change');
                            sync_button_default_inputs($field);

                            $field.find($('.lsd-search-field-all-terms select')).on('change', function ()
                            {
                                const $dropdown = $(this);
                                const value = $dropdown.val();

                                if (value === '1') $dropdown.parent().parent().find($('.lsd-search-field-terms')).addClass('lsd-util-hide');
                                else $dropdown.parent().parent().find($('.lsd-search-field-terms')).removeClass('lsd-util-hide');
                            })

                            $field.find('select[multiple=""]').each(function ()
                            {
                                $(this).select2(
                                    {
                                        allowClear: $(this).attr('multiple'),
                                        placeholder: $(this).attr('placeholder'),
                                        minimumResultsForSearch: 0,
                                        shouldFocusInput: () => false,
                                    });
                            })
                        }

                        // Loading Style
                        $wrapper.fadeTo(200, 1);
                    },
                    error: function ()
                    {
                        // Loading Style
                        $wrapper.fadeTo(200, 1);
                    }
                });
        }

        function delete_row($btn)
        {
            const confirm = $btn.data('confirm');
            if (confirm === 0) return need_confirm($btn);

            const i = $btn.data('i');
            const $row = $('#lsd_' + device_key + '_search_row_' + i);

            const type = $row.find('input[name*="type"]').val();
            if (type === 'more_options')
            {
                // Enable Button
                $btn_more_options.removeAttr('disabled');
            }

            // Remove Fields
            $row.find('.lsd-search-field-actions-delete').data('confirm', 1).trigger('click');

            // Remove Row
            $row.remove();
        }

        function delete_field($btn)
        {
            const confirm = $btn.data('confirm');
            if (confirm === 0) return need_confirm($btn);

            const i = $btn.data('i');
            const key = $btn.data('key');

            const $field = $('#lsd_' + device_key + '_search_field_' + i + '_' + key);
            const title = $field.data('label');

            $field.remove();

            // Add it to Available Fields
            $available_fields.append('<div class="lsd-search-field" id="lsd_search_available_' + device_key + '_' + key + '" data-key="' + key + '"><strong>' + title + '</strong></div>');
        }

        function field_visibility($btn)
        {
            const i = $btn.data('i');
            const key = $btn.data('key');

            const $field = $('#lsd_' + device_key + '_search_field_' + i + '_' + key);
            const $visibility = $('#lsd_' + device_key + '_' + i + '_filters_' + key + '_visibility');

            if ($field.hasClass('lsd-search-field-hidden'))
            {
                $field.removeClass('lsd-search-field-hidden');
                $visibility.val(1);

                $btn.find($('i')).removeClass('fa-eye-slash').addClass('fa-eye');
            }
            else
            {
                $field.addClass('lsd-search-field-hidden');
                $visibility.val(0);

                $btn.find($('i')).removeClass('fa-eye').addClass('fa-eye-slash');
            }
        }

        function field_title_visibility($btn)
        {
            const i = $btn.data('i');
            const key = $btn.data('key');

            const $field = $('#lsd_' + device_key + '_search_field_' + i + '_' + key);
            const $title_visibility = $('#lsd_' + device_key + '_' + i + '_filters_' + key + '_title_visibility');

            const $title_input = $field.find($('.lsd-search-field-param-title'));
            const $placeholder_input = $field.find($('.lsd-search-field-param-placeholder'));
            const title = $title_input.val();
            const placeholder = $placeholder_input.val();

            if ($field.hasClass('lsd-search-field-title-hidden'))
            {
                $field.removeClass('lsd-search-field-title-hidden');
                $title_visibility.val(1);
                $title_input.removeAttr('disabled');

                $btn.find($('i')).removeClass('fa-eye-slash').addClass('fa-eye');
            }
            else
            {
                $field.addClass('lsd-search-field-title-hidden');
                $title_visibility.val(0);

                $title_input.val('').attr('disabled', 'disabled');
                if (placeholder === '') $placeholder_input.val(title);

                $btn.find($('i')).removeClass('fa-eye').addClass('fa-eye-slash');
            }
        }

        function method_changed($method, options = {})
        {
            const $field = $method.closest('.lsd-search-field');
            const aiMethod = ($method.data('ai-method') || 'ai-search').toString();
            const fallbackMethod = ($method.data('ai-fallback') || 'text-input').toString();
            const hasAiProfiles = parseInt($method.data('has-ai-profiles'), 10) === 1;

            if (($method.val() || '').toString() === aiMethod && !hasAiProfiles)
            {
                const message = ($method.data('ai-warning') || '').toString();

                if (message && !options.initial)
                {
                    if (typeof window.listdom_notify === 'function') window.listdom_notify(message, 'lsd-warning');
                    else window.alert(message);
                }

                $method.val(fallbackMethod);
            }

            const method = ($method.val() || '').toString();

            // Hide All Dependant Fields
            $field.find('.lsd-search-method-dependant').hide();

            // Show Related Fields
            $field.find('.lsd-search-method-' + method).show();

            sync_button_default_inputs($field);
        }

        function sync_button_default_inputs($field)
        {
            const $single = $field.find('.lsd-search-buttons-single-default');
            const $multiple = $field.find('.lsd-search-buttons-multiple-default');
            if (!$single.length && !$multiple.length) return;

            const method = ($field.find('.lsd-search-method').val() || '').toString();
            if (method !== 'buttons')
            {
                $single.removeClass('lsd-util-hide');
                $multiple.removeClass('lsd-util-hide');
                return;
            }

            const isMultiple = parseInt($field.find('select[name$="[buttons_multiple]"]').val(), 10) === 1;

            if (isMultiple)
            {
                $single.addClass('lsd-util-hide').hide();
                $multiple.removeClass('lsd-util-hide').show();
            }
            else
            {
                $multiple.addClass('lsd-util-hide').hide();
                $single.removeClass('lsd-util-hide').show();
            }
        }

        function need_confirm($element)
        {
            $element.data('confirm', 1);
            $element.addClass('lsd-need-confirm');

            setTimeout(function ()
            {
                $element.data('confirm', 0);
                $element.removeClass('lsd-need-confirm');
            }, 10000);
        }
    };
}(jQuery));

// JS File
jQuery(document).ready(function ($)
{
    /**
     * Listdom Toggle
     */
    listdom_trigger_toggle();
    listdom_trigger_select();

    /**
     * CTA Controls
     */
    function listdomUpdateCtaEnable($toggle, triggered)
    {
        if (!$toggle || !$toggle.length) return;

        const $root = $toggle.closest('[data-lsd-cta-root]');
        if (!$root.length) return;

        const enabled = $toggle.is(':checked');
        const $settings = $root.find('[data-lsd-cta-settings]');
        if ($settings.length) $settings.toggleClass('lsd-util-hide', !enabled);

        const $modeInput = $root.find('[data-lsd-cta-mode]');
        if (!enabled)
        {
            if ($modeInput.length) $modeInput.val('disabled');

            const $customFields = $root.find('[data-lsd-cta-custom-fields]');
            if ($customFields.length) $customFields.addClass('lsd-util-hide');

            return;
        }

        const $modeToggle = $root.find('[data-lsd-cta-mode-toggle] input[type="checkbox"]');
        if ($modeToggle.length)
        {
            const $preference = $root.find('[data-lsd-cta-mode-preference]');
            if ($preference.length)
            {
                const preferred = $preference.val();
                if (preferred === 'custom') $modeToggle.prop('checked', false);
                else $modeToggle.prop('checked', true);
            }

            listdomUpdateCtaMode($modeToggle, triggered);
        }
        else if ($modeInput.length)
        {
            $modeInput.val('custom');
        }
    }

    function listdomUpdateCtaMode($toggle, triggered)
    {
        if (!$toggle || !$toggle.length) return;

        const $root = $toggle.closest('[data-lsd-cta-root]');
        if (!$root.length) return;

        const $modeInput = $root.find('[data-lsd-cta-mode]');
        const $preference = $root.find('[data-lsd-cta-mode-preference]');
        const $enableToggle = $root.find('[data-lsd-cta-enable-toggle] input[type="checkbox"]');
        const enabled = !$enableToggle.length || $enableToggle.is(':checked');

        const $customFields = $root.find('[data-lsd-cta-custom-fields]');

        if (!enabled)
        {
            if ($modeInput.length) $modeInput.val('disabled');
            if ($customFields.length) $customFields.addClass('lsd-util-hide');
            return;
        }

        const inherit = $toggle.is(':checked');
        const mode = inherit ? 'inherit' : 'custom';

        if ($modeInput.length) $modeInput.val(mode);
        if ($preference.length && mode !== 'disabled') $preference.val(mode);
        if ($customFields.length) $customFields.toggleClass('lsd-util-hide', inherit);
        if (mode === 'custom') listdomUpdateCtaTarget($root, false);

        return mode;
    }

    function listdomUpdateCtaTarget($root, triggered)
    {
        if (!$root || !$root.length) return;

        if (typeof triggered === 'undefined') triggered = false;

        const $target = $root.find('[data-lsd-cta-target]');
        if (!$target.length) return;

        const value = $target.val();
        const $fields = $root.find('[data-lsd-cta-target-field]').addClass('lsd-util-hide');

        if (value === 'custom')
        {
            $fields.filter('[data-lsd-cta-target-field="custom"]').removeClass('lsd-util-hide');
        }
        else if (value === 'popup')
        {
            const $popupField = $fields.filter('[data-lsd-cta-target-field="popup"]').removeClass('lsd-util-hide');
            if (triggered)
            {
                const $button = $popupField.find('[data-lsd-cta-open-modal]');
                if ($button.length) $button.trigger('click');
            }
        }
    }

    function listdomGetCtaStorage(editorId)
    {
        if (!editorId) return $();

        return $('[data-lsd-cta-storage="' + editorId + '"]');
    }

    function listdomGetCtaStorageValue(editorId)
    {
        const $storage = listdomGetCtaStorage(editorId);
        if (!$storage.length) return null;

        return $storage.val();
    }

    function listdomGetCtaEditorValue(editorId)
    {
        if (!editorId) return '';

        let value = '';

        if (typeof tinymce !== 'undefined')
        {
            const editor = tinymce.get(editorId);
            if (editor)
            {
                value = editor.getContent();
                if (!value) value = editor.getContent({format: 'raw'});
            }
        }

        if (!value)
        {
            const $textarea = $('#' + editorId);
            if ($textarea.length) value = $textarea.val();
        }

        return value;
    }

    function listdomSetCtaEditorValue(editorId, value)
    {
        if (!editorId) return;

        if (typeof tinymce !== 'undefined')
        {
            const editor = tinymce.get(editorId);
            if (editor) editor.setContent(value || '');
        }

        const $textarea = $('#' + editorId);
        if ($textarea.length) $textarea.val(value || '');
    }

    function listdomSyncCtaStorage(editorId)
    {
        if (!editorId) return;

        const $storage = listdomGetCtaStorage(editorId);
        if (!$storage.length) return;

        $storage.val(listdomGetCtaEditorValue(editorId));
    }

    function listdomInitCtaStorage(editorId)
    {
        if (!editorId) return;

        const $storage = listdomGetCtaStorage(editorId);
        if (!$storage.length || $storage.data('lsdCtaStorageBound')) return;

        $storage.data('lsdCtaStorageBound', true);

        listdomSetCtaEditorValue(editorId, $storage.val());

        const bindEditorEvents = function (editor)
        {
            if (!editor) return;

            editor.on('change', function ()
            {
                listdomSyncCtaStorage(editorId);
            });

            editor.on('keyup', function ()
            {
                listdomSyncCtaStorage(editorId);
            });
        };

        if (typeof tinymce !== 'undefined')
        {
            const editor = tinymce.get(editorId);
            if (editor) bindEditorEvents(editor);

            $(document).on('tinymce-editor-init.lsdCtaStorage', function (event, editor)
            {
                if (editor.id === editorId) bindEditorEvents(editor);
            });
        }

        const $textarea = $('#' + editorId);
        if ($textarea.length)
        {
            $textarea.on('input.lsdCtaStorage change.lsdCtaStorage', function ()
            {
                listdomSyncCtaStorage(editorId);
            });
        }
    }

    function listdomSyncAllCtaStorages()
    {
        $('[data-lsd-cta-storage]').each(function ()
        {
            const editorId = $(this).data('lsd-cta-storage');
            if (!editorId) return;

            listdomSyncCtaStorage(editorId);
        });
    }

    function listdomEnsureModalEditors($modal)
    {
        if (!$modal || !$modal.length) return;
        if (typeof wp === 'undefined' || !wp.editor) return;

        const preInit = window.tinyMCEPreInit || {};

        $modal.find('.wp-editor-wrap').each(function () {
            const $wrap = $(this);
            const $textarea = $wrap.find('textarea.wp-editor-area');
            const editorId = $textarea.attr('id');
            if (!editorId) return;

            if (typeof tinymce !== 'undefined' && tinymce.get(editorId)) tinymce.get(editorId).remove();

            if (typeof QTags !== 'undefined' && QTags.instances && QTags.instances[editorId]) delete QTags.instances[editorId];

            const $wrapParent = $wrap.parent();
            const storageValue = listdomGetCtaStorageValue(editorId);
            const content = storageValue !== null ? storageValue : $textarea.val();
            $wrap.remove();

            const $newTextarea = $('<textarea>', {
                id: editorId,
                class: 'wp-editor-area',
                text: content,
            });
            $wrapParent.append($newTextarea);

            const settings = {};
            settings.tinymce = $.extend(true, {}, preInit.mceInit[editorId] || preInit.mceInit['content'] || {});
            settings.quicktags = $.extend(true, {}, preInit.qtInit[editorId] || preInit.qtInit['content'] || {});

            const initEditor = function () {
                wp.editor.initialize(editorId, settings);
                setTimeout(function () {
                    const editor = tinymce.get(editorId);
                    if (editor) {
                        editor.show();
                        editor.focus();
                        window.wpActiveEditor = editorId;
                    }

                    listdomInitCtaStorage(editorId);
                    listdomSyncCtaStorage(editorId);
                }, 200);
            };

            if ($modal.is(':visible')) initEditor();
            else $modal.one('shown.bs.modal', initEditor);
        });
    }

    function listdomInitCta($root)
    {
        if (!$root || !$root.length) return;

        const $enableToggle = $root.find('[data-lsd-cta-enable-toggle] input[type="checkbox"]');
        if ($enableToggle.length)
        {
            listdomUpdateCtaEnable($enableToggle, false);
        }
        else
        {
            const $modeToggle = $root.find('[data-lsd-cta-mode-toggle] input[type="checkbox"]');
            if ($modeToggle.length) listdomUpdateCtaMode($modeToggle, false);
        }

        listdomUpdateCtaTarget($root, false);
    }

    $(document).on('change', '[data-lsd-cta-enable-toggle] input[type="checkbox"]', function ()
    {
        listdomUpdateCtaEnable($(this), true);
    });

    $(document).on('change', '[data-lsd-cta-mode-toggle] input[type="checkbox"]', function ()
    {
        listdomUpdateCtaMode($(this), true);
    });

    $(document).on('change', '[data-lsd-cta-target]', function ()
    {
        const $root = $(this).closest('[data-lsd-cta-root]');
        listdomUpdateCtaTarget($root, true);
    });

    $('[data-lsd-cta-root]').each(function ()
    {
        listdomInitCta($(this));
    });

    $(document).on('click', '[data-lsd-cta-open-modal]', function (e)
    {
        e.preventDefault();
        const target = $(this).data('lsd-cta-open-modal');
        if (!target || typeof ListdomModal === 'undefined') return;

        const $modal = ListdomModal.open('#' + target, {
            appendToBody: true,
            hideClass: 'lsd-util-hide',
        });
        if (!$modal.length) return;

        $modal.one('listdom:modal:opened', function ()
        {
            listdomEnsureModalEditors($(this));
        });
    });

    $(document).on('listdom:modal:closed', '.lsd-cta-modal', function ()
    {
        listdomSyncAllCtaStorages();
    });

    $(document).on('submit', 'form', function ()
    {
        listdomSyncAllCtaStorages();
    });

    /**
     * Listdom accordion system
     */
    $('.lsd-accordion-title').on('click', function (event)
    {
        let opened = false;
        if ($(this).hasClass('lsd-accordion-active')) opened = true;

        // Settings tabs keep their accordion state independent of other tabs.
        const $group = $(this).closest('[data-lsd-accordion-group]');
        const $titles = $group.length ? $group.find('.lsd-accordion-title') : $('.lsd-accordion-title').not('[data-lsd-accordion-group] .lsd-accordion-title');
        const $panels = $group.length ? $group.find('.lsd-accordion-panel') : $('.lsd-accordion-panel').not('[data-lsd-accordion-group] .lsd-accordion-panel');

        // Close All other accordions except parents
        $titles.not($(this).parents('.lsd-accordion-panel').prev('.lsd-accordion-title')).removeClass('lsd-accordion-active');
        $panels.not($(this).parents('.lsd-accordion-panel')).removeClass('lsd-accordion-open');
        $group.find('.lsd-accordion-title').attr('aria-expanded', 'false');
        $group.find('.lsd-accordion-panel').prop('hidden', true);

        // Don't open it again
        if (opened) return;

        // Active Class
        $(this).toggleClass('lsd-accordion-active');
        if ($group.length) $(this).attr('aria-expanded', 'true');

        // Panel
        const $panel = $(this).next();
        $panel.toggleClass('lsd-accordion-open');
        if ($group.length) $panel.prop('hidden', false);

        // Stop bubbling to parent accordions
        event.stopPropagation();
    });

    /**
     * Listdom Icon Picker
     */
    if (typeof $.fn.fontIconPicker !== 'undefined') $('.lsd-iconpicker').fontIconPicker(
        {
            emptyIcon: false,
            emptyIconValue: '',
            iconsPerPage: 16,
        });

    /**
     * Listdom Color Palette
     */
    $('.lsd-color-box').on('click', function ()
    {
        const $palette = $(this).parent();

        $palette.find('.lsd-color-box').removeClass('lsd-color-box-active');
        $(this).addClass('lsd-color-box-active');

        const color = $(this).data('color');
        $($palette.data('for')).wpColorPicker('color', color);
    });

    /**
     * Listdom Color Picker
     */
    if (typeof $.fn.wpColorPicker !== 'undefined') $('.lsd-colorpicker').wpColorPicker();

    /**
     * Cluster color visibility
     */
    const toggleClusterStyle = function ($style) {
        const provider = $style.closest('.lsd-skin-display-options').find('.lsd-map-provider-toggle').val();
        const classic = 'img/cluster1/m';
        const custom = 'cluster-color';
        let $options = $style.data('lsd-clustering-options');

        if (!$options)
        {
            $options = $style.children('option').clone();
            $style.data('lsd-clustering-options', $options);
        }

        if (provider === 'leaflet')
        {
            const value = $style.val();
            if (value !== classic && value !== custom) $style.data('lsd-google-clustering-style', value);

            $style.empty();
            $options.each(function () {
                if ([classic, custom].includes($(this).val())) $style.append($(this).clone());
            });
            $style.val(value === custom ? custom : classic);
        }
        else
        {
            const value = $style.val();
            $style.empty().append($options.clone());

            const googleStyle = $style.data('lsd-google-clustering-style') || value;
            if (googleStyle) $style.val(googleStyle);
        }
    };

    const toggleClusterColor = function ($style) {
        const $colorRow = $style.closest('.lsd-form-row').next('.lsd-form-row');
        if (!$colorRow.find('input[name*="[clustering_color]"]').length) return;

        $colorRow.addClass('lsd-clustering-color-option').css('margin-top', '12px').toggle($style.val() === 'cluster-color');
    };

    $('[id$="_clustering_images"]').each(function () {
        const $style = $(this);
        toggleClusterStyle($style);
        toggleClusterColor($style);
    }).on('change', function () {
        const $style = $(this);
        const provider = $style.closest('.lsd-skin-display-options').find('.lsd-map-provider-toggle').val();
        if (provider === 'googlemap') $style.removeData('lsd-google-clustering-style');

        toggleClusterStyle($style);
        toggleClusterColor($style);
    });

    /**
     * Listdom Flatpickr
     */
    if (typeof window.lsdInitFlatpickr === 'function') window.lsdInitFlatpickr(document);

    $(document).off('click.lsdBookableFlatpickr', '.lsd-add-bookable-button').on('click.lsdBookableFlatpickr', '.lsd-add-bookable-button', function ()
    {
        const target = $(this).data('for');
        if (!target) return;

        setTimeout(function ()
        {
            const $target = $(target);
            if ($target.length && typeof window.lsdInitFlatpickr === 'function') window.lsdInitFlatpickr($target);
        }, 0);
    });

    /**
     * Sortable System
     */
    const SortableStyleCopier =
    {
        blacklist: new Set([
            'position','top','right','bottom','left','inset',
            'transform','transform-origin','translate','rotate','scale',
            'z-index',
            'transition','transition-property','transition-duration','transition-delay','transition-timing-function',
            'animation','animation-name','animation-duration','animation-delay','animation-timing-function',
            'width','height','min-width','min-height','max-width','max-height',
            'pointer-events','cursor',
            'visibility','will-change',
        ]),

        copy(fromEl, toEl) {
            const cs = getComputedStyle(fromEl);

            for (let i = 0; i < cs.length; i++) {
                const prop = cs[i];
                if (this.blacklist.has(prop)) continue;

                toEl.style.setProperty(
                    prop,
                    cs.getPropertyValue(prop),
                    cs.getPropertyPriority(prop)
                );
            }
        },

        copyDeep($from, $to) {
            const fromNodes = $from.find('*').addBack().toArray();
            const toNodes   = $to.find('*').addBack().toArray();

            const len = Math.min(fromNodes.length, toNodes.length);
            for (let i = 0; i < len; i++) {
                this.copy(fromNodes[i], toNodes[i]);
            }
        }
    };

    $('.lsd-sortable').sortable({
        tolerance: 'pointer',
        appendTo: 'body',

        helper: function (_, $item) {
            const $helper = $item.clone(false);

            SortableStyleCopier.copyDeep($item, $helper);

            $helper.css({
                width: $item.outerWidth(),
                height: $item.outerHeight(),
                boxSizing: 'border-box'
            });

            return $helper;
        }
    });

    $(document).on('click', '.lsd-display-options-table-device-tabs li', function (e)
    {
        e.preventDefault();

        const $tab = $(this);
        const device = $tab.data('device');
        if (!device) return;

        const $wrapper = $tab.closest('.lsd-display-options-table-devices');

        $wrapper.find('.lsd-display-options-table-device-tabs li').removeClass('lsd-sub-tabs-active');
        $tab.addClass('lsd-sub-tabs-active');

        $wrapper.find('.lsd-display-options-table-device').addClass('lsd-util-hide');
        $wrapper.find('.lsd-display-options-table-device[data-device="' + device + '"]').removeClass('lsd-util-hide');
    });

    // Listdom Switcher
    $('.lsd-switch input[type=checkbox]').on('change', function ()
    {
        const $toggle = $(this).parent().find($('.lsd-toggle'));
        if ($toggle.data('triggered')) return;

        $toggle.trigger('click');
    });

    function lsdSyncSearchStickyOffsetVisibility()
    {
        const $position = $('#lsd_search_position');
        const $sticky = $('#lsd_search_sticky');
        const $stickyRow = $('.lsd-search-sticky-row');
        const $offsetRow = $('.lsd-search-sticky-offset-row');

        if (!$position.length || !$sticky.length || !$stickyRow.length || !$offsetRow.length) return;

        const position = $position.val();
        const isSidePosition = position === 'left' || position === 'right';
        const isStickyEnabled = $sticky.is(':checked');

        $stickyRow.toggleClass('lsd-util-hide', !isSidePosition);

        if (isSidePosition && isStickyEnabled) $offsetRow.removeClass('lsd-util-hide').show();
        else $offsetRow.addClass('lsd-util-hide').hide();
    }

    $(document).on('change', '#lsd_search_position, #lsd_search_sticky', lsdSyncSearchStickyOffsetVisibility);
    lsdSyncSearchStickyOffsetVisibility();

    // Portal-only packages do not expose listing settings.
    $('#lsd_portal_only').on('change', function ()
    {
        $('.lsd-package-listing-settings, #lsdaddsub_metabox_modules').toggleClass('lsd-util-hide', this.checked);
    }).trigger('change');

    /**
     * Attributes Menu
     */
    // Categories field
    $('#lsd_all_categories').on('change', function ()
    {
        if ($(this).is(':checked')) $('#lsd_categories_wp').addClass('lsd-util-hide');
        else $('#lsd_categories_wp').removeClass('lsd-util-hide');
    });

    $('#lsd_all_packages').on('change', function ()
    {
        if ($(this).is(':checked')) $('#lsd_packages_wp').addClass('lsd-util-hide');
        else $('#lsd_packages_wp').removeClass('lsd-util-hide');
    });

    // Type Dependent Fields
    $('#lsd_field_type').on('change', function ()
    {
        const type = $(this).val();

        // Hide All Fields
        $('.lsd-field-type-dependent').hide();

        // Show Dependent Fields
        $('.lsd-field-type-dependent.lsd-field-type-' + type).show();
    }).trigger('change');

    // Rich Editor
    $('#lsd_editor, #lsd_required').on('change', function ()
    {
        const value = $(this).is(':checked');
        const name = $(this).attr('name');

        if (value)
        {
            if (name === 'lsd_editor') $('#lsd_required').removeAttr('checked');
            else if (name === 'lsd_required') $('#lsd_editor').removeAttr('checked');
        }
    });

    /**
     * Single Listing Settings
     */
    // Enabling / Disabling Element
    $('.lsd-details-page-element-toggle-status strong').on('click', function ()
    {
        const key = $(this).parent().data('key');

        // Disabling the element
        if ($(this).hasClass('lsd-enabled'))
        {
            $(this).addClass('lsd-util-hide');
            $('#lsd_actions_' + key + ' .lsd-disabled').removeClass('lsd-util-hide');

            $('input[name="lsd[elements][' + key + '][enabled]"]').val('0');
            $('#lsd_element_' + key).addClass('lsd-element-disabled');
        }
        // Enabling the element
        else
        {
            $(this).addClass('lsd-util-hide');
            $('#lsd_actions_' + key + ' .lsd-enabled').removeClass('lsd-util-hide');

            $('input[name="lsd[elements][' + key + '][enabled]"]').val('1');
            $('#lsd_element_' + key).removeClass('lsd-element-disabled');
        }
    });

    // Details Page Style Switcher
    $('#lsd_details_page_style').on('change', function ()
    {
        const style = $(this).val();
        const $elements = $('ul.lsd-elements');
        const $builder_switcher = $('#lsd_dynamic_switcher');

        $('.lsd-style-dependency').addClass('lsd-util-hide');
        $('.lsd-style-dependency-' + style).removeClass('lsd-util-hide');

        // Disable Drag & Drop
        if (style !== 'style1')
        {
            $elements.removeClass('lsd-sortable');
            $elements.sortable('disable');
        }
        else
        {
            $elements.addClass('lsd-sortable');
            $elements.sortable('enable');
        }

        // Design Builder
        if (style === 'dynamic') $builder_switcher.removeClass('lsd-util-hide');
        else
        {
            $builder_switcher.find($('li[data-tab=config] a')).trigger('click');
            $builder_switcher.addClass('lsd-util-hide');
        }
    }).trigger('change');

    // Style 3 Elements
    $('.lsd-builder-column input[type=checkbox]').on('change', function ()
    {
        const $input = $(this);
        const $li = $input.parent();
        const key = $li.data('key');

        if ($input.is(':checked')) $li.removeClass('lsd-builder-element-disabled').addClass('lsd-builder-element-enabled');
        else $li.removeClass('lsd-builder-element-enabled').addClass('lsd-builder-element-disabled');

        // Map Element
        if (key === 'map' && $input.is(':checked'))
        {
            $(`.lsd-builder-column li[data-key=${key}] input[type=checkbox]`).each(function (i, e)
            {
                if ($input.prop('id') !== $(e).prop('id'))
                {
                    $(e).prop('checked', false).trigger('change');
                }
            });
        }
    });

    // Map Provider Switcher
    $('.lsd-map-provider-toggle').on('change', function ()
    {
        const parent = $(this).data('parent');
        const provider = $(this).val();

        $(parent + ' .lsd-map-provider-dependency').hide();
        $(parent + ' .lsd-map-provider-dependency-' + provider).show();
        $(parent + ' [id$="_clustering_images"]').each(function () {
            const $style = $(this);
            toggleClusterStyle($style);
            toggleClusterColor($style);
        });
    }).trigger('change');

    $('.lsd-default-view-toggle').on('change', function ()
    {
        const parent = $(this).data('parent');
        const provider = $(this).val();

        $(parent + ' .lsd-default-view-dependency').hide();
        $(parent + ' .lsd-default-view-dependency-' + provider).show();
    }).trigger('change');

    function lsdUpdateStyleAwareSelect($select, style)
    {
        if (!$select || !$select.length) return;

        let optionsMap = $select.data('styleOptionsMap');

        if (!optionsMap)
        {
            const rawOptions = $select.attr('data-style-options');
            if (!rawOptions) return;

            try
            {
                optionsMap = JSON.parse(rawOptions);
            }
            catch (err)
            {
                optionsMap = null;
            }

            if (!optionsMap || typeof optionsMap !== 'object') return;

            $select.data('styleOptionsMap', optionsMap);
        }

        const mapKeys = Object.keys(optionsMap);
        if (!mapKeys.length) return;

        let activeStyle = style;
        if (!activeStyle || typeof optionsMap[activeStyle] === 'undefined')
        {
            const declaredActive = $select.attr('data-style-options-active');
            if (declaredActive && typeof optionsMap[declaredActive] !== 'undefined') activeStyle = declaredActive;
            else if (typeof optionsMap.default !== 'undefined') activeStyle = 'default';
            else activeStyle = mapKeys[0];
        }

        const optionSet = optionsMap[activeStyle];
        if (!optionSet || typeof optionSet !== 'object') return;

        const previousValue = $select.val();
        const nativeSelect = $select.get(0);
        if (!nativeSelect) return;

        const optionKeys = Object.keys(optionSet);
        if (!optionKeys.length) return;

        nativeSelect.options.length = 0;

        optionKeys.forEach((value) =>
        {
            const option = document.createElement('option');
            option.value = value;
            option.textContent = optionSet[value];
            nativeSelect.appendChild(option);
        });

        let nextValue = previousValue;
        if (!Object.prototype.hasOwnProperty.call(optionSet, nextValue))
        {
            nextValue = optionKeys[0];
        }

        const valueChanged = nextValue !== previousValue;

        if (typeof nextValue !== 'undefined' && nextValue !== null) $select.val(nextValue);

        $select.attr('data-style-options-active', activeStyle);

        if (valueChanged) $select.trigger('change');
    }

    function lsdUpdateStyleAwareSelects(selector, style)
    {
        if (!selector) return;

        $(selector + ' select[data-style-options]').each(function ()
        {
            lsdUpdateStyleAwareSelect($(this), style);
        });
    }

    $('.lsd-display-options-style-toggle').on('change', function ()
    {
        const style = $(this).val();
        const parentData = $(this).data('parent');
        let parents = [];

        if (Array.isArray(parentData)) parents = parentData;
        else if (typeof parentData === 'string') parents = parentData.split(',');
        else if (parentData) parents = [parentData];

        if (!parents.length)
        {
            const $closest = $(this).closest('.lsd-skin-display-options');
            if ($closest.length) parents = ['#' + $closest.attr('id')];
        }

        parents
        .map((selector) => (selector || '').toString().trim())
        .filter(Boolean)
        .forEach((selector) =>
        {
            $(selector + ' .lsd-display-options-style-dependency').hide();
            $(selector + ' .lsd-display-options-style-dependency-' + style).show();

            $(selector + ' .lsd-display-options-style-not-for').show();
            $(selector + ' .lsd-display-options-style-not-for-' + style).hide();

            // Custom Style
            if (!isNaN(style))
            {
                $(selector + ' .lsd-display-options-style-dependency-custom').show();
                $(selector + ' .lsd-display-options-style-not-for-custom').hide();
            }

            lsdUpdateStyleAwareSelects(selector, style);
        });
    }).trigger('change');

    $('.lsd-gallery-element-style-toggle').on('change', function ()
    {
        const parent = $(this).data('parent');
        const style = $(this).val();

        $(parent + ' .lsd-gallery-element-style-dependency').hide();
        $(parent + ' .lsd-gallery-element-style-dependency-' + style).show();

        $(parent + ' .lsd-gallery-element-style-not-for').show();
        $(parent + ' .lsd-gallery-element-style-not-for-' + style).hide();

        // Custom Style
        if (!isNaN(style))
        {
            $(parent + ' .lsd-gallery-element-style-dependency-custom').show();
            $(parent + ' .lsd-gallery-element-style-not-for-custom').hide();
        }
    }).trigger('change');

    $('.lsd-do-listing-link').on('change', function ()
    {
        const $parent = $(this).parent().parent().parent();
        const method = $(this).val();

        $parent.find($('.lsd-do-listing-link-dependent')).addClass('lsd-util-hide');
        $parent.find($('.lsd-do-listing-link-dependent-' + method)).removeClass('lsd-util-hide');
    }).trigger('change');

    /**
     * Add/Edit Shortcode
     */
    const $shortcodeSkinSelector = $('#lsd_display_options_skin');
    const $shortcodeForm = $('#post');
    const $builderStyleMessage = $('#lsd_display_options_builder_message_elements');

    function lsdToggleSkinFormFields(activeSkin)
    {
        if (!$shortcodeSkinSelector.length || !activeSkin) return;

        $('.lsd-skin-content, .lsd-skin-display-options').each(function ()
        {
            const $container = $(this);
            const containerSkin = $container.data('skin') || ($container.attr('id') || '').replace(/^lsd_skin_display_options_(?:map_|layout_)?/, '');

            if (!containerSkin) return;

            const enabled = containerSkin === activeSkin;
            $container.find('input, select, textarea').prop('disabled', !enabled);
        });
    }

    function lsdIsCustomBuilderStyle(style)
    {
        return /^tb_\d+$/.test(String(style || '')) || (!isNaN(parseFloat(style)) && isFinite(style));
    }

    function lsdToggleBuilderStyleState(skin)
    {
        if (!$shortcodeSkinSelector.length || !skin)
        {
            $builderStyleMessage.addClass('lsd-util-hide');
            return;
        }

        const $styleSelector = $('#lsd_display_options_skin_' + skin + '_style');
        const $elementsContainer = $('#lsd_skin_display_options_' + skin);

        if (!$styleSelector.length || skin === 'singlemap')
        {
            $builderStyleMessage.addClass('lsd-util-hide');
            return;
        }

        const isCustomStyle = lsdIsCustomBuilderStyle($styleSelector.val());

        $builderStyleMessage.toggleClass('lsd-util-hide', !isCustomStyle);

        $elementsContainer.find('.lsd-form-row-style-needed').each(function ()
        {
            const $section = $(this);
            const $wrapper = $section.parent('.lsd-settings-fields-wrapper');

            $section.toggleClass('lsd-util-hide', isCustomStyle);
            if ($wrapper.length) $wrapper.toggleClass('lsd-util-hide', isCustomStyle);
        });
    }

    function lsdUpdateListingLinkOptions(skin)
    {
        if (!skin) return;

        const $listingLink = $('#lsd_display_options_skin_' + skin + '_listing_link');
        if (!$listingLink.length) return;

        const mapOptionLabel = $listingLink.data('lsdMapOptionLabel') || 'Show on the map';
        const $mapProvider = $('#lsd_display_options_skin_' + skin + '_map_provider');
        const unsupportedSkins = ['side', 'table', 'masonry', 'carousel', 'cover', 'slider'];
        const mapSupported = unsupportedSkins.indexOf(skin) === -1 && $mapProvider.length && $mapProvider.val() && $mapProvider.val() !== '0';
        const hasMapOption = $listingLink.find('option[value="map"]').length > 0;

        if (mapSupported && !hasMapOption)
        {
            const $insertBefore = $listingLink.find('option[value="lightbox"]').first();
            const $option = $('<option></option>').val('map').text(mapOptionLabel);

            if ($insertBefore.length) $option.insertBefore($insertBefore);
            else $listingLink.append($option);
        }
        else if (!mapSupported && hasMapOption)
        {
            if ($listingLink.val() === 'map') $listingLink.val('normal');
            $listingLink.find('option[value="map"]').remove();
        }

        $listingLink.trigger('change');
    }

    // Skin Changer
    $shortcodeSkinSelector.on('change', function ()
    {
        const skin = $(this).val();

        $('.lsd-skin-display-options').hide();
        $('#lsd_skin_display_options_' + skin).show();
        $('#lsd_skin_display_options_map_' + skin).show();
        $('#lsd_skin_display_options_layout_' + skin).show();

        // Toggle Map Options
        const $map_options_tab = $('.lsd-display-options-map-tab');
        if (skin === 'side' || skin === 'table' || skin === 'masonry' || skin === 'carousel' || skin === 'cover' || skin === 'slider') $map_options_tab.hide();
        else $map_options_tab.show();

        // Toggle Search Options
        const $search_options = $('#lsd_metabox_search');
        const $search_options_tab = $('.lsd-display-options-search-tab');

        if (skin === 'carousel' || skin === 'slider' || skin === 'cover')
        {
            $search_options.hide();
            $search_options_tab.hide();
        }
        else
        {
            $search_options.show();
            $search_options_tab.show();
        }

        // Toggle Filter & Default Sort Options
        const $filter_options = $('#lsd_metabox_filter_options');
        const $filter_options_tab = $('.lsd-display-options-filter-options-tab');
        const $default_sort_options = $('#lsd_metabox_default_sort');
        const $default_sort_options_tab = $('.lsd-display-options-sort-tab');

        if (skin === 'cover')
        {
            $filter_options.hide();
            $filter_options_tab.hide();
            $default_sort_options.hide();
            $default_sort_options_tab.hide();
        }
        else
        {
            $filter_options.show();
            $filter_options_tab.show();
            $default_sort_options.show();
            $default_sort_options_tab.show();
        }

        const $elements_options_tab = $('.lsd-display-options-elements-tab');

        // Builder Message for singlemap skin
        if (skin === 'singlemap')
        {
            $('.lsd-display-options-builder-skin').addClass('lsd-util-hide');
            $elements_options_tab.hide();
        }
        else $elements_options_tab.show();

        // Toggle Sort Options
        const $sort_options = $('#lsd_metabox_sort_options');
        const $sort_options_tab = $('#lsd_metabox_sort_options_tab');

        if (skin === 'singlemap' || skin === 'masonry' || skin === 'carousel' || skin === 'slider' || skin === 'cover')
        {
            $sort_options.hide();
            $sort_options_tab.hide();
        }
        else
        {
            $sort_options.show();
            $sort_options_tab.show();
        }

        // Toggle Map Control Options
        $('#lsd_display_options_skin_list_map_provider,#lsd_display_options_skin_grid_map_provider,#lsd_display_options_skin_accordion_map_provider,#lsd_display_options_skin_mosaic_map_provider,#lsd_display_options_skin_timeline_map_provider,#lsd_display_options_skin_listgrid_map_provider,#lsd_display_options_skin_halfmap_map_provider,#lsd_display_options_skin_singlemap_map_provider,#lsd_display_options_skin_gallery_map_provider').trigger('change');

        lsdUpdateListingLinkOptions(skin);

        // Toggle Style Change
        $('.lsd-display-options-style-selector').trigger('change');

        lsdToggleBuilderStyleState(skin);

        lsdToggleSkinFormFields(skin);
    }).trigger('change');

    if ($shortcodeForm.length && $shortcodeSkinSelector.length)
    {
        $shortcodeForm.on('submit', function ()
        {
            lsdToggleSkinFormFields($shortcodeSkinSelector.val());
        });
    }

    $(document).on('click', '.lsd-copy', function ()
    {
        const $button = $(this);
        const target = $button.data('target');
        const $target = $('#' + target);
        const $targetEl = $target.length
            ? $target
            : $('.' + target);
        const buttonHTML = $button.html();
        const copiedText = $button.data('copied');
        const copyData = $targetEl.data('lsd-copy');
        const textToCopy = (typeof copyData !== 'undefined' ? copyData : $targetEl.text()).trim();

        const showCopiedText = () =>
        {
            $button.text(copiedText);
            setTimeout(() => $button.html(buttonHTML), 6000);
        };

        const fallbackCopy = (text) =>
        {
            const scrollX = window.scrollX;
            const scrollY = window.scrollY;

            const $textarea = $('<textarea>')
            .val(text)
            .css({
                position: 'fixed',
                top: '0',
                left: '0',
                width: '1px',
                height: '1px',
                opacity: '0',
                zIndex: '-1'
            })
            .appendTo('body');

            $textarea[0].focus();
            $textarea[0].select();

            try
            {
                const successful = document.execCommand('copy');
                if (successful) showCopiedText();
            } catch (err) {}

            $textarea.remove();

            // Restore scroll position
            window.scrollTo(scrollX, scrollY);
        };

        if (navigator.clipboard && navigator.clipboard.writeText)
        {
            navigator.clipboard.writeText(textToCopy)
            .then(showCopiedText)
            .catch(() => fallbackCopy(textToCopy));
        } else fallbackCopy(textToCopy);
    });

    // Google Maps Status Changer
    $('#lsd_display_options_skin_list_map_provider,#lsd_display_options_skin_accordion_map_provider,#lsd_display_options_skin_mosaic_map_provider,#lsd_display_options_skin_timeline_map_provider,#lsd_display_options_skin_grid_map_provider,#lsd_display_options_skin_listgrid_map_provider,#lsd_display_options_skin_halfmap_map_provider,#lsd_display_options_skin_singlemap_map_provider,#lsd_display_options_skin_gallery_map_provider').on('change', function ()
    {
        const skin = $('#lsd_display_options_skin').val();
        const map_provider = $('#lsd_display_options_skin_' + skin + '_map_provider').val();

        // Map Options
        const $map_control_options = $('#lsd_metabox_map_controls');
        const $map_control_tab = $('.lsd-metabox-map-controls-tab');
        const $map_options = $('.lsd_display_options_skin_' + skin + '_map_options');

        if (typeof map_provider === 'undefined' || map_provider === '0')
        {
            $map_options.addClass('lsd-util-hide');
            $map_control_options.hide();
            $map_control_tab.hide();
        }
        else if (map_provider === 'leaflet')
        {
            $map_options.removeClass('lsd-util-hide');
            $map_control_options.hide();
            $map_control_tab.hide();
        }
        else
        {
            $map_options.removeClass('lsd-util-hide');
            $map_control_options.show();
            $map_control_tab.show();
        }

        lsdUpdateListingLinkOptions(skin);
    }).trigger('change');

    // Style Changer
    $('.lsd-display-options-style-selector').on('change', function ()
    {
        lsdToggleBuilderStyleState($shortcodeSkinSelector.val());
    }).trigger('change');

    // Default Sort Option
    $('#lsd_sort_options_orderby').on('change', function ()
    {
        const value = $(this).val();
        const $input = $('#lsd-sort-options-' + value).find('input');
        const disabled = $input.filter(':disabled').length > 0;

        if (disabled) $('.lsd-sort-option-toggle[data-key="' + value + '"]').trigger('click');
    });

    // Enabling / Disabling Sort Option
    $('.lsd-sort-option-toggle').on('click', function ()
    {
        const key = $(this).data('key');
        const $input = $('#lsd-sort-options-' + key + '-status');
        const $row = $('#lsd-sort-options-' + key);

        const current_status = $input.val();
        if (parseInt(current_status) === 1) // Make it Disable
        {
            $input.val(0);
            $row.find('input[type=text], select').attr('disabled', 'disabled');

            // Toggle Icon
            $(this).find('i').removeClass('fa-check-circle').addClass('fa-minus-circle');

            $row.addClass('lsd-metabox-sort-option-disable');
        }
        else // Make it Enable
        {
            $input.val(1);
            $row.find('input[type=text], select').removeAttr('disabled');

            // Toggle Icon
            $(this).find('i').removeClass('fa-minus-circle').addClass('fa-check-circle');

            $row.removeClass('lsd-metabox-sort-option-disable');
        }
    });

    /**
     * Add / Edit Notifications
     */
    // Hook Listener
    $('#lsd_notification_content_hook').on('change', function ()
    {
        const hook = $(this).val();

        // Hide All Placeholders
        $('.lsd-placeholder-item').hide();

        // Show Hook Placeholders
        $('.lsd-placeholder-' + hook).show();

        // Show General Placeholders
        $('.lsd-placeholder-general').show();
    }).trigger('change');

    // Franchise Options
    $('#lsd_addons_franchise_category').on('change', function ()
    {
        const category = $(this).val();
        const $wrapper = $('.lsd-franchise-certain-category');

        if (category) $wrapper.removeClass('lsd-util-hide');
        else $wrapper.addClass('lsd-util-hide');
    });

    // Tab Switcher
    $('.lsd-tab-switcher li').on('click', function (e)
    {
        const $tab = $(this);
        const $tabs = $tab.parent();
        const content = $tabs.data('for');

        if (!content) return;

        e.preventDefault();

        const $contents = $(content);

        $tabs.find($('li')).removeClass('lsd-sub-tabs-active');
        $tab.addClass('lsd-sub-tabs-active');

        const target = $tab.data('tab');

        $contents.removeClass('lsd-tab-switcher-content-active');
        $(`#lsd-tab-switcher-${target}-content`).addClass('lsd-tab-switcher-content-active');

        if ($tabs.hasClass('lsd-user-tabs'))
        {
            const url = new URL(window.location);
            url.searchParams.set('tab', 'auth');
            url.searchParams.set('subtab', $tabs.closest('[data-user-tab]').data('user-tab'));
            url.searchParams.set('section', $tab.data('user-section'));
            history.replaceState(null, '', url);
        }
    });

    // Skin Switcher
    $('.lsd-skin-style-options').on('click', '.lsd-skin-style-option', function ()
    {
        const $skin = $(this);
        const skin = $skin.data('skin');

        $('#lsd_display_options_skin').val(skin).trigger('change');

        $('.lsd-skin-style-option').removeClass('selected');
        $skin.addClass('selected');

        $('.lsd-skin-content').addClass('lsd-util-hide');

        // Show the content for selected skin
        $(`.lsd-skin-content[data-skin="${skin}"]`).removeClass('lsd-util-hide');
    });

    const selectedSkin = $('#lsd_display_options_skin').val();

    if (!selectedSkin)
    {
        const $listgridSkin = $('.lsd-skin-style-option[data-skin="listgrid"]');
        if ($listgridSkin.length) $listgridSkin.trigger('click');
    }

    /**
     * Listdom Additional Dashboard Menus
     */
    function dashboardEditorSettings(id)
    {
        const init = window.tinyMCEPreInit;
        const source = init.mceInit[id] || init.qtInit[id] ? id : 'lsd_menu___lsd_menu_id___content';
        const settings = {
            tinymce: init.mceInit[source] ? $.extend({}, init.mceInit[source]) : false,
            quicktags: init.qtInit[source] ? $.extend({}, init.qtInit[source]) : false,
            mediaButtons: true
        };
        if (settings.tinymce && settings.tinymce.body_class)
        {
            settings.tinymce.body_class = settings.tinymce.body_class.replace(source, id);
        }
        return settings;
    }

    function saveDashboardEditors($scope, remove = false)
    {
        $scope.find('.lsd-dashboard-menu-editor').each(function ()
        {
            const editor = typeof tinymce !== 'undefined' ? tinymce.get(this.id) : null;
            const $wrap = $(this).closest('.wp-editor-wrap');
            // Code mode already holds the latest content in the textarea.
            if (editor && !editor.isHidden()) editor.save();
            if (remove && $wrap.length && dashboardEditorSettings(this.id).tinymce)
            {
                $(this).data('editor-mode', $wrap.hasClass('html-active') ? 'html' : 'tinymce');
                wp.editor.remove(this.id);
            }
        });
    }

    function openDashboardEditors($scope)
    {
        if (!window.wp || !wp.editor || !wp.editor.initialize || !window.tinyMCEPreInit) return;
        $scope.find('.lsd-dashboard-menu-content:visible .lsd-dashboard-menu-editor').each(function ()
        {
            if (typeof tinymce !== 'undefined' && tinymce.get(this.id)) return;
            const settings = dashboardEditorSettings(this.id);
            const $wrap = $(this).closest('.wp-editor-wrap');
            const mode = $(this).data('editor-mode') || ($wrap.hasClass('html-active') ? 'html' : 'tinymce');

            // Keep the native Quicktags-only markup for users without rich editing.
            if (!settings.tinymce)
            {
                if (window.quicktags && !QTags.getInstance(this.id)) quicktags($.extend({}, settings.quicktags, {id: this.id}));
                return;
            }

            if ($wrap.length) wp.editor.remove(this.id);
            const initialized = settings.tinymce.init_instance_callback;
            settings.tinymce.init_instance_callback = function (editor)
            {
                if (typeof initialized === 'function') initialized(editor);
                if (mode === 'html') switchEditors.go(editor.id, 'html');
            };
            wp.editor.initialize(this.id, settings);
        });
    }

    $('.lsd-settings-dashboard-menus').not('.lsd-security-sections').sortable({
        items: '> .lsd-dashboard-menu-item',
        cancel: '.lsd-dashboard-menu-content',
        tolerance: 'pointer',
        appendTo: 'body',
        helper: function (_, $item)
        {
            saveDashboardEditors($item, true);
            const $helper = $item.clone(false).addClass('lsd-sort-helper');
            $helper.find('[id]').removeAttr('id');
            return $helper.css({width: $item.outerWidth(), boxSizing: 'border-box'});
        },
        start: function (e, ui)
        {
            ui.helper.css({height: ui.item.outerHeight(), zIndex: 999999});
        },
        stop: function (e, ui)
        {
            openDashboardEditors(ui.item);
        }
    });

    $('#lsd_settings_form').on('lsd:save-dashboard-editors', function ()
    {
        saveDashboardEditors($(this));
    });

    let customMenuIndex = 0;
    $('body').on('click', '.lsd-custom-menu-btn', function ()
    {
        const template = document.getElementById('lsd-dashboard-menu-custom-template');
        const id = 'new_' + Date.now() + '_' + customMenuIndex++;
        const $item = $(template.innerHTML.replace(/__lsd_menu_id__/g, id).trim());
        $('.lsd-settings-dashboard-menus').not('.lsd-security-sections').append($item);
        $item.find('.custom-menu-slug').val('');
        if ($.fn.fontIconPicker) $item.find('select.lsd-iconpicker').fontIconPicker({emptyIcon: false, emptyIconValue: '', iconsPerPage: 16});
        openDashboardEditors($item);
    });

    $(document).on('input', '.lsd-custom-menu-list input[data-field="slug"]', function ()
    {
        const $slugInput = $(this);
        const $thisList = $slugInput.closest('.lsd-custom-menu-list');
        const $inputHiddenMenu = $thisList.find('.custom-menu-slug');
        const $thisListContent = $slugInput.closest('.lsd-custom-menu-content');

        const $inputField  = $thisListContent.find('input[data-field]');
        const $iconField   = $thisListContent.find('select.lsd-iconpicker');
        const $selectField = $thisListContent.find('select[data-field]').not('.lsd-iconpicker');
        const $textField   = $thisListContent.find('textarea');

        const slugValue = $slugInput.val();

        const slugValueSanitize = slugValue
            .toLowerCase()
            .replace(/[^a-z0-9\s-]/g, '')
            .replace(/\s+/g, '-')
            .replace(/-+/g, '-')
            .replace(/^-+|-+$/g, '');

        $inputHiddenMenu.val(slugValueSanitize);

        $inputField.each(function ()
        {
            const $field = $(this);
            const fieldName = $field.data('field');
            const suffix = fieldName === 'roles' ? '[]' : '';
            $field.attr('name', `lsd[dashboard_menu_custom][${slugValueSanitize}][${fieldName}]${suffix}`);
        });

        // For login_status select (and other selects with data-field)
        $selectField.each(function ()
        {
            const $field = $(this);
            const fieldName = $field.data('field');
            $field.attr('name', `lsd[dashboard_menu_custom][${slugValueSanitize}][${fieldName}]`);
        });

        $iconField.each(function ()
        {
            const $field = $(this);
            $field.attr('name', `lsd[dashboard_menu_custom][${slugValueSanitize}][icon]`);
        });

        $textField.each(function ()
        {
            const $field = $(this);
            $field.attr('name', `lsd[dashboard_menu_custom][${slugValueSanitize}][content]`);
        });

        $slugInput.val(slugValueSanitize);
        $inputHiddenMenu.val(slugValueSanitize);
    });

    $(document).on('input', '.lsd-custom-menu-list input[data-field="label"]', function ()
    {
        const $thisList = $(this).closest('.lsd-custom-menu-list');
        $thisList.find('.lsd-custom-menu-label').text($(this).val());
    });

    $(document).on('input', 'input[name^="lsd[dashboard_menu_builtin]"][name$="[label]"]', function ()
    {
        const $input = $(this);
        const $item = $input.closest('.lsd-dashboard-menu-item');
        const $label = $item.find('p > span > span').first();

        $label.text($input.val());
    });

    $(document).on('change', '.lsd-custom-menu-list select.lsd-iconpicker', function ()
    {
        const $select = $(this);
        const $thisList = $select.closest('.lsd-custom-menu-list');
        const $icon = $thisList.find('.lsd-custom-menu-icon');
        const iconClass = $select.val() || '';

        $icon.attr('class', 'lsd-icon lsd-custom-menu-icon ' + iconClass);
    });

    $(document).on('change', 'select.lsd-iconpicker[name^="lsd[dashboard_menu_builtin]"][name$="[icon]"]', function ()
    {
        const $select = $(this);
        const $item = $select.closest('.lsd-dashboard-menu-item');
        const $icon = $item.find('p > span > i.lsd-icon').first();
        const iconClass = $select.val() || '';

        $icon.attr('class', 'lsd-icon ' + iconClass);
    });

    $(document).on('blur', '.lsd-custom-menu-list input[data-field="label"]', function ()
    {
        const $labelInput = $(this);
        const $thisList = $labelInput.closest('.lsd-custom-menu-list');
        const $slugInput = $thisList.find('input[data-field="slug"]');

        if ($slugInput.val().trim() === '')
        {
            const labelValue = $labelInput.val().trim();
            const slugValue = labelValue.toLowerCase().replace(/\s+/g, '-');
            $slugInput.val(slugValue).trigger('input');
        }
    });

    $(document).on('click', '.lsd-dashboard-menu-toggle', function (event)
    {
        event.preventDefault();

        const $toggle = $(this);
        const $item = $toggle.closest('.lsd-dashboard-menu-item');
        if ($item.closest('.lsd-security-sections').length) return;
        const $status = $item.find('.lsd-dashboard-menu-status').first();

        if (!$status.length) return;

        const enabled = parseInt($status.val(), 10) === 1;
        if (enabled)
        {
            $status.val(0);
            $toggle.find('i').removeClass('fa-check-circle').addClass('fa-minus-circle');
            $toggle.attr('aria-pressed', 'false');
            $item.addClass('lsd-dashboard-menu-item-disabled');
        }
        else
        {
            $status.val(1);
            $toggle.find('i').removeClass('fa-minus-circle').addClass('fa-check-circle');
            $toggle.attr('aria-pressed', 'true');
            $item.removeClass('lsd-dashboard-menu-item-disabled');
        }
        $status.trigger('change');
    });

    $(document).on('click', '.lsd-custom-menu-list .fa-trash', function ()
    {
        const $item = $(this).closest('.lsd-custom-menu-list');
        saveDashboardEditors($item, true);
        $item.remove();
    });

    $(document).on('click', '.lsd-dashboard-menu-item .lsd-dashboard-menu-chevron', function ()
    {
        const $chevron = $(this);
        const $thisListContent = $chevron.closest('.lsd-dashboard-menu-item').find('.lsd-dashboard-menu-content');
        if ($thisListContent.hasClass('lsd-util-hide'))
        {
            $thisListContent.removeClass('lsd-util-hide').show();
            openDashboardEditors($chevron.closest('.lsd-dashboard-menu-item'));
            $chevron.removeClass('fa-chevron-down').addClass('fa-chevron-up');
        }
        else
        {
            saveDashboardEditors($chevron.closest('.lsd-dashboard-menu-item'), true);
            $thisListContent.addClass('lsd-util-hide').hide();
            $chevron.removeClass('fa-chevron-up').addClass('fa-chevron-down');
        }
    });

    /**
     * Listdom Style Category Change
     */
    const $detail_type_select = $('#lsd_details_page_detail_type');
    const $style_select = $('#lsd_details_page_style');

    const original_options = $style_select.find('option').map(function ()
    {
        return {
            value: $(this).val().trim(),
            text: $(this).text()
        };
    }).get();

    function filterOptions(type)
    {
        return original_options.filter(option =>
        {
            if (type === 'premade') return option.value.includes('style');
            if (type === 'dynamic') return option.value === 'dynamic';
            if (type === 'elementor') return !isNaN(option.value);
            if (type === 'template_builder') return option.value.startsWith('tb_');
            return true;
        });
    }

    function updateStyleOptions(filtered_options)
    {
        const current = $style_select.val();

        $style_select.empty();
        if (filtered_options.length === 0)
        {
            $style_select.append($('<option></option>').attr('value', '').text('No Style exists'));
        }
        else
        {
            filtered_options.forEach(option =>
            {
                $style_select.append($('<option></option>').attr('value', option.value).text(option.text));
            });

            if ($style_select.find(`option[value="${current}"]`).length)
            {
                $style_select.val(current);
            }
        }

        $style_select.trigger('change');
    }

    $detail_type_select.change(function ()
    {
        const type = $(this).val();
        const filtered_options = filterOptions(type);
        updateStyleOptions(filtered_options);
    });

    $detail_type_select.trigger('change');

    /**
     * Listing Quick Edit
     */
    if (typeof inlineEditPost !== 'undefined')
    {
        const wp_inline_edit_function = inlineEditPost.edit;
        inlineEditPost.edit = function (post_id)
        {
            wp_inline_edit_function.apply(this, arguments);

            if (typeof (post_id) === 'object') post_id = parseInt(this.getId(post_id));

            const edit_row = $('#edit-' + post_id)
            const post_row = $('#post-' + post_id)
            const value = $('.column-style', post_row).text()

            $('#lsd_displ_style', edit_row).val(value);
        }
    }

    if (typeof $.fn.select2 !== 'undefined')
    {
        jQuery('#lsd_metabox_filter_options select').select2(
        {
            allowClear: true
        });
    }

    jQuery('#lsd_display_options_skin_mosaic_limit').on('blur', function ()
    {
        let $input = jQuery(this);
        let val = parseInt($input.val(), 10);
        let original = parseInt($input.prop('defaultValue'), 10) || 12;

        if (isNaN(val) || val % 2 !== 0)
        {
            $input.val(original);
        }
    });

    jQuery('.post-type-listdom-listing #post').on('submit', function (e)
    {
        let isValid = true;

        // Validate required checkbox groups
        $('.lsd-attribute-checkbox[data-required="1"]:visible').each(function ()
        {
            const $group = $(this);
            const $checkboxes = $group.find('input[type="checkbox"]');
            const isChecked = $checkboxes.is(':checked');
            const requiredMessage = $group.data('required-message');

            if (!isChecked)
            {
                isValid = false;

                $group.addClass('lsd-checkbox-error');

                if ($group.find('.lsd-checkbox-error-msg').length === 0)
                {
                    $group.append('<div class="lsd-checkbox-error-msg lsd-alert lsd-error">' + requiredMessage + '</div>');
                }
            }
            else
            {
                $group.removeClass('lsd-checkbox-error');
                $group.find('.lsd-checkbox-error-msg').remove();
            }
        });

        // Validate required radio groups if browser validation is disabled
        $('.lsd-attribute-radio[data-required="1"]:visible').each(function ()
        {
            const $group = $(this);
            const $radios = $group.find('input[type="radio"]');
            const isSelected = $radios.is(':checked');
            const requiredMessage = $group.data('required-message') || 'Please select at least one option.';

            if (!isSelected)
            {
                isValid = false;

                $group.addClass('lsd-checkbox-error');

                if ($group.find('.lsd-checkbox-error-msg').length === 0)
                {
                    $group.append('<div class="lsd-checkbox-error-msg lsd-alert lsd-error">' + requiredMessage + '</div>');
                }
            }
            else
            {
                $group.removeClass('lsd-checkbox-error');
                $group.find('.lsd-checkbox-error-msg').remove();
            }
        });

        // Validate required image fields
        $('.lsd-attribute-image[data-required="1"]:visible').each(function ()
        {
            const $this = $(this);
            const $input = $(this).find('input[type=hidden]');
            const value = $input.val();
            const requiredMessage = $this.data('required-message');
            const $placeholder = $('#' + $input.attr('id') + '_img');

            if (!value)
            {
                isValid = false;
                $placeholder.addClass('lsd-checkbox-error');

                if ($placeholder.next('.lsd-image-error-msg').length === 0)
                {
                    $placeholder.after('<div class="lsd-image-error-msg lsd-alert lsd-error">' + requiredMessage + '</div>');
                }
            }
            else
            {
                $placeholder.removeClass('lsd-checkbox-error');
                $placeholder.next('.lsd-image-error-msg').remove();
            }
        });

        // Validate required file fields
        $('.lsd-attribute-file[data-required="1"]:visible').each(function ()
        {
            const $this = $(this);
            const $input = $(this).find('input[type=hidden]');
            const value = $input.val();
            const requiredMessage = $this.data('required-message') || 'Please select a file.';
            const $placeholder = $('#' + $input.attr('id') + '_img');

            if (!value)
            {
                isValid = false;
                $placeholder.addClass('lsd-checkbox-error');

                if ($placeholder.next('.lsd-file-error-msg').length === 0)
                {
                    $placeholder.after('<div class="lsd-file-error-msg lsd-alert lsd-error">' + requiredMessage + '</div>');
                }
            }
            else
            {
                $placeholder.removeClass('lsd-checkbox-error');
                $placeholder.next('.lsd-file-error-msg').remove();
            }
        });

        if (!isValid)
        {
            e.preventDefault();
            $('html, body').animate({
                scrollTop: $('.lsd-checkbox-error:first').offset().top - 100
            }, 300);
        }
    });

    jQuery(function ($)
    {
        const params = new URLSearchParams(window.location.search);
        const tab = params.get('tab');
        const accordion = params.get('accordion');

        if (tab && accordion)
        {
            const $target = $(`.lsd-accordion-title-${tab}-${accordion}`);

            if ($target.length)
            {
                $target.trigger('click');

                $('html, body').animate({
                    scrollTop: $target.offset().top - 100
                }, 500, function ()
                {

                    // Remove 'accordion' param from URL
                    params.delete('accordion');
                    const newUrl = `${window.location.pathname}?${params.toString()}`;
                    window.history.replaceState({}, '', newUrl);
                });
            }
        }
    });
});

jQuery(function ($)
{
    const ACTIVE_CLASS = 'lsd-nav-tab-active';

    const parseSavedState = (value) =>
    {
        if (typeof value === 'boolean') return value;
        if (typeof value === 'number') return value === 1;

        if (typeof value === 'string')
        {
            const normalized = value.trim().toLowerCase();
            return normalized === '1' || normalized === 'true';
        }

        return false;
    };

    function initToggleAwareNav($nav)
    {
        const controlSelector = $nav.data('lsdToggleControl');
        if (!controlSelector) return;

        const $control = $(controlSelector);
        if (!$control.length) return;

        const disableSelector = $nav.data('lsdToggleDisableTargets') || null;
        const tooltipMessageRaw = $nav.data('disabledTooltip') || $nav.data('lsdToggleTooltip');
        const tooltipMessage = typeof tooltipMessageRaw === 'string' ? tooltipMessageRaw : '';

        const $targets = disableSelector ? $nav.find(disableSelector) : $();

        $targets.each(function ()
        {
            const $target = $(this);

            $target.data('lsdToggleOriginalTooltip', $target.attr('data-lsd-tooltip'));
            $target.data('lsdToggleHadTooltipAttr', typeof $target.attr('data-lsd-tooltip') !== 'undefined');
            $target.data('lsdToggleOriginalAriaDisabled', $target.attr('aria-disabled'));
            $target.data('lsdToggleHadAriaAttr', typeof $target.attr('aria-disabled') !== 'undefined');
            $target.data('lsdToggleOriginalTabindex', $target.attr('tabindex'));
            $target.data('lsdToggleHadTabindexAttr', typeof $target.attr('tabindex') !== 'undefined');
            $target.data('lsdToggleHadTooltipClass', $target.hasClass('lsd-tooltip'));
        });

        const toggleTargetsDisabledState = (disabled) =>
        {
            if (!$targets.length) return;

            $targets.each(function ()
            {
                const $target = $(this);

                if (disabled)
                {
                    $target
                        .addClass('lsd-nav-tab-disabled')
                        .attr('aria-disabled', 'true')
                        .attr('tabindex', '-1');

                    if (tooltipMessage)
                    {
                        $target.attr('data-lsd-tooltip', tooltipMessage);

                        if (!$target.data('lsdToggleHadTooltipClass'))
                        {
                            $target.addClass('lsd-tooltip').data('lsdToggleAddedTooltipClass', true);
                        }
                    }
                }
                else
                {
                    $target.removeClass('lsd-nav-tab-disabled');

                    if ($target.data('lsdToggleHadAriaAttr')) $target.attr('aria-disabled', $target.data('lsdToggleOriginalAriaDisabled'));
                    else $target.removeAttr('aria-disabled');

                    if ($target.data('lsdToggleHadTabindexAttr')) $target.attr('tabindex', $target.data('lsdToggleOriginalTabindex'));
                    else $target.removeAttr('tabindex');

                    if (tooltipMessage)
                    {
                        if ($target.data('lsdToggleHadTooltipAttr')) $target.attr('data-lsd-tooltip', $target.data('lsdToggleOriginalTooltip'));
                        else $target.removeAttr('data-lsd-tooltip');
                    }

                    if ($target.data('lsdToggleAddedTooltipClass'))
                    {
                        $target.removeClass('lsd-tooltip');
                        $target.removeData('lsdToggleAddedTooltipClass');
                    }
                }
            });
        };

        const readSavedState = () => parseSavedState($nav.data('lsdToggleSaved'));

        const updateNavState = () =>
        {
            const savedActive = readSavedState();
            const toggleChecked = $control.is(':checkbox, :radio') ? $control.is(':checked') : Boolean($control.val());
            const shouldShowNav = toggleChecked || savedActive;
            const shouldDisableNav = !savedActive && toggleChecked;

            $nav.toggleClass('lsd-util-hide', !shouldShowNav);
            toggleTargetsDisabledState(shouldDisableNav);
        };

        updateNavState();

        $control.on('change', updateNavState);
    }

    $('.lsd-nav-sub-tabs[data-lsd-toggle-control]').each(function ()
    {
        initToggleAwareNav($(this));
    });

    const makeContentPanelId = (parent, child) => `lsd_panel_${parent}_${child}`;

    function updateURL(parent, child) {
        const url = new URL(window.location);
        url.searchParams.set('tab', parent);
        url.searchParams.set('subtab', child);
        if (parent === 'auth')
        {
            const section = $(`#${makeContentPanelId(parent, child)} .lsd-user-tabs .lsd-sub-tabs-active`).data('user-section');
            if (section) url.searchParams.set('section', section);
        }
        else url.searchParams.delete('section');
        history.replaceState(null, '', url);
    }

    function updateCustomizerTitle(parentKey, childKey) {
        if (parentKey !== 'customizer') return;

        const $panel = $(`#${makeContentPanelId(parentKey, childKey)}`);

        if ($panel.length && $panel.data('title'))
        {
            const $titleEl = $('#lsd_customizer_tab_title');
            const $resetButton = $('.lsd-customizer-reset-category');
            $titleEl.text($panel.data('title'));

            // Also update category if needed
            const category = $panel.data('category');
            if (category) $resetButton.attr('data-category', category);
        }
    }

    function activateChildTab($tab) {
        const parentKey = $tab.closest('.lsd-nav-sub-tabs').data('parent');
        const childKey = $tab.data('key');

        $tab.addClass(ACTIVE_CLASS)
        .siblings('.lsd-nav-tab').removeClass(ACTIVE_CLASS);

        const $newPanel = $(`#${makeContentPanelId(parentKey, childKey)}`);
        const $currentPanel = $('.lsd-tab-content-active');

        if ($newPanel.length && !$newPanel.is($currentPanel)) {
            if ($currentPanel.length) {
                $currentPanel.removeClass('lsd-tab-content-active').fadeOut(150, function () {
                    $('.lsd-tab-content').attr('hidden', true);
                    $newPanel.removeAttr('hidden').hide().fadeIn(150).addClass('lsd-tab-content-active');
                });
            } else {
                // No currently active panel, so just show new panel directly
                $('.lsd-tab-content').attr('hidden', true);
                $newPanel.removeAttr('hidden').hide().fadeIn(150).addClass('lsd-tab-content-active');
            }
        }

        updateCustomizerTitle(parentKey, childKey);
        updateURL(parentKey, childKey);
    }

    // On subtab click
    $('.lsd-nav-sub-tabs').on('click', '.lsd-nav-tab', function (event)
    {
        const $tab = $(this);

        if ($tab.hasClass('lsd-nav-tab-disabled'))
        {
            event.preventDefault();
            return;
        }

        activateChildTab($tab);
    });

    // Trigger active subtab only within the active parent tab
    $('.lsd-nav-tab-wrapper > li > a.lsd-nav-tab-active')
        .closest('li')
        .find('.lsd-nav-sub-tabs .lsd-nav-tab.lsd-nav-tab-active')
        .trigger('click');
});

jQuery(function ($)
{
    const $wrapper = $('#lsd_plan_tiers');
    const $btnAdd = $('#lsd_add_tier');

    if ($wrapper.length)
    {
        function ensureDefault()
        {
            let $default = $wrapper.find('.lsd-plan-tier-default-input[value="1"]').closest('.lsd-plan-tier');

            if (!$default.length) $default = $wrapper.children('.lsd-plan-tier').first();

            $wrapper.children('.lsd-plan-tier').each(function ()
            {
                const isDefault = $(this).is($default);
                $(this).find('.lsd-plan-tier-star').toggleClass('fas', isDefault).toggleClass('far', !isDefault);
                $(this).find('.lsd-plan-tier-default-input').val(isDefault ? '1' : '0');
            });
        }

        function renumber()
        {
            $wrapper.children('.lsd-plan-tier').each(function (i)
            {
                $(this).attr('data-index', i);
                $(this).find('[name^="lsd_tiers"]').each(function ()
                {
                    $(this).attr('name', $(this).attr('name').replace(/lsd_tiers\[[0-9]+]/, 'lsd_tiers[' + i + ']'));
                });
            });

            ensureDefault();
        }

        function refreshSortable()
        {
            $wrapper.sortable({
                handle: '.lsd-plan-tier-sort',
                stop: renumber
            });
        }

        $wrapper.on('click', '.lsd-plan-tier-remove', function ()
        {
            $(this).closest('.lsd-plan-tier').remove();
            renumber();
        });

        $wrapper.on('click', '.lsd-plan-tier-star', function ()
        {
            const $tier = $(this).closest('.lsd-plan-tier');
            $wrapper.find('.lsd-plan-tier-default-input').val('0');
            $tier.find('.lsd-plan-tier-default-input').val('1');
            ensureDefault();
        });

        $wrapper.on('change', '.lsd-plan-tier-type', function ()
        {
            const $tier = $(this).closest('.lsd-plan-tier');
            const $expiry = $tier.find('.lsd-plan-tier-expiry');
            const $expiryWrapper = $tier.find('.lsd-plan-tier-expiry-wrapper');
            const isRecurring = $(this).val() === 'recurring';

            $expiry.prop('required', isRecurring);

            if ($expiryWrapper.length)
            {
                if (isRecurring) $expiryWrapper.removeClass('lsd-util-hide');
                else $expiryWrapper.addClass('lsd-util-hide');
            }
        }).trigger('change');

        $wrapper.on('input', 'input[name$="[name]"]', function ()
        {
            const $tier = $(this).closest('.lsd-plan-tier');
            $tier.find('.lsd-plan-tier-title').text($(this).val());
        });

        $btnAdd.on('click', function (e)
        {
            e.preventDefault();
            const index = $wrapper.children('.lsd-plan-tier').length;

            $.post(lsd.ajaxurl, {
                action: 'lsd_plan_new_tier',
                index: index,
                _lsdnonce: $('input[name="_lsdnonce"]').val()
            }, function (res)
            {
                if (res.success)
                {
                    const $tier = $(res.html);
                    $wrapper.append($tier);

                    refreshSortable();
                    renumber();

                    const $name = $tier.find('input[name$="[name]"]');
                    $('html, body').animate({scrollTop: $tier.offset().top}, 300, () => $name.trigger('focus'));
                }
            }, 'json');
        });

        refreshSortable();
        renumber();
    }

    $('.lsd-switch-confirm').each(function()
    {
        const $wrapper = jQuery(this);
        const $checkbox = $wrapper.find('input[type="checkbox"]');
        const $box = $wrapper.find('.lsd-switch-confirm-box');

        $checkbox.on('change', function()
        {
            if (!$checkbox.is(':checked')) $box.removeClass('lsd-util-hide');
            else $box.addClass('lsd-util-hide');
        });

        $box.find('.lsd-switch-confirm-cancel').on('click', function()
        {
            $checkbox.prop('checked', true).trigger('change');
            $box.addClass('lsd-util-hide');
        });

        $box.find('.lsd-switch-confirm-accept').on('click', function()
        {
            $box.addClass('lsd-util-hide');
        });
    });

    // Multi-value chain toggle for spacing, borders, and corner radii.
    (function ($) {
        const selectors = {
            group: '[data-lsd-multi-field]',
            toggle: '[data-lsd-chain-toggle]'
        };

        let syncLock = false;

        const resolveInputValue = (value) => (value ?? '').toString().trim();
        const getGroupInputs = ($group) => $group.find('input[type="number"], input[type="text"]');
        const areGroupValuesLinked = ($group) => {
            const values = getGroupInputs($group).map(function ()
            {
                return resolveInputValue($(this).val());
            }).get();

            return values.length <= 1 || values.every((value) => value === values[0]);
        };

        const setLinked = ($btn, linked) =>
        {
            $btn
                .toggleClass('is-linked', linked)
                .attr('aria-pressed', linked ? 'true' : 'false')
                .attr('data-lsd-chain-state', linked ? 'linked' : 'unlinked');

            const $icon = $btn.find('i');

            if (linked) {
                $icon.removeClass('fa-link-slash').addClass('fa-link');
            } else {
                $icon.removeClass('fa-link').addClass('fa-link-slash');
            }
        };

        const refreshLinkedState = (context) =>
        {
            const $root = context ? $(context) : $(document);

            $root.find(selectors.toggle).each(function ()
            {
                const $btn = $(this);
                const state = ($btn.attr('data-lsd-chain-state') || '').toString();
                const linked = state === 'linked'
                    ? true
                    : state === 'unlinked'
                        ? false
                        : areGroupValuesLinked($btn.closest(selectors.group));

                setLinked($btn, linked);
            });
        };

        const syncGroup = ($group, $source) =>
        {
            if (syncLock) return;

            const $inputs = getGroupInputs($group);
            if (!$inputs.length) return;

            const value = ($source && $source.length) ? $source.val() : $inputs.first().val();

            syncLock = true;
            $inputs.each(function ()
            {
                if ($source && $source[0] === this) return;
                $(this).val(value).trigger('change');
            });
            syncLock = false;
        };

        // Show border inputs only for visible border styles.
        const refreshBorderStyle = ($border) =>
        {
            const style = $border.find('.lsd-border-style-wrapper select').val();
            $border.find('.lsd-border-width-wrapper, .lsd-border-color-wrapper')
                .toggleClass('lsd-util-hide', !style || style === 'none');
        };

        $(document).on('click', selectors.toggle, function (event)
        {
            event.preventDefault();

            const $btn = $(this);
            const $group = $btn.closest(selectors.group);
            const $inputs = getGroupInputs($group);

            const currentlyLinked = $btn.hasClass('is-linked');
            const newLinked = !currentlyLinked;

            setLinked($btn, newLinked);

            if (newLinked && $inputs.length) {
                const $focusedInput = $inputs.filter(':focus').first();
                syncGroup($group, $focusedInput.length ? $focusedInput : $inputs.first());
            }
        });

        $(document).on('input change', `${selectors.group} input[type="number"], ${selectors.group} input[type="text"]`, function ()
        {
            const $input = $(this);
            const $group = $input.closest(selectors.group);
            const $btn = $group.find(selectors.toggle);

            if (!$btn.length || !$btn.hasClass('is-linked')) return;

            syncGroup($group, $input);
        });

        $(document).on('change', '.lsd-border-wrapper .lsd-border-style-wrapper select', function ()
        {
            refreshBorderStyle($(this).closest('.lsd-border-wrapper'));
        });

        const refreshBorders = () =>
        {
            refreshLinkedState();
            $('.lsd-border-wrapper').each(function ()
            {
                refreshBorderStyle($(this));
            });
        };

        $(document).ready(refreshBorders);
        $(document).on('ajaxComplete lsd-template-editor-settings-loaded', refreshBorders);
    })(jQuery);

    // Iconset controls (shared backend UI)
    (function ($) {
        const refreshIconset = (context) => {
            const $root = context ? $(context) : $(document);

            $root.find('[data-lsd-iconset]').each(function () {
                const $control = $(this);
                const $input = $control.find('input[type="hidden"]').first();
                const $buttons = $control.find('.lsd-iconset-btn');
                if (!$buttons.length) return;

                let value = $input.length ? $input.val() : '';
                if (value === '' && $buttons.length) {
                    value = $buttons.first().data('value');
                    if ($input.length) $input.val(value);
                }

                $buttons.each(function () {
                    const $button = $(this);
                    const isActive = ('' + $button.data('value')) === ('' + value);
                    $button.toggleClass('is-active', isActive).attr('aria-pressed', isActive ? 'true' : 'false');
                });
            });
        };

        $(document).off('.lsdIconset').on('click.lsdIconset', '[data-lsd-iconset] .lsd-iconset-btn', function (event) {
            event.preventDefault();
            const $btn = $(this);
            const $control = $btn.closest('[data-lsd-iconset]');
            const $input = $control.find('input[type="hidden"]').first();
            const value = $btn.data('value');

            $control.find('.lsd-iconset-btn').removeClass('is-active').attr('aria-pressed', 'false');
            $btn.addClass('is-active').attr('aria-pressed', 'true');

            if ($input.length) {
                $input.val(value);
                $input.trigger('change');
            }
        });

        $(document).ready(() => refreshIconset());
        $(document).on('ajaxComplete lsd-template-editor-settings-loaded', () => refreshIconset());
    })(jQuery);

});

jQuery(function ($)
{
    const config = window.lsdGooglePlacesAdmin || {};

    const escapeHtml = function (value)
    {
        return String(value === undefined || value === null ? '' : value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#039;');
    };

    const notify = function (message, type, options)
    {
        if (typeof window.listdom_notify === 'function')
        {
            window.listdom_notify(message, type || 'lsd-info', options || {});
        }
    };

    const notifyCopy = function (message, type)
    {
        notify(message, type, {
            hideTime: 4800
        });
    };

    const setFeedback = function ($element, message, type)
    {
        if (!$element.length) return;

        $element.removeClass('lsd-alert lsd-info lsd-success lsd-warning lsd-error');

        if (!message)
        {
            $element.html('').hide();
            return;
        }

        $element
            .addClass('lsd-alert')
            .addClass(type || 'lsd-info')
            .html(message)
            .show();
    };

    const debounce = function (callback, wait)
    {
        let timer = null;

        return function ()
        {
            const args = arguments;
            const context = this;

            window.clearTimeout(timer);
            timer = window.setTimeout(function ()
            {
                callback.apply(context, args);
            }, wait);
        };
    };

    const initSeedingPage = function ()
    {
        const $page = $('#lsdaddgpl-page');
        if (!$page.length) return;

        const $map = $('#lsdaddgpl-map');
        const $query = $('#lsdaddgpl-query');
        const $type = $('#lsdaddgpl-type');
        const $refreshOnMove = $('#lsdaddgpl-refresh-on-move');
        const $queue = $('#lsdaddgpl-queue');
        const $queueEmpty = $('#lsdaddgpl-queue-empty');
        const $results = $('#lsdaddgpl-results');
        const $draftResults = $('#lsdaddgpl-draft-results');
        const $makeDrafts = $('#lsdaddgpl-make-drafts');
        const state = {
            map: null,
            markers: [],
            places: [],
            queue: [],
            request: null,
            highlightTimer: null,
            missingPlacesNoticeShown: false,
            hasSearched: false
        };

        const placeRowId = function (placeId)
        {
            return 'lsdaddgpl-place-' + String(placeId || '').replace(/[^a-zA-Z0-9_-]/g, '');
        };

        const getPlace = function (placeId)
        {
            return state.places.find(function (item)
            {
                return item.place_id === placeId;
            }) || null;
        };

        const renderQueue = function ()
        {
            if (!state.queue.length)
            {
                $queue.html('');
                $queueEmpty.show();
                return;
            }

            $queueEmpty.hide();

            let html = '';
            state.queue.forEach(function (item)
            {
                html += '<li class="lsdaddgpl-queue-item" data-place-id="' + escapeHtml(item.place_id) + '">';
                html += '<div class="lsdaddgpl-queue-main">';
                html += '<strong>' + escapeHtml(item.title) + '</strong>';
                if (item.address) html += '<span>' + escapeHtml(item.address) + '</span>';
                html += '<code>' + escapeHtml(item.place_id) + '</code>';
                html += '</div>';
                html += '<button type="button" class="button lsdaddgpl-queue-remove" data-place-id="' + escapeHtml(item.place_id) + '">' + escapeHtml(config.strings.remove || 'Remove') + '</button>';
                html += '</li>';
            });

            $queue.html(html);
        };

        const renderPlaces = function ()
        {
            if (!state.places.length)
            {
                $results.html('<div class="lsdaddgpl-empty-state">' + escapeHtml(config.strings.noResults || 'No places found.') + '</div>');
                return;
            }

            let html = '<div class="lsdaddgpl-business-list">';

            state.places.forEach(function (place)
            {
                const title = place.seed_title || place.name || config.strings.untitledPlace || 'Untitled Place';
                const inQueue = state.queue.some(function (item)
                {
                    return item.place_id === place.place_id;
                });
                const primaryType = place.primary_type_label || place.primary_type || '';

                html += '<div class="lsdaddgpl-business-row lsdaddgpl-business-row-no-media" id="' + escapeHtml(placeRowId(place.place_id)) + '" data-place-id="' + escapeHtml(place.place_id) + '">';

                html += '<div class="lsdaddgpl-business-content">';
                html += '<div class="lsdaddgpl-business-top-content">';
                html += '<div class="lsdaddgpl-business-top">';
                html += '<input type="text" class="lsdaddgpl-business-title" value="' + escapeHtml(title) + '" data-place-id="' + escapeHtml(place.place_id) + '">';
                html += '<button type="button" class="lsd-primary-button lsdaddgpl-business-add" data-place-id="' + escapeHtml(place.place_id) + '"' + (inQueue ? ' disabled' : '') + '>' + escapeHtml(config.strings.addToQueue || 'Add') + '</button>';
                html += '</div>';

                if (place.address)
                {
                    html += '<div class="lsdaddgpl-business-address">' + escapeHtml(place.address) + '</div>';
                }

                if (primaryType)
                {
                    html += '<div class="lsdaddgpl-business-address">' + escapeHtml(primaryType) + '</div>';
                }

                html += '</div>';
                html += '</div>';
                html += '</div>';
            });

            html += '</div>';
            $results.html(html);
        };

        const clearMarkers = function ()
        {
            state.markers.forEach(function (marker)
            {
                marker.setMap(null);
            });

            state.markers = [];
        };

        const highlightPlaceRow = function (placeId)
        {
            const $row = $('#' + placeRowId(placeId));
            if (!$row.length) return;

            $row.get(0).scrollIntoView({
                behavior: 'smooth',
                block: 'center'
            });

            $('.lsdaddgpl-business-row').removeClass('lsdaddgpl-business-row-highlight');
            $row.addClass('lsdaddgpl-business-row-highlight');

            if (state.highlightTimer) window.clearTimeout(state.highlightTimer);
            state.highlightTimer = window.setTimeout(function ()
            {
                $row.removeClass('lsdaddgpl-business-row-highlight');
            }, 2000);
        };

        const addPlaceToQueue = function (placeId)
        {
            const place = getPlace(placeId);
            if (!place) return;

            const exists = state.queue.some(function (item)
            {
                return item.place_id === place.place_id;
            });

            if (exists)
            {
                notify(config.strings.duplicateQueue || 'Duplicate place.', 'lsd-warning');
                return;
            }

            if (state.queue.length >= Number(config.maxQueueSize || 20))
            {
                notify(config.strings.queueFull || 'Queue is full.', 'lsd-warning');
                return;
            }

            state.queue.push({
                place_id: place.place_id,
                title: String(place.seed_title || place.name || '').trim() || config.strings.untitledPlace || 'Untitled Place',
                address: place.address || ''
            });

            renderQueue();
            renderPlaces();
            notify(config.strings.addedToQueue || 'Added to queue.', 'lsd-success');
        };

        const renderMarkers = function ()
        {
            clearMarkers();

            state.places.forEach(function (place)
            {
                if (typeof place.lat !== 'number' || typeof place.lng !== 'number') return;

                const marker = new google.maps.Marker({
                    position: {lat: place.lat, lng: place.lng},
                    map: state.map,
                    title: place.name || ''
                });

                marker.addListener('click', function ()
                {
                    highlightPlaceRow(place.place_id);
                });

                state.markers.push(marker);
            });
        };

        const performSearch = function ()
        {
            if (!state.map) return;
            state.hasSearched = true;

            if (!config.hasPlacesApiKey)
            {
                if (!state.missingPlacesNoticeShown)
                {
                    notify(config.strings.missingPlacesApiKey || 'Missing Google Places API key.', 'lsd-warning');
                    state.missingPlacesNoticeShown = true;
                }

                state.places = [];
                renderPlaces();
                clearMarkers();
                return;
            }

            const bounds = state.map.getBounds();
            if (!bounds) return;

            if (state.request && typeof state.request.abort === 'function') state.request.abort();

            const northEast = bounds.getNorthEast();
            const southWest = bounds.getSouthWest();
            const payload = {
                query: String($query.val() ?? '').trim(),
                type: $type.val() || '',
                bounds: {
                    north: northEast.lat(),
                    east: northEast.lng(),
                    south: southWest.lat(),
                    west: southWest.lng()
                }
            };

            state.request = $.ajax({
                type: 'POST',
                url: config.ajaxUrl,
                dataType: 'json',
                data: {
                    action: 'lsdaddgpl_search',
                    _wpnonce: config.seedingNonce,
                    payload: JSON.stringify(payload)
                }
            }).done(function (response)
            {
                if (!response || Number(response.success) !== 1)
                {
                    notify(response && response.message ? response.message : config.strings.searchFailed || 'Unable to load places.', 'lsd-error');
                    state.places = [];
                    renderPlaces();
                    clearMarkers();
                    return;
                }

                state.places = Array.isArray(response.results) ? response.results.map(function (place)
                {
                    place.seed_title = place.name || '';
                    return place;
                }) : [];

                renderPlaces();
                renderMarkers();
            }).fail(function (xhr, textStatus)
            {
                if (textStatus === 'abort') return;

                notify(config.strings.searchFailed || 'Unable to load places.', 'lsd-error');
                state.places = [];
                renderPlaces();
                clearMarkers();
            });
        };

        const makeDrafts = function ()
        {
            if (!state.queue.length)
            {
                notify(config.strings.emptyQueue || 'Queue is empty.', 'lsd-warning');
                return;
            }

            $makeDrafts.prop('disabled', true);

            $.ajax({
                type: 'POST',
                url: config.ajaxUrl,
                dataType: 'json',
                data: {
                    action: 'lsdaddgpl_make_drafts',
                    _wpnonce: config.seedingNonce,
                    queue: JSON.stringify(state.queue)
                }
            }).done(function (response)
            {
                if (!response || Number(response.success) !== 1)
                {
                    notify(response && response.message ? response.message : config.strings.draftCreationFailed || 'Unable to create drafts.', 'lsd-error');
                    return;
                }

                let html = '';

                if (Array.isArray(response.created) && response.created.length)
                {
                    html += '<div class="lsdaddgpl-result-group"><h4>' + escapeHtml(response.message || '') + '</h4><ul>';
                    response.created.forEach(function (item)
                    {
                        html += '<li><a href="' + escapeHtml(item.edit_url || '#') + '">' + escapeHtml(item.title || item.place_id) + '</a></li>';
                    });
                    html += '</ul></div>';
                }

                if (Array.isArray(response.skipped) && response.skipped.length)
                {
                    html += '<div class="lsdaddgpl-result-group"><h4>' + escapeHtml(config.strings.skipped || 'Skipped') + '</h4><ul>';
                    response.skipped.forEach(function (item)
                    {
                        const title = item.edit_url
                            ? '<a href="' + escapeHtml(item.edit_url) + '">' + escapeHtml(item.title || item.place_id || '') + '</a>'
                            : escapeHtml(item.title || item.place_id || '');

                        html += '<li>' + title + (item.reason ? ' <span>' + escapeHtml(item.reason) + '</span>' : '') + '</li>';
                    });
                    html += '</ul></div>';
                }

                $draftResults.html(html);
                notify(response.message || '', 'lsd-success');
                state.queue = [];
                renderQueue();
                renderPlaces();
            }).fail(function ()
            {
                notify(config.strings.draftCreationFailed || 'Unable to create drafts.', 'lsd-error');
            }).always(function ()
            {
                $makeDrafts.prop('disabled', false);
            });
        };

        const initMap = function ()
        {
            const center = {
                lat: parseFloat($map.data('lat')) || parseFloat(config.defaultCenter && config.defaultCenter.lat) || 0,
                lng: parseFloat($map.data('lng')) || parseFloat(config.defaultCenter && config.defaultCenter.lng) || 0
            };
            const zoom = parseInt($map.data('zoom'), 10) || parseInt(config.defaultCenter && config.defaultCenter.zoom, 10) || 12;

            state.map = new google.maps.Map($map.get(0), {
                center: center,
                zoom: zoom,
                mapTypeId: google.maps.MapTypeId.ROADMAP,
                streetViewControl: false,
                fullscreenControl: true
            });

            state.map.addListener('idle', debounce(function ()
            {
                if (!state.hasSearched || !$refreshOnMove.is(':checked')) return;
                performSearch();
            }, 500));
        };

        $query.on('keydown', function (event)
        {
            if (event.key !== 'Enter') return;

            event.preventDefault();
            performSearch();
        });

        $('#lsdaddgpl-search').on('click', function ()
        {
            performSearch();
        });

        $results.on('input', '.lsdaddgpl-business-title', function ()
        {
            const placeId = String($(this).data('placeId') || '');
            const place = getPlace(placeId);
            if (!place) return;

            place.seed_title = $(this).val();
        });

        $results.on('click', '.lsdaddgpl-business-add', function ()
        {
            addPlaceToQueue(String($(this).data('placeId') || ''));
        });

        $queue.on('click', '.lsdaddgpl-queue-remove', function ()
        {
            const placeId = String($(this).data('placeId') || '');
            state.queue = state.queue.filter(function (item)
            {
                return item.place_id !== placeId;
            });

            renderQueue();
            renderPlaces();
        });

        $makeDrafts.on('click', function ()
        {
            makeDrafts();
        });

        renderQueue();
        renderPlaces();

        if (!config.hasMapApiKey)
        {
            notify(config.strings.missingMapApiKey || 'Missing Google Maps API key.', 'lsd-warning');
            return;
        }

        if (typeof window.listdom_add_googlemaps_callbacks === 'function')
        {
            window.listdom_add_googlemaps_callbacks(function ()
            {
                initMap();
            });
            return;
        }

        if (window.google && window.google.maps)
        {
            initMap();
            return;
        }

        let attempts = 0;
        const timer = window.setInterval(function ()
        {
            attempts += 1;

            if (typeof window.listdom_add_googlemaps_callbacks === 'function')
            {
                window.clearInterval(timer);
                window.listdom_add_googlemaps_callbacks(function ()
                {
                    initMap();
                });
                return;
            }

            if (window.google && window.google.maps)
            {
                window.clearInterval(timer);
                initMap();
                return;
            }

            if (attempts >= 40)
            {
                window.clearInterval(timer);
                notify(config.strings.mapLoadError || 'Unable to load Google Maps.', 'lsd-error');
            }
        }, 250);
    };

    const initSuggestionsMetabox = function ()
    {
        const $metabox = $('#lsdaddgpl-metabox');
        if (!$metabox.length) return;

        const $feedback = $('#lsdaddgpl-metabox-feedback');
        const $entry = $('#lsdaddgpl-place-id-entry');
        const $searchInput = $('#lsdaddgpl-place-search-input');
        const $searchClear = $('#lsdaddgpl-place-search-clear');
        const $searchResults = $('#lsdaddgpl-place-search-results');
        const $display = $('#lsdaddgpl-place-id-display');
        const $displayCurrent = $('#lsdaddgpl-place-id-current');
        const $fetchButton = $('#lsdaddgpl-place-id-fetch');
        const $changeButton = $('#lsdaddgpl-place-id-change');
        const $suggestions = $('#lsdaddgpl-suggestions');
        const postId = parseInt($metabox.data('postId'), 10) || parseInt(config.postId, 10) || 0;
        const fieldMap = config.fieldMap || {};
        const titleField = fieldMap.title || {};
        const addressFieldMap = fieldMap.address || {};
        const phoneField = fieldMap.phone || {};
        const websiteField = fieldMap.website || {};
        const openingHoursField = fieldMap.opening_hours || {};
        const primaryTypeField = fieldMap.primary_type || {};
        const categoriesField = fieldMap.categories || {};
        const coordinatesField = fieldMap.coordinates || {};
        let placeId = String($metabox.data('placeId') || '');
        let searchRequest = null;

        if (!postId || !$suggestions.length || !$searchResults.length) return;

        const formatPriceLevel = function (value)
        {
            const map = {
                PRICE_LEVEL_INEXPENSIVE: '$',
                PRICE_LEVEL_MODERATE: '$$',
                PRICE_LEVEL_EXPENSIVE: '$$$',
                PRICE_LEVEL_VERY_EXPENSIVE: '$$$$'
            };

            return map[value] || value || '';
        };

        const readableTypes = function (types)
        {
            if (!Array.isArray(types)) return '';

            return types.map(function (item)
            {
                return String(item || '').replace(/_/g, ' ');
            }).join(', ');
        };

        const applyAddressSelection = function (address, details)
        {
            const $addressField = $(addressFieldMap.input || '#lsd_object_type_address');
            const $dropdown = $(addressFieldMap.dropdown || '#lsd_object_type_address_dropdown');
            if (!$addressField.length) return false;

            const label = String(address || '');
            const item = {
                label: label,
                value: label
            };

            if (details && typeof details.latitude === 'number' && typeof details.longitude === 'number')
            {
                item.lat = details.latitude;
                item.lon = details.longitude;
            }

            if (details && details.place_id)
            {
                item.placeId = details.place_id;
            }

            // The Google Place details already provide the selected address and coordinates.
            // Do not start the native address autocomplete, which can replace the address
            // with a nearby geocoding result before the selected item is applied.
            $addressField.val(label);

            if ($dropdown.length && ((details && typeof details.latitude === 'number' && typeof details.longitude === 'number') || (details && details.place_id)))
            {
                $dropdown.trigger('lsd-autocomplete-select', [item]);
            }
            else
            {
                $addressField.trigger('change');
            }

            return true;
        };

        const rowHtml = function (label, value, actions)
        {
            if (!value && value !== 0) return '';

            let html = '<div class="lsdaddgpl-suggestion-row">';
            html += '<strong>' + escapeHtml(label) + '</strong>';
            html += '<div class="lsdaddgpl-suggestion-value">' + escapeHtml(value) + '</div>';

            if (actions) html += '<div class="lsdaddgpl-suggestion-actions">' + actions + '</div>';

            html += '</div>';
            return html;
        };

        const multilineRowHtml = function (label, values, actions)
        {
            if (!Array.isArray(values) || !values.length) return '';

            const lines = values.map(function (value)
            {
                return escapeHtml(value);
            }).filter(function (value)
            {
                return value !== '';
            });

            if (!lines.length) return '';

            let html = '<div class="lsdaddgpl-suggestion-row">';
            html += '<strong>' + escapeHtml(label) + '</strong>';
            html += '<div class="lsdaddgpl-suggestion-value">' + lines.join('<br>') + '</div>';

            if (actions) html += '<div class="lsdaddgpl-suggestion-actions">' + actions + '</div>';

            html += '</div>';
            return html;
        };

        const renderSuggestions = function (details)
        {
            const openingHours = Array.isArray(details.opening_hours) ? details.opening_hours : [];
            const matchedCategory = details.matched_category || {};
            const categoryActions = matchedCategory.id
                ? '<button type="button" class="button button-small" data-apply-category="' + escapeHtml(matchedCategory.id) + '">' + escapeHtml(config.strings.applyCategory || 'Apply Category') + '</button>'
                : '';
            const addressCopyAttributes = [
                'data-copy-address="1"',
                'data-copy-value="' + escapeHtml(details.formatted_address || '') + '"',
                'data-copy-place-id="' + escapeHtml(details.place_id || '') + '"'
            ];

            if (typeof details.latitude === 'number') addressCopyAttributes.push('data-copy-lat="' + escapeHtml(details.latitude) + '"');
            if (typeof details.longitude === 'number') addressCopyAttributes.push('data-copy-lng="' + escapeHtml(details.longitude) + '"');

            let html = '<p class="lsd-admin-description-tiny lsd-my-0">' + escapeHtml(config.strings.reviewDisclaimer || 'Review before copying. Saved values become native Listdom content.') + '</p>';
            html += rowHtml(titleField.label || 'Place Name', details.place_name, '<button type="button" class="button button-small" data-copy-target="' + escapeHtml(titleField.target || '#title') + '" data-copy-value="' + escapeHtml(details.place_name || '') + '">' + escapeHtml(config.strings.copyToTitle || 'Copy to Title') + '</button>');
            html += rowHtml(addressFieldMap.label || 'Formatted Address', details.formatted_address, '<button type="button" class="button button-small" ' + addressCopyAttributes.join(' ') + '>' + escapeHtml(config.strings.copyToAddress || 'Copy to Address') + '</button>');
            html += rowHtml(phoneField.label || 'Phone Number', details.phone_number, '<button type="button" class="button button-small" data-copy-target="' + escapeHtml(phoneField.target || '#lsd_phone') + '" data-copy-value="' + escapeHtml(details.phone_number || '') + '">' + escapeHtml(config.strings.copyToPhone || 'Copy to Phone') + '</button>');
            html += rowHtml(websiteField.label || 'Website', details.website, '<button type="button" class="button button-small" data-copy-target="' + escapeHtml(websiteField.target || '#lsd_website') + '" data-copy-value="' + escapeHtml(details.website || '') + '">' + escapeHtml(config.strings.copyToWebsite || 'Copy to Website') + '</button>');
            html += multilineRowHtml(openingHoursField.label || 'Opening Hours', openingHours, '');
            html += rowHtml(primaryTypeField.label || 'Primary Type', details.primary_type_label || details.primary_type, '');
            html += rowHtml(categoriesField.label || 'Categories', matchedCategory.name ? (matchedCategory.name + ' (' + (matchedCategory.source || 'exact match') + ')') : readableTypes(details.types), categoryActions);

            if (typeof details.latitude === 'number' && typeof details.longitude === 'number')
            {
                html += rowHtml(
                    coordinatesField.label || 'Latitude / Longitude',
                    details.latitude + ', ' + details.longitude,
                    '<button type="button" class="button button-small" data-copy-lat="' + escapeHtml(details.latitude) + '" data-copy-lng="' + escapeHtml(details.longitude) + '">' + escapeHtml(config.strings.copyToMapFields || 'Copy to Map Fields') + '</button>'
                );
            }

            html += rowHtml(config.strings.priceLevelLabel || 'Price Level', formatPriceLevel(details.price_level), '');

            $suggestions.html(html);
        };

        const searchEmptyHtml = function (message)
        {
            return '<div class="lsdaddgpl-place-search-empty">' + escapeHtml(message) + '</div>';
        };

        const renderSearchResults = function (results, query)
        {
            if (query.length < 2)
            {
                $searchResults.html(searchEmptyHtml(config.strings.searchEmpty || 'Start typing to search Google Places.'));
                return;
            }

            if (!Array.isArray(results) || !results.length)
            {
                $searchResults.html(searchEmptyHtml(config.strings.searchNoMatches || 'No matching Google Places were found.'));
                return;
            }

            let html = '<div class="lsdaddgpl-place-search-list">';

            results.forEach(function (item)
            {
                html += '<button type="button" class="lsdaddgpl-place-search-item" data-place-id="' + escapeHtml(item.place_id || '') + '">';
                html += '<span class="lsdaddgpl-place-search-item-icon"><i class="fa-solid fa-location-dot" aria-hidden="true"></i></span>';
                html += '<span class="lsdaddgpl-place-search-item-content">';
                html += '<strong>' + escapeHtml(item.name || '') + '</strong>';

                if (item.address)
                {
                    html += '<span>' + escapeHtml(item.address) + '</span>';
                }

                html += '</span>';
                html += '</button>';
            });

            html += '</div>';
            $searchResults.html(html);
        };

        const showPlaceIdEntry = function ()
        {
            $display.hide();
            $suggestions.hide().html('');
            $entry.show();
            $searchInput.val('');
            $searchClear.hide();
            renderSearchResults([], '');
            $searchInput.trigger('focus');
        };

        const setFetchButtonVisibility = function (visible)
        {
            if (!$fetchButton.length) return;

            $fetchButton.toggle(!!visible);
        };

        const showSuggestionsPanel = function ()
        {
            $entry.hide();
            $display.show();
            $suggestions.show();
        };

        const updateCurrentPlaceId = function (nextPlaceId)
        {
            placeId = String(nextPlaceId || '');
            $metabox.attr('data-place-id', placeId).data('placeId', placeId);
            $displayCurrent.text(placeId);
            setFetchButtonVisibility(!!placeId);
        };

        const saveSelectedPlace = function (nextPlaceId)
        {
            $.ajax({
                type: 'POST',
                url: config.ajaxUrl,
                dataType: 'json',
                data: {
                    action: 'lsdaddgpl_save_place_id',
                    _wpnonce: config.placeIdNonce,
                    post_id: postId,
                    place_id: nextPlaceId
                }
            }).done(function (response)
            {
                if (!response || Number(response.success) !== 1)
                {
                    setFeedback($feedback, escapeHtml(response && response.message ? response.message : (config.strings.placeIdSaveFailed || 'Unable to save the Place ID for this listing.')), 'lsd-error');
                    return;
                }

                updateCurrentPlaceId(response.place_id || nextPlaceId);
                setFeedback($feedback, config.strings.placeSelected || 'Place selected. Review the Google suggestions below and save the listing when ready.', 'lsd-success');
                loadSuggestions();
            }).fail(function ()
            {
                setFeedback($feedback, config.strings.placeIdSaveFailed || 'Unable to save the Place ID for this listing.', 'lsd-error');
            });
        };

        const searchPlaces = debounce(function ()
        {
            const query = String($searchInput.val() ?? '').trim();
            $searchClear.toggle(query.length > 0);

            if (query.length < 2)
            {
                if (searchRequest && typeof searchRequest.abort === 'function') searchRequest.abort();
                renderSearchResults([], query);
                return;
            }

            if (!config.hasPlacesApiKey)
            {
                setFeedback($feedback, config.strings.missingPlacesApiKey || 'Missing Google Places API key.', 'lsd-warning');
                return;
            }

            if (searchRequest && typeof searchRequest.abort === 'function') searchRequest.abort();

            searchRequest = $.ajax({
                type: 'POST',
                url: config.ajaxUrl,
                dataType: 'json',
                data: {
                    action: 'lsdaddgpl_lookup_place',
                    _wpnonce: config.placeIdNonce,
                    post_id: postId,
                    query: query
                }
            }).done(function (response)
            {
                if (!response || Number(response.success) !== 1)
                {
                    setFeedback($feedback, escapeHtml(response && response.message ? response.message : (config.strings.searchPlaceFailed || 'Unable to search Google Places right now.')), 'lsd-error');
                    $searchResults.html(searchEmptyHtml(config.strings.searchPlaceFailed || 'Unable to search Google Places right now.'));
                    return;
                }

                setFeedback($feedback, '', '');
                renderSearchResults(response.results || [], query);
            }).fail(function (xhr, textStatus)
            {
                if (textStatus === 'abort') return;

                setFeedback($feedback, config.strings.searchPlaceFailed || 'Unable to search Google Places right now.', 'lsd-error');
                $searchResults.html(searchEmptyHtml(config.strings.searchPlaceFailed || 'Unable to search Google Places right now.'));
            });
        }, 300);

        const loadSuggestions = function ()
        {
            if (!placeId) return;

            if (!config.hasPlacesApiKey)
            {
                setFeedback($feedback, config.strings.missingPlacesApiKey || 'Missing Google Places API key.', 'lsd-warning');
                return;
            }

            setFetchButtonVisibility(false);
            showSuggestionsPanel();
            setFeedback($feedback, '', '');
            $suggestions.html('<p class="lsd-admin-description">' + escapeHtml(config.strings.loadingPlaceDetails || 'Loading Google Places…') + '</p>');

            $.ajax({
                type: 'POST',
                url: config.ajaxUrl,
                dataType: 'json',
                data: {
                    action: 'lsdaddgpl_details',
                    _wpnonce: config.detailsNonce,
                    post_id: postId,
                    place_id: placeId
                }
            }).done(function (response)
            {
                if (!response || Number(response.success) !== 1)
                {
                    setFeedback($feedback, escapeHtml(response && response.message ? response.message : (config.strings.loadSuggestionsFailed || 'Unable to load suggestions.')), 'lsd-error');
                    $suggestions.html('');
                    return;
                }

                setFeedback($feedback, '', '');
                renderSuggestions(response.details || {});
            }).fail(function ()
            {
                setFeedback($feedback, config.strings.loadSuggestionsFailed || 'Unable to load suggestions.', 'lsd-error');
                $suggestions.html('');
            });
        };

        const setFieldValue = function (selector, value)
        {
            const $field = $(selector);
            if (!$field.length) return false;

            $field.val(value).trigger('input').trigger('change');

            if (selector === '#title' && typeof window.send_to_editor === 'undefined')
            {
                $('#title-prompt-text').hide();
            }

            return true;
        };

        const ensureMarkerObjectType = function ()
        {
            $(coordinatesField.object_type_target || '#lsd_object_type').val('marker');

            const $markerToggle = $(coordinatesField.marker_toggle || '#lsd_metabox_object_type_marker');
            if ($markerToggle.length)
            {
                $markerToggle.trigger('click');
            }
        };

        $suggestions.on('click', '[data-copy-address]', function ()
        {
            const $button = $(this);
            const value = String($button.data('copyValue') || '');
            const details = {
                place_id: String($button.data('copyPlaceId') || '')
            };
            const lat = $button.data('copyLat');
            const lng = $button.data('copyLng');

            if (lat !== undefined && lat !== '') details.latitude = Number(lat);
            if (lng !== undefined && lng !== '') details.longitude = Number(lng);

            if (applyAddressSelection(value, details))
            {
                notifyCopy(config.strings.copySuccess || 'Copied.', 'lsd-success');
            }
        });

        $suggestions.on('click', '[data-copy-target]', function ()
        {
            const $button = $(this);
            const target = String($button.data('copyTarget') || '');
            const value = String($button.data('copyValue') || '');

            if (setFieldValue(target, value))
            {
                notifyCopy(config.strings.copySuccess || 'Copied.', 'lsd-success');
            }
        });

        $suggestions.on('click', '[data-copy-lat]', function ()
        {
            const $button = $(this);
            const lat = String($button.data('copyLat') || '');
            const lng = String($button.data('copyLng') || '');

            ensureMarkerObjectType();

            const latDone = setFieldValue(coordinatesField.latitude_target || '#lsd_object_type_latitude', lat);
            const lngDone = setFieldValue(coordinatesField.longitude_target || '#lsd_object_type_longitude', lng);

            if (latDone && lngDone) notifyCopy(config.strings.copySuccess || 'Copied.', 'lsd-success');
        });

        $suggestions.on('click', '[data-apply-category]', function ()
        {
            const categoryId = String($(this).data('applyCategory') || '');
            if (!setFieldValue(categoriesField.target || '#lsd_listing_category', categoryId))
            {
                notifyCopy(config.strings.selectCategoryFirst || 'No category match.', 'lsd-warning');
                return;
            }

            notifyCopy(config.strings.copySuccess || 'Category applied.', 'lsd-success');
        });

        $searchInput.on('input', function ()
        {
            searchPlaces();
        });

        $searchInput.on('keydown', function (event)
        {
            if (event.key !== 'Enter') return;

            event.preventDefault();
        });

        $searchClear.on('click', function ()
        {
            $searchInput.val('').trigger('focus');
            $searchClear.hide();
            renderSearchResults([], '');
        });

        $searchResults.on('click', '.lsdaddgpl-place-search-item', function ()
        {
            const nextPlaceId = String($(this).data('placeId') || '');
            if (!nextPlaceId) return;

            saveSelectedPlace(nextPlaceId);
        });

        $changeButton.on('click', function ()
        {
            setFeedback($feedback, '', '');
            showPlaceIdEntry();
        });

        $fetchButton.on('click', function ()
        {
            setFeedback($feedback, '', '');
            loadSuggestions();
        });

        if (!placeId)
        {
            showPlaceIdEntry();
            return;
        }

        $entry.hide();
        $display.show();
        setFetchButtonVisibility(true);
        $suggestions.hide().html('');
    };

    const initLaunchChecklistMoreButtons = function ()
    {
        const $buttons = $('.lsd-launch-checklist-more-button');
        if (!$buttons.length) return;

        const toggleLaunchChecklistSection = function ($section, $button, expanded)
        {
            const $label = $button.find('span').first();

            $section.toggleClass('is-expanded', expanded);

            if ($label.length)
            {
                const defaultLabel = $label.attr('data-default-label') || $label.text();
                const lessLabel = $label.attr('data-less-label') || 'Show less';
                $label.text(expanded ? lessLabel : defaultLabel);
            }

            $button.attr('aria-expanded', expanded ? 'true' : 'false');
        };

        $buttons.each(function ()
        {
            const $button = $(this);
            const $label = $button.find('span').first();
            const $section = $button.closest('.lsd-launch-checklist-section');

            if ($label.length && !$label.attr('data-default-label'))
            {
                $label.attr('data-default-label', $label.text());
            }

            toggleLaunchChecklistSection($section, $button, $section.hasClass('is-expanded'));
        });

        $(document)
            .off('click.lsdChecklistMore', '.lsd-launch-checklist-more-button')
            .on('click.lsdChecklistMore', '.lsd-launch-checklist-more-button', function ()
            {
                const $button = $(this);
                const $section = $button.closest('.lsd-launch-checklist-section');

                if (!$section.length) return;

                toggleLaunchChecklistSection($section, $button, !$section.hasClass('is-expanded'));
            });
    };

    const initLaunchChecklistSmoothScroll = function ()
    {
        $(document)
            .off('click.lsdChecklistScroll', '.lsd-launch-checklist-scroll-link')
            .on('click.lsdChecklistScroll', '.lsd-launch-checklist-scroll-link', function (event)
            {
                const href = String($(this).attr('href') || '');
                if (!href || href.charAt(0) !== '#') return;

                const $target = $(href);
                if (!$target.length) return;

                event.preventDefault();

                $('html, body').stop(true).animate({
                    scrollTop: Math.max($target.offset().top - 24, 0)
                }, 350);
            });
    };

    const initChecklistFocusTarget = function ()
    {
        const params = new URLSearchParams(window.location.search || '');
        if (params.get('lsd_checklist_focus') !== '1') return;

        const highlightClass = 'is-checklist-focus-target';
        const tabHighlightClass = 'is-checklist-focus-tab';
        const highlightDuration = 5000;
        const focusSelectorEncoding = params.get('lsd_checklist_focus_target_encoding') || '';
        const rawFocusSelector = params.get('lsd_checklist_focus_target') || '';
        const wrapperSelectors = [
            '.lsd-form-row',
            '.lsd-settings-fields-sub-wrapper',
            '.lsd-settings-fields-wrapper',
            '.lsd-tab-switcher-content',
            '.lsd-settings-form-group',
            '.lsd-payments-form-group',
            '.lsd-auth-form-group',
            '.lsd-launch-checklist-item',
            '.lsd-launch-checklist-section',
            '[id$="_options"]',
            'li',
        ].join(', ');

        const decodeChecklistValue = function (value, encoding)
        {
            if (!value) return '';
            if (encoding !== 'b64' || typeof window.atob !== 'function') return value;

            try
            {
                const normalized = value.replace(/-/g, '+').replace(/_/g, '/');
                const padding = normalized.length % 4 ? '='.repeat(4 - (normalized.length % 4)) : '';

                return window.atob(normalized + padding);
            }
            catch (error)
            {
                return '';
            }
        };

        const getLegacyHashFocusSelector = function ()
        {
            if (rawFocusSelector || typeof window.location.hash !== 'string' || window.location.hash.indexOf('#lsd_') !== 0) return '';

            try
            {
                return decodeURIComponent(window.location.hash);
            }
            catch (error)
            {
                return window.location.hash;
            }
        };

        const legacyHashFocusSelector = getLegacyHashFocusSelector();
        const focusSelector = decodeChecklistValue(rawFocusSelector, focusSelectorEncoding) || legacyHashFocusSelector;
        const hasExplicitFocusTarget = focusSelector !== '';

        const clearHighlight = function ($targets, $tabs)
        {
            $targets.removeClass(highlightClass);
            $tabs.removeClass(tabHighlightClass);
        };

        const clearChecklistFocusQuery = function ()
        {
            params.delete('lsd_checklist_focus');
            params.delete('lsd_checklist_focus_target');
            params.delete('lsd_checklist_focus_target_encoding');

            $('input[name="_wp_http_referer"]').each(function ()
            {
                const $referer = $(this);
                const refererUrl = $referer.val();

                if (typeof refererUrl !== 'string' || refererUrl === '') return;

                try
                {
                    const url = new URL(refererUrl, window.location.origin);

                    url.searchParams.delete('lsd_checklist_focus');
                    url.searchParams.delete('lsd_checklist_focus_target');
                    url.searchParams.delete('lsd_checklist_focus_target_encoding');

                    $referer.val(url.pathname + url.search + url.hash);
                }
                catch (error)
                {
                    // Leave an invalid legacy referrer unchanged.
                }
            });

            if (!(window.history && typeof window.history.replaceState === 'function')) return;

            const query = params.toString();
            const nextUrl = window.location.pathname + (query ? '?' + query : '') + (legacyHashFocusSelector ? '' : window.location.hash);

            window.history.replaceState({}, document.title, nextUrl);
        };

        const scrollIntoViewIfNeeded = function ($targets)
        {
            if (!$targets.length) return;

            const node = $targets.first().get(0);
            if (!node || typeof node.getBoundingClientRect !== 'function') return;

            const rect = node.getBoundingClientRect();
            const viewportHeight = window.innerHeight || document.documentElement.clientHeight || 0;
            const elementIsVisible = rect.top >= 24 && rect.bottom <= viewportHeight - 24;

            if (!elementIsVisible && typeof node.scrollIntoView === 'function')
            {
                node.scrollIntoView({
                    behavior: 'smooth',
                    block: 'center',
                });
            }
        };

        const collectHighlightTargets = function ($elements, resolver)
        {
            if (!$elements.length) return $();

            const nodes = [];
            const seen = new Set();

            $elements.each(function ()
            {
                const $target = resolver($(this)).filter(':visible').first();
                const node = $target.get(0);
                if (!node || seen.has(node)) return;

                seen.add(node);
                nodes.push(node);
            });

            return $(nodes);
        };

        const getSpecificHighlightTarget = function ($element)
        {
            if (!$element.length) return $();

            if ($element.is(wrapperSelectors))
            {
                return $element.first();
            }

            if ($element.is('.select2-container'))
            {
                return $element.first();
            }

            if ($element.is('.select2-selection'))
            {
                return $element.closest('.select2-container').first();
            }

            if ($element.is('input[type="radio"]'))
            {
                const id = $element.attr('id') || '';
                if (id)
                {
                    const $label = $('label[for="' + id + '"]').filter(':visible').first();
                    if ($label.length) return $label;
                }
            }

            if ($element.is('input[type="checkbox"], .lsd-slider'))
            {
                const $switch = $element.closest('.lsd-switch');
                if ($switch.length) return $switch.first();
            }

            if ($element.is('select') && $element.hasClass('select2-hidden-accessible'))
            {
                const $container = $element.nextAll('.select2-container').filter(':visible').first();
                if ($container.length) return $container;
            }

            if ($element.is(':hidden'))
            {
                const id = $element.attr('id') || '';

                if ($element.hasClass('select2-hidden-accessible'))
                {
                    const $container = $element.nextAll('.select2-container').filter(':visible').first();
                    if ($container.length) return $container;
                }

                if (id)
                {
                    const $label = $('label[for="' + id + '"]').filter(':visible').first();
                    if ($label.length) return $label;
                }

                const $switch = $element.closest('.lsd-switch');
                if ($switch.length && $switch.is(':visible')) return $switch.first();
            }

            const $select2Container = $element.closest('.select2-container');
            if ($select2Container.length) return $select2Container.first();

            return $element.first();
        };

        const isPreciseHighlightTarget = function ($element)
        {
            if (!$element.length) return false;
            if ($element.is(wrapperSelectors)) return false;

            return $element.is([
                'input',
                'select',
                'textarea',
                'button',
                'label',
                '.lsd-switch',
                '.select2-container',
                '.select2-selection',
                '[role="button"]',
                '[role="checkbox"]',
                '[role="radio"]',
            ].join(', '));
        };

        const getFocusTargetsFromSelector = function (selector)
        {
            // Checklist targets are IDs/classes, optionally grouped or filtered by visibility.
            if (!/^[#.][A-Za-z0-9_-]+(?::visible)?(?:\s*,\s*[#.][A-Za-z0-9_-]+(?::visible)?)*$/.test(selector)) return $();

            try
            {
                return collectHighlightTargets($(document).find(selector), getSpecificHighlightTarget);
            }
            catch (error)
            {
                return $();
            }
        };

        window.setTimeout(function ()
        {
            if (!hasExplicitFocusTarget)
            {
                clearChecklistFocusQuery();
                return;
            }

            const $resolvedTargets = getFocusTargetsFromSelector(focusSelector);
            const $preciseTargets = $resolvedTargets.filter(function ()
            {
                return isPreciseHighlightTarget($(this));
            });
            const $target = $preciseTargets.length ? $preciseTargets : $resolvedTargets;
            const $tabs = $('.lsd-nav-tab-active, .nav-tab-active');

            if (!$target.length)
            {
                clearChecklistFocusQuery();
                return;
            }

            $target.addClass(highlightClass);
            $tabs.addClass(tabHighlightClass);
            scrollIntoViewIfNeeded($target);

            window.setTimeout(function ()
            {
                clearHighlight($target, $tabs);
            }, highlightDuration);

            clearChecklistFocusQuery();
        }, 250);
    };

    initLaunchChecklistMoreButtons();
    initLaunchChecklistSmoothScroll();
    initChecklistFocusTarget();
    initSeedingPage();
    initSuggestionsMetabox();
});

(function ($)
{
    const bodyClass = 'lsd-announcements-panel-open';
    const privateNotice = '[data-lsd-private-notice-ttl]';
    const pageStartedAt = window.performance.timeOrigin || Date.now() - window.performance.now();
    const $inbox = $('#lsd-announcements-panel');
    const noticeSite = $inbox.attr('data-lsd-private-notice-site');
    const invalidationKey = noticeSite ? 'lsd-private-notices:' + noticeSite : '';
    let lastInvalidation = pageStartedAt;
    let closeTimer = null;
    let expiryTimer = null;

    function elements()
    {
        return {
            $body: $('body'),
            $button: $('.lsd-header-announcements-button'),
            $overlay: $('.lsd-announcements-overlay'),
            $panel: $('#lsd-announcements-panel')
        };
    }

    function openPanel()
    {
        const {$body, $button, $overlay, $panel} = elements();
        if (!$panel.length) return;

        checkPrivateInvalidation();
        removeExpiredPrivateNotices();
        clearTimeout(closeTimer);
        $overlay.add($panel).removeAttr('hidden');
        $panel.attr('aria-hidden', 'false');
        $button.attr('aria-expanded', 'true');

        window.requestAnimationFrame(function ()
        {
            $body.addClass(bodyClass);
            $panel.find('.lsd-announcements-panel-close').trigger('focus');
        });
    }

    function closePanel()
    {
        const {$body, $button, $overlay, $panel} = elements();
        if (!$panel.length) return;

        $body.removeClass(bodyClass);
        $panel.attr('aria-hidden', 'true');
        $button.attr('aria-expanded', 'false');

        clearTimeout(closeTimer);
        closeTimer = setTimeout(function ()
        {
            $overlay.add($panel).attr('hidden', 'hidden');
        }, 300);
    }

    function showMessage(message, type)
    {
        if (!message) return;

        if (typeof window.listdom_notify === 'function')
        {
            window.listdom_notify(message, type || 'lsd-error');
        }
    }

    function switchTab(tab)
    {
        const {$panel} = elements();
        if (!$panel.length) return;

        removeExpiredPrivateNotices();
        $panel.find('[data-lsd-announcements-tab]').each(function ()
        {
            const $tab = $(this);
            const active = $tab.data('lsdAnnouncementsTab') === tab;
            $tab.attr({
                'aria-selected': active ? 'true' : 'false',
                'tabindex': active ? '0' : '-1'
            });

            $tab.closest('.lsd-announcements-panel-tab').toggleClass('lsd-sub-tabs-active', active);
        });

        $panel.find('[data-lsd-announcements-list]').each(function ()
        {
            const $list = $(this);
            const active = $list.data('lsdAnnouncementsList') === tab;
            if (active) $list.removeAttr('hidden');
            else $list.attr('hidden', 'hidden');
        });
    }

    function updateEmptyState($list)
    {
        const hasItems = $list.children('.lsd-announcement-item').length > 0;
        $list.children('.lsd-announcements-empty')
            .prop('hidden', hasItems)
            .toggleClass('lsd-util-hide', hasItems)
            .toggle(!hasItems);
    }

    function updateEmptyStates()
    {
        $('[data-lsd-announcements-list]').each(function ()
        {
            updateEmptyState($(this));
        });
    }

    function updateActiveCount(count)
    {
        const safeCount = Math.max(0, parseInt(count, 10) || 0);
        $('[data-lsd-announcements-count]').text(safeCount);

        const $headerBadge = $('[data-lsd-announcements-header-badge]');
        if (safeCount > 0)
        {
            $headerBadge.text(safeCount).removeAttr('hidden');
        }
        else
        {
            $headerBadge.attr('hidden', 'hidden');
        }
    }

    function visibleActiveCount()
    {
        return $('[data-lsd-announcements-list="active"]').children('.lsd-announcement-item').length;
    }

    function pageElapsed()
    {
        // Measure from navigation so loading the page spends part of the lease,
        // without comparing the browser's clock directly to the site's clock.
        return Math.max(window.performance.now(), Date.now() - pageStartedAt);
    }

    function privateNoticeTimeLeft($item)
    {
        return Number($item.attr('data-lsd-private-notice-ttl')) - pageElapsed();
    }

    function removeExpiredPrivateNotices()
    {
        clearTimeout(expiryTimer);
        let next = Infinity;
        let removed = false;

        $inbox.find(privateNotice).each(function ()
        {
            const $item = $(this);
            const remaining = privateNoticeTimeLeft($item);
            if (remaining > 0) next = Math.min(next, remaining);
            else
            {
                $item.remove();
                removed = true;
            }
        });

        if (removed)
        {
            updateActiveCount(visibleActiveCount());
            updateEmptyStates();
        }

        if (Number.isFinite(next)) expiryTimer = setTimeout(removeExpiredPrivateNotices, Math.ceil(next));
    }

    function insertDismissedItem($item)
    {
        const $list = $('[data-lsd-announcements-list="dismissed"]');
        if (!$list.length) return;

        const createdAt = parseInt($item.data('lsdAnnouncementCreatedAt'), 10) || 0;
        let inserted = false;

        $list.children('.lsd-announcement-item').each(function ()
        {
            const $current = $(this);
            const currentCreatedAt = parseInt($current.data('lsdAnnouncementCreatedAt'), 10) || 0;
            if (createdAt >= currentCreatedAt)
            {
                $item.insertBefore($current);
                inserted = true;
                return false;
            }
        });

        if (!inserted) $item.insertBefore($list.children('.lsd-announcements-empty'));
        updateEmptyState($list);
    }

    function reconcilePrivateNotices(notices, requestedAt)
    {
        $inbox.find(privateNotice).each(function ()
        {
            const $item = $(this);
            const authorized = notices && notices[$item.attr('data-lsd-announcement-id')];
            if (!authorized || !Number.isFinite(authorized.remaining_ms) || authorized.remaining_ms <= 0)
            {
                $item.remove();
                return;
            }

            // Only shorten the existing deadline. Count the entire AJAX
            // request against it, and never restore a card from a past response.
            const deadline = Math.min(Number($item.attr('data-lsd-private-notice-ttl')), requestedAt + authorized.remaining_ms);
            if (!(deadline > pageElapsed()))
            {
                $item.remove();
                return;
            }

            $item.attr('data-lsd-private-notice-ttl', deadline);
            if (authorized.dismissed && $item.parent().is('[data-lsd-announcements-list="active"]'))
            {
                $item.find('[data-lsd-announcement-dismiss]').remove();
                insertDismissedItem($item);
            }
        });

        removeExpiredPrivateNotices();
        updateActiveCount(visibleActiveCount());
        updateEmptyStates();
    }

    function checkPrivateInvalidation()
    {
        if (!invalidationKey) return;
        try
        {
            const invalidatedAt = Number(window.localStorage.getItem(invalidationKey));
            if (invalidatedAt > lastInvalidation)
            {
                lastInvalidation = invalidatedAt;
                reconcilePrivateNotices(null, 0);
            }
        }
        catch (error)
        {
            // Browser storage can be unavailable. The normal lease still applies.
        }
    }

    function publishPrivateInvalidation()
    {
        if (!invalidationKey) return;
        lastInvalidation = Date.now();
        try { window.localStorage.setItem(invalidationKey, String(lastInvalidation)); }
        catch (error) {}
    }

    function dismissPrivateAnnouncement($button, id, nonce)
    {
        checkPrivateInvalidation();
        const $item = $button.closest(privateNotice);
        if (!$item.parent().length || privateNoticeTimeLeft($item) <= 0)
        {
            removeExpiredPrivateNotices();
            return;
        }

        const requestedAt = pageElapsed();
        $button.prop('disabled', true);

        function complete(response)
        {
            checkPrivateInvalidation();
            const data = response && response.data;
            reconcilePrivateNotices(data && data.private_notices, requestedAt);

            if (!response || !response.success)
            {
                showMessage((data && data.message) || window.lsd.i18n_announcements_dismiss_failed);
            }
            $button.prop('disabled', false);
        }

        $.post(window.lsd.ajaxurl, {
            action: 'lsd_announcements_dismiss',
            _wpnonce: nonce,
            id: id,
            private_notice: '1'
        }).done(complete).fail(function (xhr)
        {
            complete(xhr.responseJSON);
        });
    }

    function dismissAnnouncement($button)
    {
        const id = $button.data('lsdAnnouncementDismiss');
        const nonce = window.lsd && window.lsd.announcements_nonce ? window.lsd.announcements_nonce : '';
        if (!id || !nonce) return;

        const $item = $button.closest('.lsd-announcement-item');
        if ($item.is(privateNotice))
        {
            dismissPrivateAnnouncement($button, id, nonce);
            return;
        }
        const $activeList = $item.closest('[data-lsd-announcements-list]');
        const $dismissedItem = $item.clone();

        $button.prop('disabled', true);

        $.post(window.lsd.ajaxurl, {
            action: 'lsd_announcements_dismiss',
            _wpnonce: nonce,
            id: id
        }).done(function (response)
        {
            if (!response || !response.success)
            {
                const message = response && response.data && response.data.message ? response.data.message : '';
                showMessage(message);
                $button.prop('disabled', false);
                return;
            }

            $dismissedItem.find('[data-lsd-announcement-dismiss]').remove();
            $item.slideUp(160, function ()
            {
                $item.remove();
                updateEmptyState($activeList);
                insertDismissedItem($dismissedItem);
                updateActiveCount(visibleActiveCount());
            });
        }).fail(function ()
        {
            showMessage(window.lsd && window.lsd.i18n_announcements_dismiss_failed ? window.lsd.i18n_announcements_dismiss_failed : '');
            $button.prop('disabled', false);
        });
    }

    $(document)
        .on('click', '.lsd-header-announcements-button', function (event)
        {
            event.preventDefault();
            openPanel();
        })
        .on('click', '[data-lsd-announcements-close]', function (event)
        {
            event.preventDefault();
            closePanel();
        })
        .on('click', '[data-lsd-announcements-tab]', function (event)
        {
            event.preventDefault();
            switchTab($(this).data('lsdAnnouncementsTab'));
        })
        .on('click', '[data-lsd-announcement-dismiss]', function (event)
        {
            event.preventDefault();
            dismissAnnouncement($(this));
        })
        .on('keydown', function (event)
        {
            if (event.key === 'Escape') closePanel();
        })
        .on('lsd-private-announcements-invalidated', function ()
        {
            reconcilePrivateNotices(null, 0);
            publishPrivateInvalidation();
        })
        .on('visibilitychange', function ()
        {
            checkPrivateInvalidation();
            removeExpiredPrivateNotices();
        });

    $(window).on('storage', function (event)
    {
        if (event.originalEvent.key === invalidationKey) checkPrivateInvalidation();
    }).on('pageshow focus', function ()
    {
        checkPrivateInvalidation();
        removeExpiredPrivateNotices();
    });

    if ($inbox.is('[data-lsd-private-notice-reconnect]')) publishPrivateInvalidation();
    else checkPrivateInvalidation();
    removeExpiredPrivateNotices();
    updateEmptyStates();
    updateActiveCount(visibleActiveCount());
})(jQuery);

// Webilia Business Data Importer
(function ($)
{
    'use strict';

    window.LSD_Business_Data = {
        init: function (config)
        {
            if (!config) return;

            $(function ()
            {
            const $root = $('#lsd-business-data');
            if (!$root.length || $root.data('lsdBusinessDataInitialized')) return;

            $root.data('lsdBusinessDataInitialized', true);

    const state = {
        selectedCategories: [],
        entry: null,
        map: null,
        marker: null,
        circle: null,
        resultMarkers: null,
        categoryQuery: '',
        categoryCursor: null,
        categoryLoading: false,
        categoryRequest: null,
        categoryVersion: null,
        categoryLabels: {},
        terms: null,
        modalTrigger: null,
        importing: false,
        history: [],
        saveTimer: null,
        pendingPreferences: null,
        savingPreferences: false,
        preferencesErrorShown: false,
        activityToast: null,
        creditsBalance: null,
        creditsBalanceText: null
    };
    const $message = $root.find('[data-business-data-message]');
    const $categories = $root.find('[data-business-data-categories]');
    const $importModal = $root.find('[data-business-data-import-modal]');
    const preferences = config.preferences || {};
    const resultsPerCredit = Math.max(1, parseInt(config.resultsPerCredit, 10) || 5);
    const $showResults = $root.find('[data-business-data-show-results]').prop('checked', Number(preferences.show_results) === 1);

    const request = function (action, data)
    {
        return $.post(config.ajaxurl, $.extend({action: action, _wpnonce: config.nonce}, data || {}));
    };

    const escapeHtml = function (value)
    {
        return $('<div>').text(value || '').html();
    };

    const countLabel = function (count, type, displayCount)
    {
        const canTranslate = typeof wp !== 'undefined' && wp.i18n && typeof wp.i18n._n === 'function' && typeof wp.i18n.sprintf === 'function';
        let singular = '';
        let plural = '';

        if (type === 'results')
        {
            singular = '%d result';
            plural = '%d results';
            if (canTranslate) return wp.i18n.sprintf(wp.i18n._n('%d result', '%d results', count, 'listdom'), count);
        }
        else if (type === 'charged')
        {
            singular = '%d credit charged';
            plural = '%d credits charged';
            if (canTranslate) return wp.i18n.sprintf(wp.i18n._n('%d credit charged', '%d credits charged', count, 'listdom'), count);
        }
        else if (type === 'remaining')
        {
            singular = '%d credit remaining';
            plural = '%d credits remaining';
            if (canTranslate)
            {
                const translation = wp.i18n._n('%d credit remaining', '%d credits remaining', count, 'listdom');
                if (displayCount !== undefined) return wp.i18n.sprintf(translation.replace(/%(\d+\$)?d/g, '%$1s'), displayCount);

                return wp.i18n.sprintf(translation, count);
            }
        }
        else if (type === 'credits')
        {
            singular = '%d credit';
            plural = '%d credits';
            if (canTranslate) return wp.i18n.sprintf(wp.i18n._n('%d credit', '%d credits', count, 'listdom'), count);
        }

        return (count === 1 ? singular : plural).replace('%d', displayCount === undefined ? count : displayCount);
    };

    const categoryLabel = function (code)
    {
        if (state.categoryLabels[code]) return state.categoryLabels[code];

        return String(code || '').split('_').map(function (word, index)
        {
            return index > 0 && ['and', 'or', 'of', 'the'].indexOf(word) !== -1 ? word : word.charAt(0).toUpperCase() + word.slice(1);
        }).join(' ');
    };

    const websiteUrl = function (value)
    {
        const website = String(value || '').trim();
        if (!website) return '';

        try
        {
            const url = new URL(/^[a-z][a-z\d+.-]*:/i.test(website) ? website : 'https://' + website);
            return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : '';
        }
        catch (error) { return ''; }
    };

    const notify = function (text, type, options)
    {
        if (text && typeof window.listdom_notify === 'function') return window.listdom_notify(text, type || 'lsd-info', options || {});
        return null;
    };

    const showMessage = function (text, type)
    {
        $message.text(text || '');
        if (text) notify(text, type || 'lsd-error');
    };

    const startActivity = function (text)
    {
        $message.text(text);
        state.activityToast = notify(text, 'lsd-in-progress', {hideTime: 0, progress: false});
    };

    const finishActivity = function (text, type)
    {
        if (state.activityToast) state.activityToast.dismiss();
        state.activityToast = null;
        showMessage(text, type);
    };

    const stopActivity = function ()
    {
        if (state.activityToast) state.activityToast.dismiss();
        state.activityToast = null;
        $message.text('');
    };

    const uuid = function ()
    {
        return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (character)
        {
            const random = Math.random() * 16 | 0;
            const value = character === 'x' ? random : (random & 3 | 8);

            return value.toString(16);
        });
    };

    const maxAffordableResults = function ()
    {
        return state.creditsBalance === null ? 100 : Math.min(100, Math.max(0, Math.floor(state.creditsBalance) * resultsPerCredit));
    };

    const updateResultLimit = function ()
    {
        const maximum = maxAffordableResults();
        const $limit = $root.find('#lsd-business-data-limit').attr('max', Math.max(1, maximum));
        if (maximum > 0 && Number($limit.val()) > maximum) $limit.val(maximum);

        const $help = $root.find('[data-business-data-limit-help]');
        const balanceText = state.creditsBalanceText === null ? state.creditsBalance : state.creditsBalanceText;
        $help.prop('hidden', maximum === 0 || maximum >= 100).text(maximum > 0 && maximum < 100
            ? config.strings.limitForCredits.replace('%1$d', balanceText).replace('%2$d', maximum) : '');
    };

    const setBalanceState = function (balance, balanceText)
    {
        const $workspace = $root.find('[data-business-data-search-workspace]');
        const showWorkspace = config.connected && config.mapEnabled && (balance === null || balance >= 1 || !!state.entry);
        $root.find('[data-business-data-checking]').prop('hidden', true);
        $root.find('[data-business-data-no-credits]').prop('hidden', balance === null || balance >= 1);
        $root.find('[data-business-data-balance-error]').prop('hidden', balance !== null);
        $root.find('[data-business-data-map-disabled]').prop('hidden', balance === null || balance < 1 || config.mapEnabled);
        $workspace.prop('hidden', !showWorkspace);
        $root.find('[data-business-data-search]').prop('disabled', !config.connected || (balance !== null && balance < 1));
        state.creditsBalance = balance;
        if (balanceText !== undefined) state.creditsBalanceText = String(balanceText);
        else if (balance === null) state.creditsBalanceText = null;

        if (showWorkspace)
        {
            if (!state.map)
            {
                initializeMap();
                searchCategories('');
            }
            else state.map.invalidateSize();
        }
        updateResultLimit();
    };

    const showBalance = function (value)
    {
        $root.find('[data-business-data-balance-value]').text(value).prop('hidden', false);
        $root.find('[data-business-data-balance-loader]').prop('hidden', true);
    };

    const refreshBalance = function ()
    {
        $root.find('[data-business-data-balance-value]').prop('hidden', true);
        $root.find('[data-business-data-balance-loader]').prop('hidden', false);
        $root.find('[data-business-data-checking]').prop('hidden', false);
        $root.find('[data-business-data-no-credits], [data-business-data-balance-error]').prop('hidden', true);
        request('lsd_business_data_balance').done(function (response)
        {
            if (response.success)
            {
                const balance = Math.max(0, Number(response.credits_balance) || 0);
                showBalance(response.credits_balance);
                setBalanceState(balance, response.credits_balance);
                return;
            }

            showBalance('—');
            $root.find('[data-business-data-balance-error-message]').text(response.message || config.strings.balanceUnavailable);
            setBalanceState(null);
        }).fail(function (xhr)
        {
            showBalance('—');
            $root.find('[data-business-data-balance-error-message]').text((xhr.responseJSON || {}).message || config.strings.balanceUnavailable);
            setBalanceState(null);
        });
    };

    const flushPreferences = function ()
    {
        if (state.savingPreferences || !state.pendingPreferences) return;

        const values = state.pendingPreferences;
        state.pendingPreferences = null;
        state.savingPreferences = true;
        request('lsd_business_data_save_preferences', values)
            .done(function () { state.preferencesErrorShown = false; })
            .fail(function ()
            {
                if (!state.pendingPreferences && !state.preferencesErrorShown)
                {
                    showMessage(config.strings.preferencesFailed);
                    state.preferencesErrorShown = true;
                }
            })
            .always(function ()
            {
                state.savingPreferences = false;
                flushPreferences();
            });
    };

    const savePreferences = function ()
    {
        if (!state.map || !state.marker) return;

        const settings = normalizeSearchInputs();
        const center = state.map.getCenter().wrap();
        const marker = state.marker.getLatLng().wrap();
        state.pendingPreferences = {
            latitude: center.lat,
            longitude: center.lng,
            marker_latitude: marker.lat,
            marker_longitude: marker.lng,
            zoom: state.map.getZoom(),
            radius_km: settings.radius,
            limit: settings.limit,
            show_results: $showResults.prop('checked') ? 1 : 0
        };
        flushPreferences();
    };

    const scheduleSavePreferences = function ()
    {
        window.clearTimeout(state.saveTimer);
        state.saveTimer = window.setTimeout(savePreferences, 350);
    };

    const updateCircle = function ()
    {
        if (!state.marker) return;

        const radius = Math.max(.1, Math.min(50, parseFloat($root.find('#lsd-business-data-radius').val()) || 25));
        state.circle.setLatLng(state.marker.getLatLng()).setRadius(radius * 1000);
    };

    const normalizeSearchInputs = function ()
    {
        const $radius = $root.find('#lsd-business-data-radius');
        const $limit = $root.find('#lsd-business-data-limit');
        const radiusValue = $radius.val();
        const limitValue = $limit.val();
        const parsedRadius = Number(radiusValue);
        const parsedLimit = Number(limitValue);
        const radius = radiusValue !== '' && Number.isFinite(parsedRadius) ? Math.min(50, Math.max(.1, Math.round(parsedRadius * 10) / 10)) : 25;
        const limit = Math.min(Math.max(1, maxAffordableResults()), limitValue !== '' && Number.isFinite(parsedLimit) ? Math.max(1, Math.round(parsedLimit)) : 20);

        $radius.val(radius);
        $limit.val(limit);
        updateCircle();

        return {radius: radius, limit: limit};
    };

    const renderMapResults = function (fitBounds)
    {
        if (!state.map || !state.resultMarkers) return;

        state.resultMarkers.clearLayers();
        if (state.map.hasLayer(state.resultMarkers)) state.map.removeLayer(state.resultMarkers);
        if (!$showResults.prop('checked') || !state.entry) return;

        const icon = new L.Icon.Default({className: 'lsd-business-data-result-pin'});
        const markers = (state.entry.places || []).map(function (place)
        {
            if (place.latitude === null || place.latitude === undefined || place.longitude === null || place.longitude === undefined) return null;
            const latitude = Number(place.latitude);
            const longitude = Number(place.longitude);
            if (!Number.isFinite(latitude) || !Number.isFinite(longitude) || latitude < -90 || latitude > 90 || longitude < -180 || longitude > 180) return null;

            const name = String(place.name || config.strings.untitledBusiness);
            return L.marker([latitude, longitude], {icon: icon, title: name, bubblingMouseEvents: false}).bindPopup(escapeHtml(name));
        }).filter(Boolean);

        if (!markers.length) return;
        markers.forEach(function (marker) { state.resultMarkers.addLayer(marker); });
        state.resultMarkers.addTo(state.map);

        if (fitBounds)
        {
            const bounds = L.latLngBounds(markers.map(function (marker) { return marker.getLatLng(); }));
            state.map.fitBounds(bounds.pad(.12), {maxZoom: 14});
        }
    };

    const initializeMap = function ()
    {
        const latitude = parseFloat(preferences.latitude);
        const longitude = parseFloat(preferences.longitude);
        const center = [Number.isFinite(latitude) && latitude >= -90 && latitude <= 90 ? latitude : config.center.lat,
            Number.isFinite(longitude) && longitude >= -180 && longitude <= 180 ? longitude : config.center.lng];
        const markerLatitude = parseFloat(preferences.marker_latitude);
        const markerLongitude = parseFloat(preferences.marker_longitude);
        const markerCenter = [Number.isFinite(markerLatitude) && markerLatitude >= -90 && markerLatitude <= 90 ? markerLatitude : center[0],
            Number.isFinite(markerLongitude) && markerLongitude >= -180 && markerLongitude <= 180 ? markerLongitude : center[1]];
        const zoom = parseInt(preferences.zoom, 10);
        const radius = parseFloat(preferences.radius_km);
        const limit = parseInt(preferences.limit, 10);
        // Older map/radius saves also stored the former default limit of 100.
        const legacyDefaultLimit = limit === 100 && !preferences.limit_default_version;
        $root.find('#lsd-business-data-radius').val(Number.isFinite(radius) && radius > 0 && radius <= 50 ? radius : 25);
        $root.find('#lsd-business-data-limit').val(legacyDefaultLimit ? 20 : (Number.isInteger(limit) && limit >= 1 && limit <= 100 ? limit : 20));
        state.map = L.map('lsd-business-data-map', {minZoom: 1, maxZoom: 18}).setView(center, Number.isInteger(zoom) && zoom >= 1 && zoom <= 18 ? zoom : config.center.zoom || 12);

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap contributors'
        }).addTo(state.map);

        state.marker = L.marker(markerCenter, {draggable: true}).addTo(state.map);
        state.circle = L.circle(markerCenter, {radius: 25000, color: '#2271b1', fillOpacity: .08}).addTo(state.map);
        state.resultMarkers = typeof L.markerClusterGroup === 'function'
            ? L.markerClusterGroup({showCoverageOnHover: false})
            : L.layerGroup();
        updateCircle();
        state.marker.on('drag', updateCircle);
        state.marker.on('dragend', scheduleSavePreferences);
        state.map.on('moveend', scheduleSavePreferences);
        state.map.on('click', function (event)
        {
            state.marker.setLatLng(event.latlng);
            updateCircle();
            scheduleSavePreferences();
        });

        if (typeof ResizeObserver !== 'undefined') new ResizeObserver(function () { state.map.invalidateSize(); }).observe(document.getElementById('lsd-business-data-map'));
    };

    const renderCategories = function (categories, append)
    {
        const html = categories.map(function (item)
        {
            state.categoryLabels[item.code] = item.label;
            return '<button type="button" data-code="' + escapeHtml(item.code) + '" data-label="' + escapeHtml(item.label) + '">' + escapeHtml(item.label) + ' <small>(' + escapeHtml(item.code) + ')</small></button>';
        }).join('');

        $categories.find('.lsd-business-data-category-status').remove();
        if (append) $categories.append(html);
        else $categories.html(html || '<p>' + escapeHtml(config.strings.categoryEmpty) + '</p>');
    };

    const renderSelected = function ()
    {
        $root.find('[data-business-data-selected]').html(state.selectedCategories.map(function (item)
        {
            return '<button type="button" data-remove-category="' + escapeHtml(item.code) + '">× ' + escapeHtml(item.label) + '</button>';
        }).join(''));
    };

    const searchCategories = function (query, append, refresh)
    {
        if (state.categoryLoading && append) return;
        if (!append)
        {
            if (state.categoryRequest) state.categoryRequest.abort();
            state.categoryQuery = query;
            state.categoryCursor = null;
            if (!refresh) $categories.empty().scrollTop(0);
            if (query.length === 1)
            {
                $categories.html('<p>' + escapeHtml(config.strings.categoryPrompt) + '</p>');
                return;
            }
        }

        state.categoryLoading = true;
        $categories.append('<p class="lsd-business-data-category-status">' + escapeHtml(config.strings.categoryLoading) + '</p>');
        const pending = request('lsd_business_data_categories', {q: query, limit: 100, cursor: append ? state.categoryCursor : '', refresh: refresh ? 1 : 0});
        state.categoryRequest = pending;
        pending.done(function (response)
        {
            if (state.categoryRequest !== pending || query !== state.categoryQuery) return;
            if (response.success)
            {
                const data = response.data || {};
                const version = String(data.taxonomy_version || '');
                if (state.categoryVersion && version && version !== state.categoryVersion)
                {
                    state.selectedCategories = [];
                    state.categoryLabels = {};
                    renderSelected();
                }
                if (version) state.categoryVersion = version;
                state.categoryCursor = data.next_cursor || null;
                renderCategories(data.categories || [], append);
                if (refresh) $categories.scrollTop(0);
            }
            else showMessage(response.message || config.strings.categoriesUnavailable);
        }).fail(function (xhr, status)
        {
            if (status !== 'abort' && state.categoryRequest === pending && query === state.categoryQuery) showMessage((xhr.responseJSON || {}).message || config.strings.categoriesUnavailable);
        }).always(function ()
        {
            if (state.categoryRequest === pending)
            {
                state.categoryLoading = false;
                state.categoryRequest = null;
                $categories.find('.lsd-business-data-category-status').remove();
            }
        });
    };

    const updateSelectionCount = function ()
    {
        const selected = $root.find('[data-place-id]:checked').length;
        const total = $root.find('[data-place-id]').length;
        $root.find('[data-business-data-next]').text(config.strings.nextDrafts.replace('%d', selected)).prop('disabled', selected === 0);
        $importModal.find('[data-business-data-import]').text(config.strings.createDrafts.replace('%d', selected)).prop('disabled', selected === 0 || !state.terms || state.importing);
        $importModal.find('[data-business-data-import-summary]').text(config.strings.selectedBusinesses.replace('%d', selected));
        $root.find('[data-business-data-select-all]').prop('checked', total > 0 && selected === total);
    };

    const renderEntry = function (entry)
    {
        state.entry = entry;
                    const canImport = entry.channel !== 'ability';
                    $root.find('[data-business-data-select-all]').parent().prop('hidden', !canImport);
                    $root.find('[data-business-data-next]').prop('hidden', !canImport);
        const search = entry.request || {};
        const latitude = search.latitude === undefined || search.latitude === null || search.latitude === '' ? NaN : Number(search.latitude);
        const longitude = search.longitude === undefined || search.longitude === null || search.longitude === '' ? NaN : Number(search.longitude);
        const radius = Number(search.radius_km);
        if (state.map && state.marker && Number.isFinite(latitude) && latitude >= -90 && latitude <= 90
            && Number.isFinite(longitude) && longitude >= -180 && longitude <= 180)
        {
            state.marker.setLatLng([latitude, longitude]);
            state.map.setView([latitude, longitude], state.map.getZoom());
        }
        if (Number.isFinite(radius) && radius > 0 && radius <= 50)
        {
            $root.find('#lsd-business-data-radius').val(radius);
        }
        updateCircle();
        setBalanceState(state.creditsBalance);
        renderMapResults(true);

        const places = entry.places || [];
        const meta = entry.meta || {};
        $root.find('[data-business-data-import-result]').prop('hidden', true);
        const $resultsWrap = $root.find('.lsd-business-data-results-wrap').prop('hidden', false);
        const resultCount = Number(meta.result_count ?? places.length);
        const creditsCharged = Number(meta.credits_charged || 0);
        const creditsRemainingText = String(meta.credits_balance ?? 0);
        const creditsRemaining = Number(creditsRemainingText || 0);
        $root.find('[data-business-data-meta]').text([
            countLabel(resultCount, 'results'),
            countLabel(creditsCharged, 'charged'),
            countLabel(creditsRemaining, 'remaining', creditsRemainingText)
        ].join(' · '));
        $root.find('[data-business-data-results]').html(places.map(function (place)
        {
            const category = String(place.primary_category || place.category || '');
            const status = String(place.operating_status || '');
            const website = websiteUrl(place.website);
            const categoryHtml = category ? '<span class="lsd-business-data-result-category">' + escapeHtml(categoryLabel(category)) + ' <small>(' + escapeHtml(category) + ')</small></span>' : '';
            const distanceHtml = place.distance_meters !== null && place.distance_meters !== undefined ? '<span>' + escapeHtml(config.strings.metersAway.replace('%d', Math.round(place.distance_meters))) + '</span>' : '';
            const websiteHtml = website ? '<a href="' + escapeHtml(website) + '" target="_blank" rel="nofollow noopener noreferrer">' + escapeHtml(place.website) + '</a>' : '';
            const statusLabel = {open: config.strings.operatingOpen, temporarily_closed: config.strings.operatingTemporarilyClosed, permanently_closed: config.strings.operatingPermanentlyClosed}[status];

                        const title = '<strong>' + escapeHtml(place.name || config.strings.untitledBusiness) + '</strong>';
                        const titleHtml = canImport
                            ? '<label class="lsd-business-data-result-title"><input type="checkbox" data-place-id="' + escapeHtml(place.id) + '">' + title + '</label>'
                            : '<div class="lsd-business-data-result-title">' + title + '</div>';
                        return '<article>' + titleHtml
                + '<div class="lsd-business-data-result-details">'
                + (place.address ? '<div class="lsd-business-data-result-address">' + escapeHtml(place.address) + '</div>' : '')
                + (place.brand && place.brand.name ? '<div>' + escapeHtml(place.brand.name) + '</div>' : '')
                + (categoryHtml || distanceHtml || statusLabel ? '<div class="lsd-business-data-result-category-line">' + [categoryHtml, distanceHtml, statusLabel ? '<span>' + escapeHtml(statusLabel) + '</span>' : ''].filter(Boolean).join(' · ') + '</div>' : '')
                + (place.phone || place.email || websiteHtml ? '<div class="lsd-business-data-result-contacts">' + (place.phone ? '<span>' + escapeHtml(place.phone) + '</span>' : '') + (place.email ? '<span>' + escapeHtml(place.email) + '</span>' : '') + websiteHtml + '</div>' : '')
                + '</div></article>';
        }).join('') || '<p>' + escapeHtml(config.strings.noResults) + '</p>');
        $resultsWrap.find('.lsd-business-data-results-scroll').scrollTop(0);
        updateSelectionCount();
    };

    const showImportSummary = function (created, updated, skipped)
    {
        const $summary = $root.find('[data-business-data-import-result]');
        const names = Object.create(null);
        (state.entry.places || []).forEach(function (place) { names[place.id] = place.name || place.id; });
        const details = function (items, title, linkLabel)
        {
            if (!items.length) return '';

            return '<section><h4>' + escapeHtml(title) + '</h4><div class="lsd-business-data-import-result-list">' + items.map(function (item)
            {
                const link = item.edit_url ? '<a href="' + escapeHtml(item.edit_url) + '">' + escapeHtml(linkLabel) + '</a>' : '';
                return '<div><span><strong>' + escapeHtml(names[item.id] || item.id) + '</strong>' + (item.reason ? '<small>' + escapeHtml(item.reason) + '</small>' : '') + '</span>' + link + '</div>';
            }).join('') + '</div></section>';
        };
        const changed = created.length + updated.length;
        const title = changed ? (skipped.length ? config.strings.importPartialTitle : created.length && updated.length ? config.strings.importMixedTitle : created.length ? config.strings.importSuccessTitle : config.strings.importUpdatedTitle) : config.strings.importFailedTitle;
        const description = changed ? (skipped.length ? config.strings.importPartialDescription : created.length && updated.length ? config.strings.importMixedDescription : created.length ? config.strings.importSuccessDescription : config.strings.importUpdatedDescription) : config.strings.importFailedDescription;

        $summary.toggleClass('has-skips', skipped.length > 0).find('[data-business-data-import-result-title]').text(title);
        $summary.find('.lsd-business-data-import-result-icon .lsd-icon').toggleClass('fa-check', skipped.length === 0).toggleClass('fa-exclamation-triangle', skipped.length > 0);
        $summary.find('[data-business-data-import-result-description]').text(description);
        $summary.find('[data-business-data-created-count]').text(created.length);
        $summary.find('[data-business-data-updated-count]').text(updated.length);
        $summary.find('[data-business-data-skipped-count]').text(skipped.length);
        $summary.find('[data-business-data-import-result-details]').html(
            details(created, config.strings.createdDetails, config.strings.editDraft) +
            details(updated, config.strings.updatedDetails, config.strings.editListing) +
            details(skipped, config.strings.skippedDetails, config.strings.reviewListing)
        );
        $root.find('.lsd-business-data-results-wrap').prop('hidden', true);
        $summary.prop('hidden', false);
        $summary.find('[data-business-data-import-result-title]')[0].focus({preventScroll: true});
        $summary[0].scrollIntoView({behavior: 'smooth', block: 'start'});
    };

    const renderTermLists = function ()
    {
        Object.keys(state.terms || {}).forEach(function (key)
        {
            const $list = $importModal.find('[data-business-data-term-list="' + key + '"]');
            const terms = state.terms[key] || [];
            $list.html(terms.map(function (term)
            {
                return '<label><input type="checkbox" value="' + escapeHtml(term.id) + '"> <span>' + escapeHtml(term.label) + '</span></label>';
            }).join('') || '<p>' + escapeHtml(config.strings.noTerms) + '</p>');
        });
        $importModal.find('[data-business-data-terms-status]').removeClass('is-error').text('');
        updateSelectionCount();
    };

    const loadTerms = function ()
    {
        if (state.terms) return updateSelectionCount();

        $importModal.find('[data-business-data-terms-status]').removeClass('is-error').text(config.strings.loadingTerms);
        request('lsd_business_data_terms').done(function (response)
        {
            if (!response.success)
            {
                $importModal.find('[data-business-data-terms-status]').addClass('is-error').text(response.message || config.strings.termsUnavailable);
                return;
            }
            state.terms = response.terms || {};
            renderTermLists();
        }).fail(function (xhr)
        {
            $importModal.find('[data-business-data-terms-status]').addClass('is-error').text((xhr.responseJSON || {}).message || config.strings.termsUnavailable);
        });
    };

    const closeImportModal = function ()
    {
        if (state.importing) return;
        $importModal.css('display', '').attr('aria-hidden', 'true');
        $('body').removeClass('lsd-modal-scroll-locked');
        if (state.modalTrigger) state.modalTrigger.focus();
    };

    const selectedTermIds = function ()
    {
        const selected = {};
        ['categories', 'locations', 'features', 'tags', 'labels'].forEach(function (key)
        {
            selected[key] = $importModal.find('[data-business-data-term-list="' + key + '"] input:checked').map(function () { return Number(this.value); }).get();
        });
        return selected;
    };

    const loadHistory = function ()
    {
        request('lsd_business_data_history').done(function (response)
        {
            if (!response.success) return showMessage(response.message || config.strings.historyUnavailable);
            const history = response.history || [];
            const canDeleteHistory = !!response.can_delete_history;
            $root.find('[data-business-data-history]').html(history.map(function (entry)
            {
                const meta = entry.meta || {};

                const categories = (entry.request.categories || []).map(categoryLabel).join(', ');

                const resultCount = Number(meta.result_count || 0);
                const creditsCharged = Number(meta.credits_charged || 0);
                const details = [new Date(entry.created_at * 1000).toLocaleString(), countLabel(resultCount, 'results'), countLabel(creditsCharged, 'credits')].join(' · ');
                const deleteAction = canDeleteHistory ? '<div class="lsd-business-data-history-actions"><button type="button" class="lsd-secondary-button lsd-business-data-history-delete" data-clear-history="' + escapeHtml(entry.id) + '" aria-label="' + escapeHtml(config.strings.removeSearch) + '" title="' + escapeHtml(config.strings.removeSearch) + '"><i class="lsd-icon fas fa-trash-alt" aria-hidden="true"></i></button></div>' : '';
                return '<div class="lsd-business-data-history-item"><div class="lsd-business-data-history-details"><a href="#lsd-business-data-results" class="lsd-business-data-history-title" data-open-history="' + escapeHtml(entry.id) + '"><strong>' + escapeHtml(categories) + '</strong></a><span>' + escapeHtml(details) + '</span></div>' + deleteAction + '</div>';
            }).join('') || '<p>' + escapeHtml(config.strings.noRecentSearches) + '</p>');
            state.history = history;
            $root.find('.lsd-business-data-history-wrap').prop('hidden', !config.connected && history.length === 0);
            $root.find('[data-business-data-clear-history]').prop('hidden', !canDeleteHistory || history.length === 0);
        }).fail(function () { showMessage(config.strings.historyUnavailable); });
    };

    let categorySearchTimer;
    $root.on('click', '[data-business-data-refresh-categories]', function ()
    {
        const $button = $(this).prop('disabled', true).attr('aria-busy', 'true');
        $button.find('i').addClass('fa-spin');
        window.clearTimeout(categorySearchTimer);
        $root.find('#lsd-business-data-category-search').val('');
        searchCategories('', false, true);
        if (state.categoryRequest) state.categoryRequest.always(function ()
        {
            $button.prop('disabled', false).removeAttr('aria-busy');
            $button.find('i').removeClass('fa-spin');
        });
    });

    $root.on('input', '#lsd-business-data-category-search', function ()
    {
        const value = $(this).val().trim();
        window.clearTimeout(categorySearchTimer);
        categorySearchTimer = window.setTimeout(function () { searchCategories(value, false); }, 250);
    });

    $categories.on('scroll', function ()
    {
        if (state.categoryCursor && !state.categoryLoading && this.scrollTop + this.clientHeight >= this.scrollHeight - 50) searchCategories(state.categoryQuery, true);
    });

    $root.on('click', '[data-business-data-categories] button', function ()
    {
        const code = $(this).data('code');
        const label = $(this).data('label');
        if (state.selectedCategories.some(function (item) { return item.code === code; })) return;
        if (state.selectedCategories.length >= 5) return showMessage(config.strings.maxCategories);

        state.selectedCategories.push({code: code, label: label});
        renderSelected();
    });

    $root.on('click', '[data-remove-category]', function ()
    {
        const code = $(this).data('remove-category');
        state.selectedCategories = state.selectedCategories.filter(function (item) { return item.code !== code; });
        renderSelected();
    });

    $root.on('input', '#lsd-business-data-radius', updateCircle);
    $root.on('change', '#lsd-business-data-radius, #lsd-business-data-limit', function ()
    {
        normalizeSearchInputs();
        scheduleSavePreferences();
    });

    $root.on('change', '[data-business-data-show-results]', function ()
    {
        renderMapResults(true);
        scheduleSavePreferences();
    });

    $root.on('click', '[data-business-data-search]', function ()
    {
        if ((state.creditsBalance !== null && state.creditsBalance < 1) || !state.marker) return;
        if (!state.selectedCategories.length) return showMessage(config.strings.selectCategory);

        const settings = normalizeSearchInputs();
        const $button = $(this).prop('disabled', true);
        const point = state.marker.getLatLng().wrap();
        startActivity(config.strings.searching);
        request('lsd_business_data_search', {
            categories: state.selectedCategories.map(function (item) { return item.code; }),
            latitude: point.lat,
            longitude: point.lng,
            radius_km: settings.radius,
            limit: settings.limit,
            idempotency_key: uuid()
        }).done(function (response)
        {
            if (response.success)
            {
                const appliedLimit = Number((response.entry.request || {}).limit);
                if (Number.isInteger(appliedLimit) && appliedLimit > 0) $root.find('#lsd-business-data-limit').val(appliedLimit);
                renderEntry(response.entry);
                const remaining = (response.entry.meta || {}).credits_balance;
                if (remaining !== undefined)
                {
                    showBalance(remaining);
                    setBalanceState(Math.max(0, Number(remaining) || 0), remaining);
                }
                loadHistory();
                finishActivity(config.strings.searchComplete, 'lsd-success');
            }
            else finishActivity(response.message || config.strings.searchFailed, 'lsd-error');
        }).fail(function (xhr)
        {
            const error = xhr.responseJSON || {};
            if (xhr.status === 402 && Number.isFinite(Number(error.credits_balance)))
            {
                const balance = Math.max(0, Number(error.credits_balance));
                showBalance(error.credits_balance);
                setBalanceState(balance, error.credits_balance);
            }
            finishActivity(error.message || config.strings.searchFailed, 'lsd-error');
        }).always(function ()
        {
            $button.prop('disabled', state.creditsBalance !== null && state.creditsBalance < 1);
        });
    });

    $root.on('change', '[data-business-data-select-all]', function ()
    {
        $root.find('[data-place-id]').prop('checked', this.checked);
        updateSelectionCount();
    });

    $root.on('change', '[data-place-id]', updateSelectionCount);

    $root.on('click', '[data-business-data-next]', function ()
    {
        if (!state.entry || !$root.find('[data-place-id]:checked').length) return showMessage(config.strings.selectBusiness);
        state.modalTrigger = this;
        $importModal.css('display', 'flex').attr('aria-hidden', 'false');
        $('body').addClass('lsd-modal-scroll-locked');
        $importModal.find('[data-business-data-terms-status]').removeClass('is-error').text('');
        updateSelectionCount();
        loadTerms();
        $importModal.find('[data-business-data-modal-close]').first().trigger('focus');
    });

    $importModal.on('click', '[data-business-data-modal-close]', closeImportModal);
    $importModal.on('click', function (event)
    {
        if (event.target === this) closeImportModal();
    });
    $importModal.on('keydown', function (event)
    {
        if (event.key === 'Escape') closeImportModal();
        if (event.key !== 'Tab') return;

        const $focusable = $importModal.find('button:not(:disabled), input:not(:disabled)').filter(':visible');
        if (!$focusable.length) return;
        if (event.shiftKey && document.activeElement === $focusable[0])
        {
            event.preventDefault();
            $focusable[$focusable.length - 1].focus();
        }
        else if (!event.shiftKey && document.activeElement === $focusable[$focusable.length - 1])
        {
            event.preventDefault();
            $focusable[0].focus();
        }
    });
    $importModal.on('change', '[data-business-data-auto-category]', function ()
    {
        $importModal.find('.lsd-business-data-manual-categories').prop('hidden', this.checked);
        $importModal.find('[data-business-data-terms-status]').removeClass('is-error').text('');
    });
    $importModal.on('input', '[data-business-data-term-search]', function ()
    {
        const query = String($(this).val() || '').toLowerCase().trim();
        $(this).siblings('.lsd-business-data-term-list').find('label').each(function ()
        {
            $(this).toggle($(this).text().toLowerCase().indexOf(query) !== -1);
        });
    });

    $root.on('click', '[data-business-data-import]', function ()
    {
        if (!state.entry || !state.terms || state.importing) return;

        const ids = $root.find('[data-place-id]:checked').map(function () { return $(this).data('place-id'); }).get();
        if (!ids.length) return showMessage(config.strings.selectBusiness);
        const autoCategory = $importModal.find('[data-business-data-auto-category]').prop('checked');
        const enrichExisting = $importModal.find('[data-business-data-enrich-existing]').prop('checked');
        const terms = selectedTermIds();
        if (!autoCategory && !terms.categories.length)
        {
            $importModal.find('[data-business-data-terms-status]').addClass('is-error').text(config.strings.selectManualCategory);
            return;
        }

        $(this).prop('disabled', true);
        state.importing = true;
        $importModal.find('[data-business-data-modal-close]').prop('disabled', true);
        $importModal.find('[data-business-data-terms-status]').removeClass('is-error').text(config.strings.importing);
        const batches = [];
        while (ids.length) batches.push(ids.splice(0, 20));
        startActivity(config.strings.importing);

        const created = [];
        const updated = [];
        const skipped = [];
        const skipBatch = function (batch, reason)
        {
            batch.forEach(function (id) { skipped.push({id: id, reason: reason}); });
        };
        const next = function ()
        {
            const batch = batches.shift();
            if (!batch)
            {
                state.importing = false;
                $importModal.find('[data-business-data-modal-close]').prop('disabled', false);
                $importModal.find('[data-business-data-terms-status]').text('');
                stopActivity();
                closeImportModal();
                showImportSummary(created, updated, skipped);
                updateSelectionCount();
                loadHistory();
                return;
            }

            request('lsd_business_data_import', {history_id: state.entry.id, place_ids: batch, auto_category: autoCategory ? 1 : 0, enrich_existing: enrichExisting ? 1 : 0, terms: terms}).done(function (response)
            {
                if (response.success)
                {
                    const batchCreated = response.created || [];
                    const batchUpdated = response.updated || [];
                    const batchSkipped = response.skipped || [];
                    const reported = Object.create(null);
                    batchCreated.concat(batchUpdated, batchSkipped).forEach(function (item) { reported[item.id] = true; });
                    created.push.apply(created, batchCreated);
                    updated.push.apply(updated, batchUpdated);
                    skipped.push.apply(skipped, batchSkipped);
                    skipBatch(batch.filter(function (id) { return !reported[id]; }), config.strings.importFailed);
                }
                else skipBatch(batch, response.message || config.strings.importFailed);

                next();
            }).fail(function (xhr)
            {
                skipBatch(batch, (xhr.responseJSON || {}).message || config.strings.importFailed);
                next();
            });
        };

        next();
    });

    $root.on('click', '[data-open-history]', function (event)
    {
        event.preventDefault();
        const id = $(this).data('open-history');
        const entry = (state.history || []).filter(function (item) { return item.id === id; })[0];
        if (entry)
        {
            renderEntry(entry);
            notify(config.strings.openSaved, 'lsd-info');
            $root.find('.lsd-business-data-results-wrap')[0].scrollIntoView({behavior: 'smooth', block: 'start'});
        }
    });

    $root.on('click', '[data-clear-history], [data-business-data-clear-history]', async function ()
    {
        const id = $(this).data('clear-history') || '';
        const accepted = await window.WebiliaUI.modal.confirm({
            title: window.lsd.i18n_confirm_title,
            message: id ? config.strings.removeConfirm : config.strings.clearConfirm,
            confirmLabel: config.strings.confirm,
            cancelLabel: config.strings.cancel,
            closeLabel: window.lsd.i18n_dialog_close,
            danger: true
        });
        if (!accepted) return;

        request('lsd_business_data_clear_history', {id: id}).done(function (response)
        {
            if (!response.success) return showMessage(response.message || config.strings.historyFailed);
            if (state.entry && (!id || state.entry.id === id))
            {
                state.entry = null;
                $root.find('.lsd-business-data-results-wrap').prop('hidden', true);
                renderMapResults(false);
                setBalanceState(state.creditsBalance);
            }
            loadHistory();
            notify(config.strings.historyRemoved, 'lsd-success');
        }).fail(function (xhr) { showMessage((xhr.responseJSON || {}).message || config.strings.historyFailed); });
    });

            $root.on('click', '[data-business-data-retry-balance]', refreshBalance);
            if (config.connected) refreshBalance();
            loadHistory();
            });
        }
    };

    if (window.lsdBusinessDataConfig) window.LSD_Business_Data.init(window.lsdBusinessDataConfig);
})(jQuery);

// Scope deactivation feedback icons to Webilia UI.
(function ($)
{
    $(function ()
    {
        $('#web-dfd-wrapper-listdom, #web-dfd-wrapper-listdom-pro').addClass('wui');
    });
})(jQuery);

// Show Stats choices only while Analytics is enabled.
(function ($)
{
    $(function ()
    {
        const $enabled = $('#lsd_stats_analytics_enabled');
        if (!$enabled.length) return;

        const $options = $('#lsd_panel_addons_stats [data-lsd-stats-option]');
        function syncStatsOptions()
        {
            $options.prop('hidden', !$enabled.prop('checked'));
        }

        $enabled.on('change', syncStatsOptions);
        syncStatsOptions();
    });
})(jQuery);

// Claim Payment Settings
(function ($)
{
    $(function ()
    {
        const $payment_time = $('#lsd_addons_claim_payment_time');
        const $approval_behavior = $('#lsd_addons_claim_approval_behavior');
        if (!$payment_time.length || !$approval_behavior.length) return;

        const $auto_approval = $approval_behavior.find('option[value="auto"]');
        const $products = $('#lsd_addons_claim_products_row');
        const $products_notice = $('#lsd_addons_claim_products_notice');
        const $no_payment = $('.lsd-claim-payment-none');
        const $payment_unavailable = $('.lsd-claim-payment-unavailable');

        const sync_claim_payment_options = function ()
        {
            const after_approval = $payment_time.val() === 'after';
            const no_payment = $payment_time.val() === 'none';

            $auto_approval.prop('disabled', after_approval);
            if (after_approval && $approval_behavior.val() === 'auto') $approval_behavior.val('manual');

            $products.toggleClass('lsd-util-hide', no_payment);
            $products_notice.toggleClass('lsd-util-hide', no_payment);
            $no_payment.toggleClass('lsd-util-hide', !no_payment);
            $payment_unavailable.toggleClass('lsd-util-hide', no_payment);
        };

        $payment_time.on('change', sync_claim_payment_options);
        sync_claim_payment_options();
    });
})(jQuery);


// Fixed account-security sections share dashboard-menu styling, with their own editor lifecycle.
jQuery(function ($)
{
    const $list = $('.lsd-security-sections');
    if (!$list.length) return;

    function saveEditors($scope, remove = false)
    {
        $scope.find('.lsd-security-description-editor').each(function ()
        {
            const editor = typeof tinymce !== 'undefined' ? tinymce.get(this.id) : null;
            if (editor) editor.save();
            if (remove && editor && window.wp && wp.editor) wp.editor.remove(this.id);
        });
    }

    function openEditors($scope)
    {
        if (!window.wp || !wp.editor || !wp.editor.initialize) return;
        $scope.find('.lsd-dashboard-menu-content:visible .lsd-security-description-editor').each(function ()
        {
            if (typeof tinymce !== 'undefined' && tinymce.get(this.id)) return;
            wp.editor.initialize(this.id, {
                tinymce: {
                    wpautop: true,
                    menubar: false,
                    toolbar1: 'bold italic bullist numlist link unlink undo redo',
                    toolbar2: '',
                    plugins: 'lists,wordpress,wplink',
                    valid_elements: 'p,br,strong/b,em/i,ul,ol,li,a[href|title]',
                    setup: function (editor)
                    {
                        editor.on('change', function ()
                        {
                            editor.save();
                            $('#' + editor.id).trigger('change');
                        });
                    }
                },
                quicktags: false
            });
        });
    }

    $list.sortable({
        items: '> .lsd-dashboard-menu-item',
        cancel: 'button, input, textarea, .lsd-dashboard-menu-content',
        tolerance: 'pointer',
        appendTo: 'body',
        helper: function (_, $item)
        {
            saveEditors($item, true);
            const $helper = $item.clone(false).addClass('lsd-sort-helper');
            $helper.find('[id]').removeAttr('id');
            return $helper.css({width: $item.outerWidth(), boxSizing: 'border-box'});
        },
        start: function ()
        {
            saveEditors($list, true);
        },
        stop: function ()
        {
            openEditors($list);
            $list.trigger('change');
        }
    });

    $list.on('click', '.lsd-security-section-expand', function ()
    {
        const $button = $(this);
        const $item = $button.closest('.lsd-dashboard-menu-item');
        const $panel = $item.find('.lsd-dashboard-menu-content');
        const open = $button.attr('aria-expanded') !== 'true';
        if (!open) saveEditors($item, true);
        $panel.toggleClass('lsd-util-hide', !open);
        $button.attr('aria-expanded', open ? 'true' : 'false');
        $button.find('i').toggleClass('fa-chevron-down', !open).toggleClass('fa-chevron-up', open);
        if (open) openEditors($item);
    });

    $list.on('click', '.lsd-security-section-toggle', function ()
    {
        const $button = $(this);
        const $item = $button.closest('.lsd-dashboard-menu-item');
        const $status = $item.find('.lsd-dashboard-menu-status').first();
        const enabled = $status.val() !== '1';
        $status.val(enabled ? '1' : '0').trigger('change');
        $button.attr('aria-pressed', enabled ? 'true' : 'false');
        $button.find('i').toggleClass('fa-check-circle', enabled).toggleClass('fa-minus-circle', !enabled);
        $item.toggleClass('lsd-dashboard-menu-item-disabled', !enabled);
        $item.find('.lsd-security-feature-fields').toggleClass('lsd-util-hide', !enabled);
    });

    $list.on('input change', '.lsd-security-section-heading', function ()
    {
        const $item = $(this).closest('.lsd-dashboard-menu-item');
        const original = $item.attr('data-default-heading');
        const heading = $(this).val().trim() || original;
        $item.find('.lsd-security-section-title').text(heading);
        $item.find('.lsd-dashboard-menu-default-label').toggleClass('lsd-util-hide', heading === original);
    });

    $list.on('click', '.lsd-security-section-reset', function ()
    {
        const $item = $(this).closest('.lsd-dashboard-menu-item');
        $item.find('.lsd-security-section-heading').val($item.attr('data-default-heading')).trigger('input');
        const $description = $item.find('.lsd-security-description-editor');
        const text = $item.attr('data-default-description');
        $description.val(text).trigger('change');
        const editor = typeof tinymce !== 'undefined' ? tinymce.get($description.attr('id')) : null;
        if (editor)
        {
            editor.setContent(text);
            editor.save();
        }
    });

    window.listdomSecuritySections = {save: function () { saveEditors($list); }};
});

// Explain the optional authentication link only when its destination is selected.
jQuery(function ($) {
    const $page = $('#lsd_security_page');
    if (!$page.length) return;
    function syncSecurityLinkGuide() {
        $('#lsd_security_link_guide').toggleClass('lsd-util-hide', !$page.val());
    }
    $page.on('change', syncSecurityLinkGuide);
    syncSecurityLinkGuide();
});
