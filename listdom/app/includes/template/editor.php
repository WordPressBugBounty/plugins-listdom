<?php

/** Prepare reusable native controls and historical editing values for the browser. */
class LSD_Template_Editor
{
    /**
     * Load each element definition once for this editor session.
     *
     * @param array $layout
     * @return array{definitions: array, prototypes: array, values: array}
     */
    public static function configuration(array $layout): array
    {
        // Include saved extension elements even when they are absent from the palette.
        $elements = [];
        foreach (LSD_Template::all() as $element) $elements[$element->get_key()] = $element;
        foreach ($layout['elements'] ?? [] as $entry)
        {
            $type = $entry['type'] ?? '';
            if ($type === '' || isset($elements[$type])) continue;
            $element = LSD_Template::instance($type);
            if ($element instanceof LSD_Template) $elements[$type] = $element;
        }

        // Share prototypes by structural arguments, independently of instance values.
        $definitions = [];
        $prototypes = [];
        $defaults = [];
        foreach ($elements as $type => $element)
        {
            $definitions[$type] = $element->editor_controls();
            foreach ($definitions[$type] as &$sections)
            {
                foreach ($sections as &$section) $section['fields'] = self::fields($element, $section['fields'] ?? [], $prototypes);
            }
            unset($sections, $section);
            foreach ($definitions[$type] as $scope => $sections)
            {
                foreach ($sections as $section)
                {
                    foreach ($section['fields'] as $field)
                    {
                        if (array_key_exists('default', $field)) $defaults[$type][$scope][$field['id']] = $field['default'];
                    }
                }
            }
        }

        // Keep only display differences; the original layout remains the saved state.
        $values = [];
        foreach ($layout['elements'] ?? [] as $id => $entry)
        {
            $type = $entry['type'] ?? '';
            if (!isset($elements[$type])) continue;
            $saved = isset($entry['settings']) && is_array($entry['settings']) ? $entry['settings'] : [];
            $prepared = $elements[$type]->editor_settings($saved);
            foreach ($prepared as $scope => $settings)
            {
                foreach ($settings as $key => $value)
                {
                    $present = array_key_exists($key, $saved[$scope] ?? []);
                    if ($present && $saved[$scope][$key] === $value) continue;
                    if (!$present && array_key_exists($key, $defaults[$type][$scope] ?? []) && $defaults[$type][$scope][$key] === $value) continue;
                    $values[$id][$scope][$key] = ['present' => $present, 'source' => $saved[$scope][$key] ?? null, 'value' => $value];
                }
            }
        }

        return ['definitions' => $definitions, 'prototypes' => $prototypes, 'values' => $values];
    }

    /**
     * Attach reusable form prototypes to native field definitions.
     *
     * @param LSD_Template $element
     * @param array $fields
     * @param array $prototypes
     * @return array
     */
    private static function fields(LSD_Template $element, array $fields, array &$prototypes): array
    {
        foreach ($fields as &$field)
        {
            $type = $field['type'] ?? 'text';
            if ($type === 'shortcodes') unset($field['options']);
            if (isset($field['options'])) $field['optionOrder'] = array_keys($field['options']);
            if ($type === 'subsection_title') continue;
            if ($type === 'repeater')
            {
                $field['fields'] = self::fields($element, $field['fields'] ?? [], $prototypes);
                continue;
            }

            // Keep database-backed controls on their existing form providers.
            $args = $field;
            foreach (['id', 'label', 'description', 'default', 'responsive', 'condition', 'control_tabs', 'control_tab', 'selectors', 'selector', 'nativeCss', 'optionOrder'] as $key) unset($args[$key]);
            if (in_array($type, ['select', 'shortcodes'], true)) unset($args['options']);
            $args['type'] = $args['type'] ?? $type;
            $hook = strtolower(get_class($element)) . '_content';

            $key = wp_json_encode($args);
            if (has_filter($hook)) $key .= $hook . '/' . $field['id'];
            elseif (has_filter('lsd_template_control_prototype')) $key .= get_class($element);
            $key = md5($key);

            $args['id'] = $field['id'];
            if (!isset($prototypes[$key])) $prototypes[$key] = $element->control_markup($args);
            $field['prototype'] = $key;

            // Legacy margin declarations retain the native text input instead of numeric sides.
            if ($type === 'margin')
            {
                $text_key = $key . '-text';
                $args['type'] = 'text';
                if (!isset($prototypes[$text_key])) $prototypes[$text_key] = $element->control_markup($args);
                $field['textPrototype'] = $text_key;
            }
        }
        unset($field);

        return $fields;
    }
}
