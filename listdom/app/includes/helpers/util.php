<?php

function lsd_map($listings = [], $args = [])
{
    // Map Provider
    $provider = LSD_Map_Provider::get($args['provider'] ?? null);

    if ($provider === LSD_MP_GOOGLE) return lsd_googlemap($listings, $args);
    else if ($provider === LSD_MP_LEAFLET) return lsd_leaflet($listings, $args);

    return null;
}

function lsd_googlemap($listings = [], $args = [])
{
    $args = lsd_map_args($args);

    ob_start();
    include lsd_template('maps/google.php');
    return ob_get_clean();
}

function lsd_leaflet($listings = [], $args = [])
{
    $args = lsd_map_args($args);

    ob_start();
    include lsd_template('maps/leaflet.php');
    return ob_get_clean();
}

function lsd_map_args($args): array
{
    $args['id'] = lsd_map_id($args['id'] ?? null);
    $args['zoomlevel'] = lsd_map_zoomlevel($args['zoomlevel'] ?? null);

    // Keep the height within a single CSS declaration.
    $height = $args['map_height'] ?? null;
    if (!is_scalar($height) || !preg_match('/^[0-9a-z.%()+*,\/\t -]+$/iD', (string) $height)) unset($args['map_height']);

    $settings = LSD_Options::settings();
    foreach (['default_lt' => ['map_backend_lt', 90], 'default_ln' => ['map_backend_ln', 180]] as $key => [$setting, $maximum])
    {
        $args[$key] = lsd_map_coordinate($args[$key] ?? null, $maximum)
            ?? lsd_map_coordinate($settings[$setting] ?? null, $maximum)
            ?? LSD_Options::defaults()[$setting];
    }

    return $args;
}

function lsd_map_coordinate($value, int $maximum)
{
    if (is_string($value)) $value = trim($value);

    return is_numeric($value) && abs((float) $value) <= $maximum ? $value : null;
}

function lsd_map_id($value): int
{
    if (is_int($value)) return $value;
    if (is_string($value) && preg_match('/^[+-]?[0-9]+$/D', trim($value))) return (int) $value;

    return wp_rand(100, 999);
}

function lsd_map_zoomlevel($value): float
{
    if (is_string($value)) $value = trim($value);
    if (!is_numeric($value)) return 14;

    $zoomlevel = (float) $value;
    return is_finite($zoomlevel) ? $zoomlevel : 14;
}

function lsd_schema(): LSD_Schema
{
    return new LSD_Schema();
}

function lsd_date(string $format = '', $time = null): string
{
    if (!$time) $time = current_time('timestamp', true);
    if (!$format) $format = LSD_Base::datetime_format();

    return LSD_Base::datetime($time, $format);
}

function lsd_ads(string $position): string
{
    $ads = get_transient('lsd_ads');
    if (!is_array($ads))
    {
        $api = new \Webilia\WP\Ads(1);
        $ads = $api->getAds([
            'premium' => LSD_Base::isPro() ? 1 : 0,
        ]);

        set_transient('lsd_ads', $ads, DAY_IN_SECONDS);
    }

    return $ads[$position] ?? '';
}

function lsd_payment(): LSD_Payments_Helper
{
    return new LSD_Payments_Helper();
}

function lsd_t_label(string $taxonomy, string $form = 'singular', string $locale = ''): string
{
    return LSD_Labels::get($taxonomy, $form, $locale);
}

function lsd_t_label_lc(string $taxonomy, string $form = 'singular', string $locale = ''): string
{
    $label = LSD_Labels::get($taxonomy, $form, $locale);
    return LSD_Labels::lowercase($label);
}
