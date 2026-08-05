import {requestClient} from '#/api/request';
import type {NormalizedPageResult, PageResult} from '#/api/_shared/page';
import {normalizePageResult} from '#/api/_shared/page';

/** =========================
 * 管理后台 - 预约管理 DTO
 * Base: /api/admin/bookings
 * ========================= */

/**
 * 预约状态兼容：
 * - 管理列表常见：1/2/3/9
 * - 详情VO注释里可能出现：1/2/3/4/5/6
 */
export type BookingStatus = 1 | 2 | 3 | 4 | 5 | 6 | 9;

export interface AdminBookingQueryDTO {
    page?: number;
    pageSize?: number;
    memberId?: string;
    coachId?: string;
    venueId?: string;
    packageId?: string;
    status?: BookingStatus | number;
    startDate?: string; // yyyy-MM-dd
    endDate?: string; // yyyy-MM-dd
    keyword?: string;
}

/** 列表项（前端展示友好结构） */
export interface AdminBookingListItemVO {
    bookingId: string;
    bookingNo?: string;
    memberId?: string;
    memberName?: string | null;
    memberPhone?: string | null;
    venueId?: string;
    venueName?: string | null;
    coachId?: string;
    coachName?: string | null;
    packageId?: string | null;
    packageName?: string | null;
    bookingDate?: string | null;
    startTime?: string | null;
    endTime?: string | null;
    courseDuration?: number | null;
    status?: BookingStatus | number;
    statusText?: string | null;
    remark?: string | null;
    cancelReason?: string | null;
    createdAt?: string | null;
    updatedAt?: string | null;

    // 兼容你的页面里偶尔用到 record.member.name 的写法
    member?: {
        id?: string | null;
        name?: string | null;
        phone?: string | null;
    };
}

export interface AdminBookingPageVO extends PageResult<AdminBookingListItemVO> {
}


export interface NoShowHandleDTO {
    bookingId: string;
    handleType: 'CANCEL' | 'DEDUCT' | 'LATE';  // 处理类型：CANCEL-取消预约，DEDUCT-正常扣次，LATE-迟到
    reason?: string;
}

export interface NoShowProcessVO {
    bookingId: string;
    handleType: 'CANCEL' | 'DEDUCT' | 'LATE'; // 处理类型 CANCEL-取消预约，DEDUCT-正常扣次，LATE-迟到
    handleResult?: string;
    handledAt?: string;
}

export interface NoShowStatisticsVO {
    pendingNoShowCount?: number;
    pendingHandleCount?: number;
    waitingAdminHandleCount?: number;
}

interface MemberInfo {
    id: string;
    name: string | null;
    phone: string | null;
    avatar: string | null;
}

interface PackageInfo {
    id: string;
    name: string | null;
    type: string | null;
}

interface CoachInfo {
    id: string;
    name: string | null;
    avatar: string | null;
}

interface VenueInfo {
    id: string;
    name: string | null;
    address: string | null;
    phone: string | null;
}

/** 详情VO（前端标准化后） */
export interface BookingDetailVO {
    /** 推荐统一使用 bookingId */
    bookingId: string;

    /** 兼容后端 id */
    id?: string;

    bookingNo?: string;

    memberId?: string;
    memberName?: string | null;
    memberPhone?: string | null;

    venueId?: string;
    venueName?: string | null;

    coachId?: string;
    coachName?: string | null;

    packageId?: string | null;
    packageName?: string | null;

    bookingDate?: string | null;
    startTime?: string | null;
    endTime?: string | null;

    /** 后端详情叫 duration，列表里可能叫 courseDuration */
    duration?: number | null;
    courseDuration?: number | null;

    status?: BookingStatus | number;
    statusText?: string | null;

    cancelReason?: string | null;
    checkinTime?: string | null;
    checkoutTime?: string | null;
    remark?: string | null;
    createdAt?: string | null;
    updatedAt?: string | null;

    member: {
        id?: string | null;
        name?: string | null;
        phone?: string | null;
        avatar?: string | null;
    };

    packageInfo: {
        id?: string | null;
        name?: string | null;
        type?: string | null;
    };

    coach: {
        id?: string | null;
        name?: string | null;
        avatar?: string | null;
    };

    venue: {
        id?: string | null;
        name?: string | null;
        address?: string | null;
        phone?: string | null;
    };
}


/** 管理员创建预约 */
export interface AdminCreateBookingDTO {
    memberId?: string | null;
    memberName?: string | null;
    venueId?: string | null;
    coachId?: string | null;
    bookingDate?: string | null; // yyyy-MM-dd
    startTime?: string | null; // HH:mm:ss / HH:mm
    courseDuration?: number | null;
    /** 扣次目标卡 id：独立课程卡=自身 id；组合卡=子卡 id */
    packageId?: string | null;
    packageName?: string | null;
    /** 组合卡的父（虚拟容器）卡 id；仅当扣次发生在组合卡子卡时填写 */
    parentPackageId?: string | null;
    status?: BookingStatus | number | null;
    remark?: string | null;
    operatorId?: string | null;
    operatorName?: string | null;
}

/** 管理员调整预约 */
export interface AdminRescheduleBookingDTO {
    bookingId?: string | null;
    newVenueId?: string | null;
    newCoachId?: string | null;
    newBookingDate?: string | null;
    newStartTime?: string | null;
    newCourseDuration?: number | null;
    reason?: string | null;
    operatorId?: string | null;
    operatorName?: string | null;
}

/** 管理员修改预约，新版接口：/update-booking */
export interface AdminUpdateBookingDTO {
    /** 预约ID */
    bookingId?: string | null;
    /** 目标场馆ID */
    targetVenueId?: string | null;
    /** 目标教练ID */
    targetCoachId?: string | null;
    /** 目标日期，yyyy-MM-dd */
    targetDate?: string | null;
    /**
     * 目标开始时间
     * 建议传 HH:mm，例如 09:00
     * 后端 DTO 如果是 LocalTime，传 HH:mm 或 HH:mm:ss 均可，一般推荐 HH:mm
     */
    targetStartTime?: string | null;
    /** 课程时长，分钟 */
    durationMinutes?: number | null;
    /** 调整原因 */
    reason?: string | null;
    /** 操作人ID */
    operatorId?: string | null;
    /** 操作人名称 */
    operatorName?: string | null;
}

/** 管理员代签到请求 */
export interface AdminCheckInBookingRequest {
    /**
     * 管理员指定签到时间。
     * 不传则使用服务器当前时间。
     *
     * 后端 LocalDateTime 默认更容易接收：
     * yyyy-MM-ddTHH:mm:ss
     *
     * 如果后端加了 @JsonFormat(pattern = "yyyy-MM-dd HH:mm:ss")，
     * 也可以传 yyyy-MM-dd HH:mm:ss
     */
    checkInTime?: string | null;

    /**
     * 是否强制签到。
     * 超过普通签到窗口时需要 force=true。
     */
    force?: boolean;

    /**
     * 签到原因。
     * force=true 时后端要求必填。
     */
    reason?: string | null;
}


/** 管理员代签到预约响应 */
export interface AdminCheckInBookingResponse {
    bookingId: string;
    bookingNo?: string | null;

    /**
     * 后端当前是 String：
     * status = booking.status?.toString() ?: ""
     */
    status?: string | number | null;
    statusText?: string | null;

    memberId?: string | null;
    memberName?: string | null;

    coachId?: string | null;
    coachName?: string | null;

    venueId?: string | null;

    bookingDate?: string | null;
    startTime?: string | null;
    checkInTime?: string | null;

    operatorId?: string | null;
    operatorName?: string | null;

    trainingRecordId?: string | null;
}

/** 管理员取消预约 */
export interface AdminCancelBookingDTO {
    bookingId?: string | null;
    reason?: string | null;
    operatorId?: string | null;
    operatorName?: string | null;
    restoreTimes: boolean | null; // 是否返还权益次数
}

/** 管理员更新预约状态 */
export interface AdminUpdateBookingStatusDTO {
    bookingId?: string | null;
    status?: BookingStatus | number | null;
    reason?: string | null;
    operatorId?: string | null;
    operatorName?: string | null;
}

/** =========================
 * API Functions
 * ========================= */

const ADMIN_BOOKINGS_BASE = '/api/admin/bookings';

/** 通用：后端数据 -> 前端详情结构 */
function normalizeBookingDetail(raw: any): BookingDetailVO {
    const member = raw?.member ?? {};
    const coach = raw?.coach ?? {};
    const venue = raw?.venue ?? {};
    const packageInfo = raw?.packageInfo ?? {};

    const bookingId = String(raw?.bookingId ?? raw?.id ?? '');

    return {
        id: bookingId,
        bookingId,
        bookingNo: raw?.bookingNo ?? undefined,

        memberId:
            raw?.memberId != null
                ? String(raw.memberId)
                : member?.id != null
                    ? String(member.id)
                    : undefined,
        memberName: raw?.memberName ?? member?.name ?? null,
        memberPhone: raw?.memberPhone ?? member?.phone ?? null,

        venueId:
            raw?.venueId != null
                ? String(raw.venueId)
                : venue?.id != null
                    ? String(venue.id)
                    : undefined,
        venueName: raw?.venueName ?? venue?.name ?? null,

        coachId:
            raw?.coachId != null
                ? String(raw.coachId)
                : coach?.id != null
                    ? String(coach.id)
                    : undefined,
        coachName: raw?.coachName ?? coach?.name ?? null,

        packageId:
            raw?.packageId != null
                ? String(raw.packageId)
                : packageInfo?.id != null
                    ? String(packageInfo.id)
                    : null,
        packageName: raw?.packageName ?? packageInfo?.name ?? null,

        bookingDate: raw?.bookingDate ?? null,
        startTime: raw?.startTime ?? null,
        endTime: raw?.endTime ?? null,

        duration: raw?.duration ?? raw?.courseDuration ?? null,
        courseDuration: raw?.courseDuration ?? raw?.duration ?? null,

        status: raw?.status,
        statusText: raw?.statusText ?? null,

        cancelReason: raw?.cancelReason ?? null,
        checkinTime: raw?.checkinTime ?? raw?.checkInTime ?? null,
        checkoutTime: raw?.checkoutTime ?? raw?.checkOutTime ?? null,
        remark: raw?.remark ?? null,

        createdAt: raw?.createdAt ?? null,
        updatedAt: raw?.updatedAt ?? null,

        member: {
            id:
                member?.id != null
                    ? String(member.id)
                    : raw?.memberId != null
                        ? String(raw.memberId)
                        : null,
            name: member?.name ?? raw?.memberName ?? null,
            phone: member?.phone ?? raw?.memberPhone ?? null,
            avatar: member?.avatar ?? null,
        },

        coach: {
            id:
                coach?.id != null
                    ? String(coach.id)
                    : raw?.coachId != null
                        ? String(raw.coachId)
                        : null,
            name: coach?.name ?? raw?.coachName ?? null,
            avatar: coach?.avatar ?? null,
        },

        venue: {
            id:
                venue?.id != null
                    ? String(venue.id)
                    : raw?.venueId != null
                        ? String(raw.venueId)
                        : null,
            name: venue?.name ?? raw?.venueName ?? null,
            address: venue?.address ?? null,
            phone: venue?.phone ?? null,
        },

        packageInfo: {
            id:
                packageInfo?.id != null
                    ? String(packageInfo.id)
                    : raw?.packageId != null
                        ? String(raw.packageId)
                        : null,
            name: packageInfo?.name ?? raw?.packageName ?? null,
            type: packageInfo?.type ?? null,
        },
    };
}


/** 通用：后端列表项 -> 前端列表项结构 */
function normalizeBookingListItem(raw: any): AdminBookingListItemVO {
    const d = normalizeBookingDetail(raw);
    return {
        bookingId: d.bookingId,
        bookingNo: d.bookingNo,
        memberId: d.memberId,
        memberName: d.memberName,
        memberPhone: d.memberPhone,
        venueId: d.venueId,
        venueName: d.venueName,
        coachId: d.coachId,
        coachName: d.coachName,
        packageId: d.packageId,
        packageName: d.packageName,
        bookingDate: d.bookingDate,
        startTime: d.startTime,
        endTime: d.endTime,
        courseDuration: d.courseDuration,
        status: d.status,
        statusText: d.statusText,
        remark: d.remark,
        cancelReason: d.cancelReason,
        createdAt: d.createdAt,
        updatedAt: d.updatedAt,
        member: d.member,
    };
}

/** 管理员代签到响应标准化 */
function normalizeAdminCheckInBookingResponse(raw: any): AdminCheckInBookingResponse {
    return {
        bookingId: String(raw?.bookingId ?? raw?.id ?? ''),
        bookingNo: raw?.bookingNo ?? null,

        status: raw?.status ?? null,
        statusText: raw?.statusText ?? null,

        memberId: raw?.memberId != null ? String(raw.memberId) : null,
        memberName: raw?.memberName ?? null,

        coachId: raw?.coachId != null ? String(raw.coachId) : null,
        coachName: raw?.coachName ?? null,

        venueId: raw?.venueId != null ? String(raw.venueId) : null,

        bookingDate: raw?.bookingDate ?? null,
        startTime: raw?.startTime ?? null,
        checkInTime: raw?.checkInTime ?? raw?.checkinTime ?? null,

        operatorId: raw?.operatorId != null ? String(raw.operatorId) : null,
        operatorName: raw?.operatorName ?? null,

        trainingRecordId:
            raw?.trainingRecordId != null ? String(raw.trainingRecordId) : null,
    };
}



/** 分页查询预约列表（原始） */
export function pageAdminBookingsApi(data: AdminBookingQueryDTO) {
    const payload = {
        ...data,
        memberId: data.memberId ? Number(data.memberId) : undefined,
        coachId: data.coachId ? Number(data.coachId) : undefined,
        venueId: data.venueId ? Number(data.venueId) : undefined,
        packageId: data.packageId ? Number(data.packageId) : undefined,
        page: data.page ?? 1,
        pageSize: data.pageSize ?? 10,
    };
    return requestClient.post<AdminBookingPageVO>(`${ADMIN_BOOKINGS_BASE}/page`, payload);
}

/** 分页结果标准化（页面推荐用这个） */
export async function pageAdminBookingsNormalizedApi(
    data: AdminBookingQueryDTO,
): Promise<NormalizedPageResult<AdminBookingListItemVO>> {
    const res = await pageAdminBookingsApi(data);
    const normalized = normalizePageResult<any>(res);
    return {
        ...normalized,
        list: (normalized.list || []).map(normalizeBookingListItem),
    };
}

/** 查询预约详情 */
export async function getAdminBookingDetailApi(bookingId: string): Promise<BookingDetailVO> {
    const res = await requestClient.get(`${ADMIN_BOOKINGS_BASE}/${bookingId}`);
    return normalizeBookingDetail(res);
}

/** 管理员手动创建预约 */
export async function createAdminBookingApi(data: AdminCreateBookingDTO): Promise<BookingDetailVO> {
    const payload = {
        ...data,
        memberId: data.memberId ? Number(data.memberId) : undefined,
        venueId: data.venueId ? Number(data.venueId) : undefined,
        coachId: data.coachId ? Number(data.coachId) : undefined,
        packageId: data.packageId ? Number(data.packageId) : undefined,
        parentPackageId: data.parentPackageId ? Number(data.parentPackageId) : undefined,
        operatorId: data.operatorId ? Number(data.operatorId) : undefined,
    };
    const res = await requestClient.post<any>(`${ADMIN_BOOKINGS_BASE}/create-manual`, payload);
    return normalizeBookingDetail(res);
}

/** 管理员调整预约 */
export async function rescheduleAdminBookingApi(data: AdminRescheduleBookingDTO): Promise<BookingDetailVO> {
    const payload = {
        ...data,
        bookingId: data.bookingId ? Number(data.bookingId) : undefined,
        newVenueId: data.newVenueId ? Number(data.newVenueId) : undefined,
        newCoachId: data.newCoachId ? Number(data.newCoachId) : undefined,
        operatorId: data.operatorId ? Number(data.operatorId) : undefined,
    };
    const res = await requestClient.post<any>(`${ADMIN_BOOKINGS_BASE}/reschedule`, payload);
    return normalizeBookingDetail(res);
}

/** 管理员取消预约 */
export function cancelAdminBookingApi(data: AdminCancelBookingDTO) {
    const payload = {
        ...data,
        bookingId: data.bookingId ? Number(data.bookingId) : undefined,
        operatorId: data.operatorId ? Number(data.operatorId) : undefined,
    };
    return requestClient.post(`${ADMIN_BOOKINGS_BASE}/cancel`, payload);
}

/** 管理员更新预约状态 */
export function updateAdminBookingStatusApi(data: AdminUpdateBookingStatusDTO) {
    const payload = {
        ...data,
        bookingId: data.bookingId ? Number(data.bookingId) : undefined,
        operatorId: data.operatorId ? Number(data.operatorId) : undefined,
    };
    return requestClient.post(`${ADMIN_BOOKINGS_BASE}/status`, payload);
}

/*  管理员手动处理爽约*/
export async function adminHandleNoShowApi(data: NoShowHandleDTO): Promise<NoShowProcessVO> {
    return await requestClient.post<NoShowProcessVO>(`${ADMIN_BOOKINGS_BASE}/no-show/handle`, data)
}

export async function adminGetNoShowStatisticsApi() {
    return await requestClient.get<NoShowStatisticsVO>(
        `${ADMIN_BOOKINGS_BASE}/no-show/statistics`,
    );
}

/** 管理员修改预约，新版接口 */
export async function updateAdminBookingApi(
    data: AdminUpdateBookingDTO,
): Promise<BookingDetailVO> {
    const payload = {
        ...data,
        bookingId: data.bookingId ? Number(data.bookingId) : undefined,
        targetVenueId: data.targetVenueId ? Number(data.targetVenueId) : undefined,
        targetCoachId: data.targetCoachId ? Number(data.targetCoachId) : undefined,
        operatorId: data.operatorId ? Number(data.operatorId) : undefined,
        operatorName: data.operatorName ?? 'ADMIN',
    };

    const res = await requestClient.post<any>(
        `${ADMIN_BOOKINGS_BASE}/update-booking`,
        payload,
    );

    return normalizeBookingDetail(res);
}


/** 管理员代签到预约 */
export async function adminCheckInBookingApi(
    bookingId: string,
    data: AdminCheckInBookingRequest = {},
): Promise<AdminCheckInBookingResponse> {
    const payload = {
        checkInTime: data.checkInTime ?? undefined,
        force: data.force ?? false,
        reason: data.reason ?? undefined,
    };

    const res = await requestClient.post<any>(
        `${ADMIN_BOOKINGS_BASE}/${bookingId}/check-in`,
        payload,
    );

    return normalizeAdminCheckInBookingResponse(res);
}


