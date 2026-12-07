(function(wp, settings) {
    if (!settings || !wp || !wp.blocks || !wp.element) return;

    var editor = wp.blockEditor || wp.editor;
    if (!editor) return;

    /** Restore units for numeric values saved by an older size control. */
    function canonicalLegacyUnit(value, unit) {
        if (!unit) return value;
        if (typeof value === 'number') return value + unit;
        if (typeof value === 'string' && value !== '' && Number.isFinite(Number(value))) return value + unit;
        if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
        var converted = {};
        Object.keys(value).forEach(function(key) { converted[key] = canonicalLegacyUnit(value[key], unit); });
        return converted;
    }

    /** Prefer customized values when a removed attribute is still saved. */
    function canonicalSource(attributes, control) {
        var value = attributes[control.id];
        var primaryCustom = value !== undefined && JSON.stringify(value) !== JSON.stringify(control.default);
        if (!primaryCustom && control.legacyIds) {
            control.legacyIds.some(function(id) {
                if (attributes[id] === undefined) return false;
                if (value !== undefined && JSON.stringify(attributes[id]) === JSON.stringify(control.default)) return false;
                value = canonicalLegacyUnit(attributes[id], control.legacyUnit);
                return true;
            });
        }
        if (control.legacyComponents) {
            value = Object.assign({}, value || {});
            Object.keys(control.legacyComponents).forEach(function(field) {
                var component = control.legacyComponents[field];
                var old = attributes[component.id];
                if (old === undefined) return;
                (control.responsive || ['desktop']).forEach(function(device) {
                    var part = old && typeof old === 'object' && old[device] ? old[device].normal
                        : (device === 'desktop' ? old : undefined);
                    if (part === undefined || part === null || part === '') return;
                    if (part && typeof part === 'object' && part.size !== undefined) part = part.size + (part.unit || 'px');
                    part = canonicalLegacyUnit(part, component.unit);
                    value[device] = Object.assign({}, value[device] || {});
                    value[device].normal = Object.assign({}, value[device].normal || {});
                    if (value[device].normal[field] === undefined || value[device].normal[field] === '') value[device].normal[field] = part;
                });
            });
        }
        return value;
    }

    /** Read a scalar or device and state-specific canonical value. */
    function canonicalValue(attributes, control, device, state) {
        var value = canonicalSource(attributes, control);
        if (!control.responsive && (!control.states || (control.states.length === 1 && control.states[0] === 'normal'))) return value;
        return value && value[device] ? value[device][state] : undefined;
    }

    /** Evaluate a control's visibility against current block attributes. */
    function canonicalVisible(attributes, control) {
        var condition = control.condition;
        if (!condition) return true;
        return canonicalMatches(attributes, condition);
    }

    /** Match nested canonical conditions against the saved attributes. */
    function canonicalMatches(attributes, condition) {
        if (condition.not) return !canonicalMatches(attributes, condition.not);
        if (condition.all) return condition.all.every(function(rule) { return canonicalMatches(attributes, rule); });
        if (condition.any) return condition.any.some(function(rule) { return canonicalMatches(attributes, rule); });
        var source = attributes[condition.control];
        if (source && typeof source === 'object' && !Array.isArray(source) && source.desktop) source = source.desktop.normal;
        var expected = condition.value;
        switch (condition.operator || 'eq') {
            case 'eq': return source === expected;
            case 'neq': return source !== expected;
            case 'in': return Array.isArray(expected) && expected.indexOf(source) !== -1;
            case 'not_in': return Array.isArray(expected) && expected.indexOf(source) === -1;
            case 'truthy': return !!source;
        }
        return false;
    }

    /** Render native Inspector inputs for scalar, compound, and repeater values. */
    function canonicalInput(field, value, onChange, key, number) {
        if (field.component === 'Notice')
            return wp.element.createElement(wp.components.Notice, { key: key, status: 'info', isDismissible: false }, field.description || field.label);
        if (field.component === 'Heading')
            return wp.element.createElement(wp.components.BaseControl.VisualLabel, { key: key }, field.label);

        if (field.component === 'UnitControl') {
            var UnitControl = editor.__experimentalUnitControl || wp.components.__experimentalUnitControl;
            if (UnitControl) {
                var units = (field.units || []).map(function(unit) { return { value: unit, label: unit }; });
                var unitProps = { key: key, label: field.label, value: value, onChange: onChange };
                if (units.length) unitProps.units = units;
                if (field.min !== undefined) unitProps.min = field.min;
                if (field.max !== undefined) unitProps.max = field.max;
                if (field.step !== undefined) unitProps.step = field.step;
                if (field.description) unitProps.help = field.description;
                return wp.element.createElement(UnitControl, unitProps);
            }
            field = Object.assign({}, field, { component: 'TextControl' });
        }

        if (field.component === 'ColorPicker') {
            // Standalone color fields need a dropdown outside WordPress's ToolsPanel.
            var ColorControl = editor.__experimentalColorGradientControl;
            if (ColorControl && wp.components.Dropdown && wp.components.ColorIndicator)
                return wp.element.createElement('div', {
                    key: key, className: 'block-editor-color-gradient-item block-editor-tools-panel-color-gradient-settings__item'
                }, wp.element.createElement(wp.components.Dropdown, {
                    className: 'block-editor-tools-panel-color-gradient-settings__dropdown',
                    popoverProps: { placement: 'left-start', offset: 36, shift: true },
                    renderToggle: function(toggle) {
                        return wp.element.createElement(wp.components.Button, {
                            className: 'block-editor-panel-color-gradient-settings__dropdown' + (toggle.isOpen ? ' is-open' : ''),
                            __next40pxDefaultSize: true, 'aria-expanded': toggle.isOpen, onClick: toggle.onToggle
                        }, wp.element.createElement(wp.components.__experimentalHStack || 'div', {
                            justify: 'flex-start'
                        }, wp.element.createElement(wp.components.ColorIndicator, {
                            className: 'block-editor-panel-color-gradient-settings__color-indicator', colorValue: value
                        }), wp.element.createElement(wp.components.FlexItem || 'span', {
                            className: 'block-editor-panel-color-gradient-settings__color-name'
                        }, field.label)));
                    },
                    renderContent: function() {
                        return wp.element.createElement('div', {
                            className: 'block-editor-panel-color-gradient-settings__dropdown-content'
                        }, wp.element.createElement('div', {
                            className: 'block-editor-color-gradient-control__panel'
                        }, wp.element.createElement(ColorControl, {
                            label: field.label, colorValue: value, onColorChange: onChange,
                            clearable: true, enableAlpha: true, showTitle: false, disableCustomGradients: true
                        })));
                    }
                }));

            return wp.element.createElement('fieldset', { key: key },
                wp.element.createElement('legend', null, field.label),
                wp.element.createElement(wp.components.ColorPicker, {
                    color: value || undefined, enableAlpha: true, onChange: onChange
                }),
                wp.element.createElement(wp.components.Button, {
                    variant: 'tertiary', disabled: !value, onClick: function() { onChange(undefined); }
                }, settings.canonicalClear));
        }

        if (field.component === 'BoxControl') {
            var BoxControl = wp.components.BoxControl || wp.components.__experimentalBoxControl;
            if (BoxControl) {
                var box = value && typeof value === 'object' ? value : {};
                var sides = ['top', 'right', 'bottom', 'left'];
                var values = {};
                sides.forEach(function(side) {
                    values[side] = typeof box[side] === 'number' ? String(box[side]) : box[side];
                });

                return wp.element.createElement(BoxControl, {
                    key: key, label: field.label, values: values,
                    inputProps: field.id.indexOf('margin') !== -1 ? {} : { min: 0 },
                    onChange: function(next) {
                        var updated = Object.assign({}, box, next);
                        if (field.fields.some(function(part) { return part.id === 'linked'; }))
                            updated.linked = sides.every(function(side) { return updated[side] === updated.top; });
                        onChange(updated);
                    }
                });
            }
            field = Object.assign({}, field, { component: 'CompoundControl' });
        }

        if (field.component === 'BorderRadiusControl') {
            var BorderRadiusControl = editor.__experimentalBorderRadiusControl;
            if (BorderRadiusControl) {
                var radius = value && typeof value === 'object' ? value : {};
                return wp.element.createElement(BorderRadiusControl, {
                    key: key,
                    values: { topLeft: radius.top, topRight: radius.right,
                        bottomRight: radius.bottom, bottomLeft: radius.left },
                    onChange: function(next) {
                        var corners = typeof next === 'string'
                            ? { topLeft: next, topRight: next, bottomRight: next, bottomLeft: next } : next || {};
                        var updated = Object.assign({}, radius, {
                            top: corners.topLeft, right: corners.topRight,
                            bottom: corners.bottomRight, left: corners.bottomLeft
                        });
                        if (field.fields.some(function(part) { return part.id === 'linked'; }))
                            updated.linked = ['right', 'bottom', 'left'].every(function(side) { return updated[side] === updated.top; });
                        onChange(updated);
                    }
                });
            }
            field = Object.assign({}, field, { component: 'CompoundControl' });
        }

        // Render nested controls with their saved row or compound values.
        if (field.component === 'CompoundControl') {
            var compound = value && typeof value === 'object' ? value : {};
            var parts = field.fields.map(function(part) {
                if (part.condition && !canonicalMatches(compound, part.condition)) return null;
                return canonicalInput(part, compound[part.id], function(next) {
                    var updated = Object.assign({}, compound);
                    updated[part.id] = next;
                    if (field.linkedFields && field.linkedFields.indexOf(part.id) !== -1 && compound.linked)
                        field.linkedFields.forEach(function(side) { updated[side] = next; });
                    if (field.linkedFields && part.id === 'linked' && next) {
                        var first = field.linkedFields.map(function(side) { return compound[side]; })
                            .find(function(side) { return side !== undefined && side !== ''; });
                        if (first !== undefined) field.linkedFields.forEach(function(side) { updated[side] = first; });
                    }
                    onChange(updated);
                }, key + part.id, part.number);
            });

            return wp.element.createElement(wp.components.BaseControl, { key: key, label: field.label }, parts);
        }
        if (field.component === 'RepeaterControl') {
            var rows = Array.isArray(value) ? value : [];
            var items = rows.map(function(row, index) {
                var parts = field.fields.map(function(part) {
                    if (part.condition && !canonicalMatches(row, part.condition)) return null;
                    return canonicalInput(part, row[part.id], function(next) {
                        var updated = rows.slice();
                        updated[index] = Object.assign({}, row);
                        updated[index][part.id] = next;
                        onChange(updated);
                    }, key + index + part.id, part.number);
                });
                parts.push(wp.element.createElement(wp.components.Button, { key: key + index + 'remove', onClick: function() {
                    onChange(rows.filter(function(item, position) { return position !== index; }));
                } }, settings.canonicalRemove));
                return wp.element.createElement(wp.components.PanelBody, {
                    key: key + index, title: field.label + ' ' + (index + 1), initialOpen: false
                }, parts);
            });
            items.push(wp.element.createElement(wp.components.Button, { key: key + 'add', onClick: function() {
                var row = {};
                field.fields.forEach(function(part) { if (part.default !== undefined) row[part.id] = part.default; });
                onChange(rows.concat([row]));
            } }, settings.canonicalAdd));

            return wp.element.createElement(wp.components.BaseControl, { key: key, label: field.label }, items);
        }
        if (field.component === 'RichText') {
            var richText = (wp.blockEditor || wp.editor || {}).RichText;
            if (!richText) throw new Error('The WordPress RichText editor is unavailable for ' + field.id + '.');
            return wp.element.createElement(wp.components.BaseControl, { key: key, label: field.label },
                wp.element.createElement(richText, { tagName: 'div', multiline: 'p', value: value || '', onChange: onChange, 'aria-label': field.label }));
        }
        if (field.component === 'MultiChoiceControl') {
            var selected = Array.isArray(value) ? value : [];
            return wp.element.createElement(wp.components.BaseControl, { key: key, label: field.label },
                Object.keys(field.options || {}).map(function(option) {
                    return wp.element.createElement(wp.components.CheckboxControl, {
                        key: key + option,
                        label: field.options[option],
                        checked: selected.indexOf(option) !== -1,
                        onChange: function(checked) {
                            onChange(checked ? selected.concat([option]) : selected.filter(function(item) { return item !== option; }));
                        }
                    });
                }));
        }

        // Configure scalar fields and numeric limits.
        var config = { key: key, label: field.label, value: value, onChange: function(next) {
            if ((field.component === 'TextControl' || field.component === 'RangeControl') && number) {
                next = next === '' || !Number.isFinite(Number(next)) ? undefined : Number(next);
                if (next !== undefined) {
                    if (field.min !== undefined) next = Math.max(field.min, next);
                    if (field.max !== undefined) next = Math.min(field.max, next);
                }
            }
            onChange(next);
        } };
        if (field.placeholder) config.placeholder = field.placeholder;
        if (field.description) config.help = field.description;
        if (field.component === 'TextControl' && number) {
            config.type = 'number';
            if (field.min !== undefined) config.min = field.min;
            if (field.max !== undefined) config.max = field.max;
            if (field.step !== undefined) config.step = field.step;
        }
        if (field.component === 'RangeControl') {
            config.value = typeof value === 'number' ? value : undefined;
            config.min = field.min;
            config.max = field.max;
            if (field.step !== undefined) config.step = field.step;
            config.allowReset = true;
        }
        if (field.component === 'ToggleControl') config.checked = !!value;
        if (field.component === 'SelectControl') config.options = Object.keys(field.options || {}).map(function(option) {
            return { value: option, label: field.options[option] };
        });
        if (['TextControl', 'SelectControl', 'TextareaControl'].indexOf(field.component) !== -1)
            config.ref = function(input) { if (input) input.classList.add('lsd-admin-input'); };

        return wp.element.createElement(wp.components[field.component], config);
    }

    /** Add canonical Inspector fields around an existing block editor. */
    function canonicalEditor(fallback, block) {
        var controls = block.editor.canonicalControls;
        if (!Array.isArray(controls) || !wp.components || !editor.InspectorControls) return fallback;

        return function(props) {
            // Show the existing component sections in their native Inspector tabs.
            var panels = ['content', 'style', 'advanced'].map(function(scope) {
                var fields = [];
                var groups = {};
                controls.forEach(function(control) {
                    if (control.scope !== scope || !canonicalVisible(props.attributes, control)) return;
                    var devices = control.responsive || ['desktop'];
                    var states = control.states || ['normal'];
                    devices.forEach(function(device) {
                        states.forEach(function(state) {
                            var structured = !!control.responsive || states.length !== 1 || state !== 'normal';
                            var value = canonicalValue(props.attributes, control, device, state);
                            var label = control.label;
                            if (structured) {
                                var deviceLabel = settings.canonicalDevices[device] || device;
                                if (scope === 'style') {
                                    if (control.responsive) label += ' (' + deviceLabel + ')';
                                } else label += ' (' + deviceLabel + ', ' + (settings.canonicalStates[state] || state) + ')';
                            }
                            // Preserve other devices and states when one value changes.
                            var onChange = function(next) {
                                if ((control.component === 'TextControl' || control.component === 'RangeControl')
                                    && (block.attributes[control.id].type === 'number' || block.attributes[control.id].type === 'integer'))
                                    next = next === '' || next === undefined ? undefined : Number(next);
                                if (control.component === 'SelectControl' && block.attributes[control.id].type === 'integer') next = parseInt(next, 10) || 0;
                                var update = {};
                                (control.legacyIds || []).forEach(function(id) { update[id] = undefined; });
                                Object.keys(control.legacyComponents || {}).forEach(function(field) {
                                    update[control.legacyComponents[field].id] = undefined;
                                });
                                if (!structured) {
                                    update[control.id] = next;
                                    return props.setAttributes(update);
                                }
                                var current = Object.assign({}, canonicalSource(props.attributes, control) || {});
                                current[device] = Object.assign({}, current[device] || {});
                                current[device][state] = next;
                                update[control.id] = current;
                                props.setAttributes(update);
                            };
                            var input = canonicalInput(Object.assign({}, control, { label: label }), value, onChange,
                                control.id + device + state, block.attributes[control.id].type === 'number');
                            if (scope === 'style') {
                                var group = control.styleGroup || 'lsd_uwcs_general';
                                if (!groups[group]) groups[group] = { label: control.styleGroupLabel || group,
                                    order: control.styleGroupOrder || 0, states: {} };
                                if (!groups[group].states[state]) groups[group].states[state] = [];
                                groups[group].states[state].push(input);
                            } else fields.push(input);
                        });
                    });
                });
                if (scope === 'style') {
                    return Object.keys(groups).sort(function(left, right) {
                        return groups[left].order - groups[right].order;
                    }).map(function(group) {
                        var sections = groups[group].states;
                        var states = Object.keys(sections);
                        var tabs = ['normal', 'hover'].concat(states.filter(function(state) {
                            return state !== 'normal' && state !== 'hover';
                        })).filter(function(state) { return !!sections[state]; });
                        var inputs = tabs.length > 1 || tabs[0] !== 'normal'
                            ? wp.element.createElement(wp.components.TabPanel, {
                                className: 'lsd-uwcs-state-tabs',
                                tabs: tabs.map(function(state) {
                                    return { name: state, title: settings.canonicalStates[state] || state };
                                })
                            }, function(tab) { return sections[tab.name]; })
                            : sections.normal;
                        return wp.element.createElement(wp.components.PanelBody,
                            { key: group, title: groups[group].label, className: 'lsd-uwcs-style-panel', initialOpen: false }, inputs);
                    });
                }
                if (!fields.length) return null;
                var titles = block.editor.canonicalPanels || {};
                return wp.element.createElement(wp.components.PanelBody, { key: scope, title: titles[scope] || scope.charAt(0).toUpperCase() + scope.slice(1), initialOpen: false }, fields);
            });

            // Keep the existing block preview beside the Inspector controls.
            var preview = block.editor.canonicalPreview && wp.serverSideRender
                ? wp.element.createElement(wp.serverSideRender.default || wp.serverSideRender, { block: block.name, attributes: props.attributes, httpMethod: 'POST' })
                : wp.element.createElement(fallback, props);
            return wp.element.createElement(wp.element.Fragment, null,
                panels[0] || panels[2]
                    ? wp.element.createElement(editor.InspectorControls, null, panels[0], panels[2]) : null,
                panels[1].length
                    ? wp.element.createElement(editor.InspectorControls, { group: 'styles' }, panels[1]) : null,
                preview);
        };
    }

    // Native blocks are defined once in PHP and passed to the editor here.
    settings.blocks.forEach(function(block) {
        var fallback = function() {
            var label = block.editor.message || block.description || block.title;
            var props = editor.useBlockProps ? editor.useBlockProps() : {};

            return wp.element.createElement('div', props, label);
        };
        var edit = wp.hooks ? wp.hooks.applyFilters('lsd.blockEditor.edit', fallback, block) : fallback;
        edit = canonicalEditor(edit, block);

        wp.blocks.registerBlockType(block.name, {
            apiVersion: block.apiVersion,
            title: block.title,
            description: block.description,
            icon: block.icon,
            category: block.category,
            attributes: block.attributes,
            supports: block.supports,
            edit: edit,
            save: function() { return null; }
        });
    });

    // Register only names found in the edited document; their numbers are not layout IDs.
    settings.legacyBlocks.forEach(function(name) {
        wp.blocks.registerBlockType(name, {
            apiVersion: 3,
            title: settings.legacyTitle,
            icon: 'editor-code',
            category: 'listdom',
            supports: { inserter: false },
            attributes: { shortcode: { type: 'string', source: 'raw' } },
            edit: function(props) {
                return wp.element.createElement('div', editor.useBlockProps ? editor.useBlockProps() : {}, props.attributes.shortcode);
            },
            save: function(props) {
                return props.attributes.shortcode;
            }
        });
    });
}(window.wp, window.lsdBlockEditor));
