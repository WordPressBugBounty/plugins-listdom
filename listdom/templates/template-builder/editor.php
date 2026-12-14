<?php
// no direct access
defined('ABSPATH') || die();
?>
<template data-lsd-editor-template="panel">
    <div class="lsd-element-editor-options"
         data-lsd-select-placeholder="<?php echo esc_html__('Select an element to view settings', 'listdom'); ?>"
         data-lsd-loading-text="<?php echo esc_html__('Loading settings...', 'listdom'); ?>"
         data-lsd-settings-error="<?php echo esc_html__('Unable to load settings for this element right now.', 'listdom'); ?>"
         data-lsd-details-subtitle="<?php echo esc_html__('Element details', 'listdom'); ?>"></div>
</template>
<template data-lsd-editor-template="section">
    <section class="lsd-template-editor-settings-section">
        <div class="lsd-accordion-title">
            <h4 class="lsd-template-editor-settings-panel__subtitle lsd-admin-subtitle-tiny">
                <span data-lsd-editor-label></span>
                <span class="lsd-template-editor-settings-panel__responsive lsd-ml-2" data-lsd-responsive-icon>
                    <i class="wui-icon listdom-icon wui-icon--screen" aria-hidden="true"></i>
                </span>
            </h4>
            <span class="lsd-accordion-icons"><i class="fa fa-plus" aria-hidden="true"></i><i class="fa fa-minus" aria-hidden="true"></i></span>
        </div>
        <div class="lsd-accordion-panel"><div class="lsd-template-editor-settings-inner-section"></div></div>
    </section>
</template>
<template data-lsd-editor-template="field">
    <div class="lsd-template-editor-settings-panel__row">
        <div class="lsd-template-editor-settings-field">
            <label class="lsd-fields-label-tiny" data-lsd-editor-label></label>
            <div data-lsd-editor-input></div>
            <p class="lsd-admin-description-tiny lsd-mb-0 lsd-mt-2" data-lsd-editor-description></p>
        </div>
    </div>
</template>
<template data-lsd-editor-template="heading">
    <div class="lsd-template-editor-settings-subsection lsd-admin-section-heading">
        <h5 class="lsd-template-editor-settings-subsection__title lsd-admin-subtitle" data-lsd-editor-label></h5>
        <p class="lsd-template-editor-settings-subsection__description lsd-admin-description-tiny lsd-m-0" data-lsd-editor-description></p>
    </div>
</template>
<template data-lsd-editor-template="tabs">
    <ul class="lsd-tab-switcher lsd-sub-tabs lsd-level-5-menu lsd-template-editor-settings-tabs"></ul>
</template>
<template data-lsd-editor-template="tab">
    <li><a href="#" role="tab"></a></li>
</template>
<template data-lsd-editor-template="tab-panel">
    <div class="lsd-tab-switcher-content"></div>
</template>
<template data-lsd-editor-template="device">
    <div class="lsd-template-editor-settings-field__device" data-lsd-responsive-field></div>
</template>
<template data-lsd-editor-template="repeater">
    <div class="lsd-template-editor-repeater" data-lsd-repeater>
        <div class="lsd-template-editor-repeater__items"></div>
        <button type="button" class="lsd-secondary-button lsd-template-editor-repeater__add" data-lsd-repeater-add><?php esc_html_e('Add Item', 'listdom'); ?></button>
        <div class="lsd-template-editor-repeater__template lsd-util-hide" data-lsd-repeater-template></div>
    </div>
</template>
<template data-lsd-editor-template="repeater-item">
    <div class="lsd-template-editor-repeater__item" data-lsd-repeater-item>
        <div class="lsd-template-editor-repeater__fields"></div>
        <button type="button" class="lsd-text-button lsd-template-editor-repeater__remove" data-lsd-repeater-remove><?php esc_html_e('Remove', 'listdom'); ?></button>
    </div>
</template>
