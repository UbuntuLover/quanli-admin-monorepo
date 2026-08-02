export const SCENE_TYPE_OPTIONS = [
    {label: '小程序全局条款', value: 'miniapp', color: 'blue'},
    {label: '服务提供方确认', value: 'provider', color: 'purple'},
    {label: '约课须知', value: 'booking', color: 'green'},
    {label: '销售使用条款', value: 'sale', color: 'orange'},
];

export const CONFIRM_MODE_OPTIONS = [
    {label: '确认一次', value: 'once'},
    {label: '每次确认', value: 'always'},
    {label: '每次预约确认', value: 'per_booking'},
    {label: '每笔订单确认', value: 'per_order'},
];

export const CONFIRM_SCOPE_OPTIONS = [
    {label: '用户全局确认一次', value: 'global_user'},
    {label: '按目标确认一次', value: 'target_once'},
    {label: '按目标版本确认一次', value: 'target_version_once'},
    {label: '按业务实例确认一次', value: 'business_once'},
    {label: '每次都需确认', value: 'always'},
];

export const BIND_TARGET_TYPE_OPTIONS = [
    {label: '全局', value: 'global'},
    {label: '服务提供方', value: 'service_provider'},
    {label: '权益卡模板', value: 'member_package_template'},
];

export const BUSINESS_TYPE_OPTIONS = [
    {label: '小程序使用', value: 'miniapp_use'},
    {label: '服务方确认', value: 'provider_confirm'},
    {label: '约课使用', value: 'booking_use'},
    {label: '销售条款', value: 'sale_terms'},
];

export function getOptionLabel(
    options: Array<{ label: string; value: string }>,
    value?: string | null,
) {
    return options.find((item) => item.value === value)?.label || value || '-';
}

export function getSceneTypeColor(value?: string | null) {
    return SCENE_TYPE_OPTIONS.find((item) => item.value === value)?.color || 'default';
}
