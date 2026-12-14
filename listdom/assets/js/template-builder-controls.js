(function ($, window, document) {
    'use strict';

    const own = (value, key) => Object.prototype.hasOwnProperty.call(value || {}, key);
    const clone = (value) => value === undefined ? undefined : JSON.parse(JSON.stringify(value));
    const responsive = (value) => value && typeof value === 'object' && ['desktop', 'tablet', 'mobile'].some((device) => own(value, device));
    const empty = (value) => value === '' || value === null || value === undefined;

    const controls = {
        definitions: {},
        prototypes: {},
        fragments: {},
        values: {},
        types: {},

        /** Override the optional rendering, prototype, value, preparation, or lifecycle behavior of a control. */
        register(type, implementation) {
            this.types[type] = { ...this.types[type], ...implementation };
        },

        load() {
            if (this.loaded) return;
            const node = document.getElementById('lsd-template-controls');
            if (!node) throw new Error('Template Builder control configuration is missing.');
            const configuration = JSON.parse(node.textContent);
            this.definitions = configuration.definitions;
            this.prototypes = configuration.prototypes;
            this.values = configuration.values || {};
            this.loaded = true;
        },

        template(name) {
            const template = document.querySelector('[data-lsd-editor-template="' + name + '"]');
            if (!template) throw new Error('Unknown editor template: ' + name);
            return $(template.content.cloneNode(true)).children();
        },

        normalize(value) {
            if (value === true) return '1';
            if (value === false) return '0';
            const text = String(value ?? '').trim().toLowerCase();
            if (['true', 'yes', 'on', 'checked'].includes(text)) return '1';
            if (['false', 'no', 'off', 'unchecked'].includes(text)) return '0';
            return text;
        },

        matches(condition, values) {
            const results = Object.keys(condition || {}).filter((key) => key !== 'relation').map((key) => {
                const current = Array.isArray(values[key]) ? values[key] : [values[key]];
                const expected = Array.isArray(condition[key]) ? condition[key] : [condition[key]];
                return current.some((value) => expected.some((item) => this.normalize(value) === this.normalize(item)));
            });
            return this.normalize(condition?.relation) === 'or' ? !results.length || results.some(Boolean) : results.every(Boolean);
        },

        condition($node, condition, values) {
            if (!condition || !Object.keys(condition).length) return;
            $node.attr('data-lsd-control-condition', JSON.stringify(condition));
            if (!this.matches(condition, values)) $node.hide().attr('data-lsd-condition-hidden', '1');
        },

        settings(type, id, saved) {
            this.load();
            const values = clone(saved || {});
            const prepared = this.values[id] || {};
            Object.keys(prepared).forEach((scope) => {
                if (!values[scope]) values[scope] = {};
                Object.keys(prepared[scope]).forEach((key) => {
                    const entry = prepared[scope][key];
                    if (own(values[scope], key) === entry.present && JSON.stringify(values[scope][key] ?? null) === JSON.stringify(entry.source)) {
                        values[scope][key] = clone(entry.value);
                    }
                });
            });
            const definition = this.definitions[type];
            if (!definition) throw new Error('Unknown element controls: ' + type);
            Object.keys(definition).forEach((scope) => {
                if (!values[scope]) values[scope] = {};
                Object.values(definition[scope]).forEach((section) => {
                    (section.fields || []).forEach((field) => {
                        if ((!own(values[scope], field.id) || values[scope][field.id] === '') && own(field, 'default')) values[scope][field.id] = clone(field.default);
                    });
                });
            });
            return values;
        },

        panels(type, id, saved) {
            const values = this.settings(type, id, saved);
            const panels = {};
            Object.keys(this.definitions[type]).forEach((scope) => {
                const $panel = this.template('panel').attr('data-lsd-element-key', type);
                let active = false;
                Object.entries(this.definitions[type][scope]).forEach(([key, section]) => {
                    const $section = this.section(type, id, scope, key, section, values[scope]);
                    if (!active && !$section.is('[data-lsd-condition-hidden]')) {
                        $section.children('.lsd-accordion-title').addClass('lsd-accordion-active');
                        $section.children('.lsd-accordion-panel').addClass('lsd-accordion-open');
                        active = true;
                    } else $section.children('.lsd-accordion-panel').hide();
                    $panel.append($section);
                });
                panels[scope] = $panel.children().length ? $panel : $();
            });
            return panels;
        },

        section(type, id, scope, key, section, values) {
            const $section = this.template('section');
            const panelId = id + '-' + scope + '-' + key + '-panel';
            $section.attr('id', id + '-' + scope + '-' + key).addClass(section.class || '');
            $section.find('[data-lsd-editor-label]').text(section.label || '');
            if (!section.responsive) $section.find('[data-lsd-responsive-icon]').remove();
            $section.children('.lsd-accordion-title').attr('data-lsd-accordion-target', '#' + panelId);
            $section.children('.lsd-accordion-panel').attr('id', panelId);
            this.condition($section, section.condition, values);
            const $body = $section.find('.lsd-template-editor-settings-inner-section');
            const fields = section.fields || [];
            const tabs = section.tabs || {};
            const append = ($target, field) => $target.append(this.field(field, values[field.id], 'lsd[template_elements][' + type + '][' + field.id + ']', id + '-' + scope + '-' + field.id, values));
            fields.filter((field) => !tabs[field.control_tabs]?.tabs?.[field.control_tab]).forEach((field) => append($body, field));
            Object.entries(tabs).forEach(([groupId, group]) => {
                const groupKey = id + '-' + scope + '-' + key + '-' + groupId;
                const $tabs = this.template('tabs').attr('data-for', '.lsd-template-editor-settings-tab-content-' + groupKey);
                $body.append($tabs);
                let active = false;
                Object.entries(group.tabs || {}).forEach(([tabId, tab]) => {
                    const children = fields.filter((field) => field.control_tabs === groupId && field.control_tab === tabId);
                    if (!children.length) return;
                    const tabKey = groupKey + '-' + tabId;
                    const $tab = this.template('tab').attr('data-tab', tabKey);
                    $tab.find('a').text(tab.label || tabId);
                    const $content = this.template('tab-panel').attr('id', 'lsd-tab-switcher-' + tabKey + '-content').addClass('lsd-template-editor-settings-tab-content-' + groupKey);
                    this.condition($tab, tab.condition, values);
                    this.condition($content, tab.condition, values);
                    if (!active && !$tab.is('[data-lsd-condition-hidden]')) {
                        $tab.addClass('lsd-sub-tabs-active');
                        $content.addClass('lsd-tab-switcher-content-active');
                        active = true;
                    }
                    children.forEach((field) => append($content, field));
                    $tabs.append($tab);
                    $body.append($content);
                });
            });
            return $section;
        },

        field(field, value, name, id, siblings) {
            const type = field.type || 'text';
            const implementation = this.types[type] || {};
            const $row = this.template(implementation.template || 'field');
            $row.find('[data-lsd-editor-label]').text(field.label || '');
            $row.find('[data-lsd-editor-description]').text(field.description || '').toggle(!!field.description);
            if (!field.label || implementation.label === false) $row.find('[data-lsd-editor-label]').remove();
            const $wrapper = $row.find('.lsd-template-editor-settings-field').first();
            const $condition = $wrapper.length ? $wrapper : $row;
            $condition.attr('data-lsd-control-id', field.id);
            this.condition($row, field.condition, siblings);
            if (value === undefined) value = clone(field.default);
            const $input = $row.find('[data-lsd-editor-input]');
            if (!$input.length) return $row;
            if (field.responsive) {
                ['desktop', 'tablet', 'mobile'].forEach((device) => {
                    const $device = this.template('device').attr('data-lsd-responsive', device);
                    const explicit = responsive(value) && own(value, device);
                    if (explicit) $device.attr('data-lsd-responsive-explicit', '1');
                    const desktop = responsive(value) ? (value.desktop ?? value.tablet ?? value.mobile) : value;
                    let current = responsive(value) ? value[device] : value;
                    if (device !== 'desktop' && empty(current)) current = desktop;
                    if (desktop && current && typeof desktop === 'object' && typeof current === 'object') {
                        current = { ...desktop, ...Object.fromEntries(Object.entries(current).filter(([, part]) => !empty(part))) };
                    }
                    let placeholder = '';
                    if (device !== 'desktop' && !explicit && !implementation.inherit && (typeof desktop === 'string' || typeof desktop === 'number')) {
                        current = '';
                        placeholder = String(desktop);
                    }
                    $device.append(this.input(field, current, name + '[' + device + ']', id + '-' + device, placeholder));
                    $input.append($device);
                });
            } else $input.append(this.input(field, value, name, id));
            const inputId = $input.find('input[id], select[id], textarea[id], button[id]').first().attr('id');
            if (inputId) $row.find('[data-lsd-editor-label]').first().attr('for', inputId);
            return $row;
        },

        repeater(field, value, name, id) {
            const $repeater = this.template('repeater').attr({ 'data-lsd-repeater-name': name, 'data-lsd-repeater-id-base': id });
            const item = (row, index) => {
                const $item = this.template('repeater-item').attr('data-lsd-repeater-value', JSON.stringify(row));
                (field.fields || []).forEach((part) => {
                    $item.find('.lsd-template-editor-repeater__fields').first().append(this.field(part, row[part.id], name + '[' + index + '][' + part.id + ']', id + '_' + index + '_' + part.id, row).addClass('lsd-template-editor-repeater__field'));
                });
                return $item;
            };
            const rows = Array.isArray(value) ? value : [];
            rows.forEach((row, index) => $repeater.children('.lsd-template-editor-repeater__items').append(item(row, index)));
            $repeater.children('[data-lsd-repeater-template]').append(item({}, '__INDEX__'));
            return $repeater;
        },

        input(field, value, name, id, placeholder = '') {
            const type = field.type || 'text';
            const implementation = this.types[type] || {};
            if (implementation.value) value = implementation.value(value, field);
            const $body = $('<div>').addClass('lsd-template-editor-settings-field-' + type).attr('data-lsd-editor-type', type);
            if (implementation.render) return $body.append(implementation.render(field, value, name, id));
            const prototype = implementation.prototype ? implementation.prototype(field, value) : field.prototype;
            if (!own(this.prototypes, prototype)) throw new Error('Missing control prototype: ' + type);

            // Parse each inert prototype once and mark only nodes with instance-bound attributes.
            if (!this.fragments[prototype]) {
                const template = document.createElement('template');
                template.innerHTML = this.prototypes[prototype];
                template.content.querySelectorAll('*').forEach((node) => {
                    if (Array.from(node.attributes).some((attribute) => attribute.value.includes('lsd_control'))) node.setAttribute('data-lsd-control-bind', '');
                });
                this.fragments[prototype] = template.content;
            }
            $body.append(this.fragments[prototype].cloneNode(true));
            $body.find('[data-lsd-control-bind]').each(function () {
                for (const attribute of Array.from(this.attributes)) {
                    if (!attribute.value.includes('lsd_control')) continue;
                    $(this).attr(attribute.name, attribute.value.replaceAll('lsd_control', attribute.name === 'name' ? name : id));
                }
                $(this).removeAttr('data-lsd-control-bind');
            });
            if (implementation.prepare) implementation.prepare($body, field, value, name);
            $body.find('input[name], select[name], textarea[name], button[name]').each(function () {
                const $field = $(this);
                const suffix = ($field.attr('name') || '').slice(name.length);
                const parts = Array.from(suffix.matchAll(/\[([^\]]*)\]/g), (match) => match[1]).filter(Boolean);
                let current = value;
                for (const part of parts) {
                    if (current && typeof current === 'object') current = current[part];
                    else if (part === 'unit' && !empty(current)) current = 'px';
                    else if (part !== 'value') current = undefined;
                }
                if (current === undefined || current === null) return;
                if ($field.is(':checkbox, :radio')) {
                    $field.prop('checked', Array.isArray(current) ? current.map(String).includes(String($field.val())) : controls.normalize(current) === controls.normalize($field.val()));
                } else if ($field.is('input[type="hidden"]') && $body.find('input[type="checkbox"]').filter(function () { return this.name === $field.attr('name'); }).length) {
                    return;
                } else {
                    $field.val(current);
                    // Native single selects use their first option when a saved option is unavailable.
                    if ($field.is('select:not([multiple])') && $field.prop('selectedIndex') === -1) $field.prop('selectedIndex', 0);
                }
                if (placeholder && $field.is('input:not([type="hidden"]), textarea')) $field.attr('placeholder', field.placeholder || placeholder);
            });

            // Let the shared backend initializer derive link state from the hydrated values.
            $body.find('[data-lsd-chain-toggle]').removeAttr('data-lsd-chain-state');

            return $body;
        },

        initialize($scope) {
            $scope.find('[data-lsd-editor-type]').each((index, node) => {
                const $node = $(node);
                if ($node.closest('[data-lsd-repeater-template]').length || $node.data('lsdControlMounted')) return;
                $node.data('lsdControlMounted', true);
                const implementation = this.types[$node.attr('data-lsd-editor-type')];
                if (implementation?.initialize) implementation.initialize($node);
            });
        },

        destroy($scope) {
            $scope.find('[data-lsd-editor-type]').each((index, node) => {
                const $node = $(node);
                if (!$node.data('lsdControlMounted')) return;
                const implementation = this.types[$node.attr('data-lsd-editor-type')];
                if (implementation?.destroy) implementation.destroy($node);
                $node.removeData('lsdControlMounted');
            });
        },

        changes(target, previous, next) {
            Object.keys(next).forEach((key) => {
                if (JSON.stringify(previous?.[key]) === JSON.stringify(next[key])) return;
                if (next[key] && typeof next[key] === 'object' && !Array.isArray(next[key])) {
                    if (!target[key] || typeof target[key] !== 'object' || Array.isArray(target[key])) {
                        target[key] = previous?.[key] && typeof previous[key] === 'object' && !Array.isArray(previous[key]) ? clone(previous[key]) : {};
                    }
                    this.changes(target[key], previous?.[key] || {}, next[key]);
                } else target[key] = clone(next[key]);
            });
            return target;
        }
    };

    controls.register('select', {
        inherit: true,
        prepare($body, field, value, name) {
            const $select = $body.children('select');
            if (field.options) {
                $select.empty();
                if (field.show_empty) $select.append($('<option>', { value: '' }).text(field.empty_label || '-----'));
                (field.optionOrder || Object.keys(field.options)).forEach((key) => {
                    const option = field.options[key];
                    const $option = $('<option>', { value: key }).text(typeof option === 'object' ? option.label : option);
                    if (option && typeof option === 'object') Object.entries(option.attributes || {}).forEach(([key, value]) => $option.attr(key, value));
                    $select.append($option);
                });
            }
            if (field.multiple) $select.prop('multiple', true).attr('name', name + '[]').addClass('lsd-template-editor-select2');
        }
    });
    controls.register('checkboxes', {
        prepare($body, field, value, name) {
            $body.find('input[type="checkbox"]').attr('name', name + '[]');
        }
    });
    controls.register('colorpicker', {
        prepare($body, field) {
            $body.find('.lsd-colorpicker').attr('data-default-color', typeof field.default === 'string' ? field.default : '');
        }
    });
    controls.register('unit_number', {
        value(value, field) {
            if (typeof value !== 'string') return value;
            const match = value.match(/^(-?(?:\d+|\d*\.\d+))(px|em|rem|%|vw|vh)$/);
            return match ? { value: match[1], unit: match[2] } : { value, unit: field.unit || 'px' };
        }
    });
    controls.register('gap', {
        value(value) {
            return value !== undefined && value !== null && typeof value !== 'object' ? { row: value, column: value } : value;
        }
    });
    controls.register('margin', {
        inherit: true,
        prototype(field, value) {
            return typeof value === 'string' && value !== '' ? field.textPrototype : field.prototype;
        }
    });
    controls.register('border', {
        value(value) {
            if (value === undefined || value === null) return value;
            const border = typeof value === 'object' ? { ...value } : { radius: value };
            ['radius_top_left', 'radius_top_right', 'radius_bottom_right', 'radius_bottom_left'].forEach((key) => {
                if (!own(border, key)) border[key] = border.radius ?? 0;
            });
            return border;
        }
    });
    controls.register('repeater', { render: controls.repeater.bind(controls) });
    controls.register('subsection_title', { template: 'heading' });
    ['switcher', 'iconpicker', 'shortcodes'].forEach((type) => controls.register(type, { inherit: true }));
    ['iconset_align', 'iconset_direction', 'iconset_justify', 'iconset_wrap'].forEach((type) => controls.register(type, {
        inherit: true,
        label: false,
        prepare($body, field) {
            if (!field.label) return;
            const $control = $body.find('[data-lsd-iconset]');
            $control.prepend($('<label>', { for: $control.find('input[id]').attr('id') }).text(field.label));
        }
    }));

    window.LsdTemplateControls = controls;
})(jQuery, window, document);
