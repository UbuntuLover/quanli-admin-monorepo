import {requestClient} from '#/api/request';

/**
 * 后台排班查询参数
 */
export interface AdminScheduleQueryDTO {
    venueId: string;
    coachId?: string;
    startDate?: string;
    endDate?: string;
    includeSlots?: boolean;
}

/**
 * 后台排班总览
 */
export interface AdminScheduleOverviewVO {
    venueId: string;
    startDate: string;
    endDate: string;
    coaches: CoachScheduleRowVO[];
}

/**
 * 教练排班行
 */
export interface CoachScheduleRowVO {
    coachId?: string;
    coachName?: string;
    coachAvatar?: string;
    days: CoachDayScheduleVO[];
}

/**
 * 某教练某天排班
 */
export interface CoachDayScheduleVO {
    date: string;
    hasSchedule: boolean;

    scheduleId?: number;
    workStartTime?: string;
    workEndTime?: string;

    slotIntervalMinutes?: number;

    isRestDay?: number;

    /**
     * 排班状态：
     * 1-正常，2-请假，3-取消
     */
    isLeave?: number;

    /**
     * 请假类型：
     * 1-全天，2-上午，3-下午
     */
    leaveType?: number;

    leaveReason?: string;

    totalSlots: number;
    availableSlots: number;
    bookedSlots: number;
    blockedSlots: number;

    bookings?: AdminScheduleBookingVO[];
    slots?: AdminScheduleSlotVO[];
}

/**
 * 时间片
 */
export interface AdminScheduleSlotVO {
    slot?: string;
    startTime?: string;
    endTime?: string;
    status?: string;
    bookingId?: number;
    bookingNo?: string;
    memberId?: string;
    memberName?: string;
    packageName?: string;
}

/**
 * 排班中的预约信息
 */
export interface AdminScheduleBookingVO {
    bookingId?: number;
    bookingNo?: string;
    memberId?: string;
    memberName?: string;
    packageId?: number;
    packageName?: string;
    status?: number;
    startTime?: string;
    endTime?: string;
    duration?: number;
}

/**
 * 生成排班参数
 * */
export interface GenerateScheduleDTO {
    venueId: string;
    startDate?: string;
    endDate?: string;
    workStart?: string;
    workEnd?: string;
    restWeekdays?: number[];
}

/**
 * 调整教练排班工作时间参数
 *
 * 后端接口：
 * POST /api/admin/schedules/update-work-time
 */
export interface UpdateCoachScheduleWorkTimeDTO {
    /** 排班ID，优先使用 */
    scheduleId?: string | number | null;
    /** 教练ID */
    coachId?: string | number | null;
    /** 场馆ID */
    venueId?: string | number | null;
    /** 排班日期，yyyy-MM-dd */
    scheduleDate?: string | null;
    /** 上班时间，HH:mm 或 HH:mm:ss */
    workStartTime?: string | null;
    /** 下班时间，HH:mm 或 HH:mm:ss */
    workEndTime?: string | null;

    /**
     * 处理策略：
     * REJECT_IF_HAS_BOOKING - 有预约则拒绝
     * CANCEL_AFFECTED_BOOKINGS - 自动取消受影响预约
     */
    handleStrategy?: string | null;
    /** 操作人ID */
    operatorId?: string | number | null;
    /** 操作人名称 */
    operatorName?: string | null;
    /** 调整原因 */
    reason?: string | null;
}

/**
 * 调整教练排班休息日参数
 *
 * 后端接口：
 * POST /api/admin/schedules/update-rest-day
 */
export interface UpdateCoachScheduleRestDayDTO {
    /** 排班ID，优先使用 */
    scheduleId?: string | number | null;
    /** 教练ID */
    coachId?: string | number | null;
    /** 场馆ID */
    venueId?: string | number | null;
    /** 排班日期，yyyy-MM-dd */
    scheduleDate?: string | null;
    /**
     * 是否休息日：
     * 0-否，1-是
     */
    isRestDay?: number | null;
    /** 操作人ID */
    operatorId?: string | number | null;
    /** 操作人名称 */
    operatorName?: string | null;
    /** 调整原因 */
    reason?: string | null;
}

/**
 * 阻塞教练排班时间片参数
 *
 * 后端接口：
 * POST /api/admin/schedules/block-slots
 */
export interface BlockCoachScheduleSlotsDTO {
    /** 排班ID，优先使用 */
    scheduleId?: string | number | null;
    /** 教练ID */
    coachId?: string | number | null;
    /** 场馆ID */
    venueId?: string | number | null;
    /** 排班日期，yyyy-MM-dd */
    scheduleDate?: string | null;
    /**
     * 要阻塞的时间片列表
     * 示例：["09:00-09:30", "09:30-10:00"]
     */
    slots?: string[];
    /** 阻塞原因 */
    reason?: string | null;
    /** 操作人ID */
    operatorId?: string | number | null;
    /** 操作人名称 */
    operatorName?: string | null;
}
/**
 * 解除阻塞教练排班时间片参数
 *
 * 后端接口：
 * POST /api/admin/schedules/unblock-slots
 */
export interface UnblockCoachScheduleSlotsDTO {
    /** 排班ID，优先使用 */
    scheduleId?: string | number | null;
    /** 教练ID */
    coachId?: string | number | null;
    /** 场馆ID */
    venueId?: string | number | null;
    /** 排班日期，yyyy-MM-dd */
    scheduleDate?: string | null;
    /**
     * 要解除阻塞的时间片列表
     * 示例：["09:00-09:30", "09:30-10:00"]
     */
    slots?: string[];
    /** 操作人ID */
    operatorId?: string | number | null;
    /** 操作人名称 */
    operatorName?: string | null;
    /** 操作原因 */
    reason?: string | null;
}



/**
 * 生成排班结果
 */
export interface GenerateScheduleResultVO {
    insertCount: number;
    startDate: string;
    endDate: string;
}

/**
 * 排班相关常量
 */
export const ScheduleConstants = {
    REST_DAY_NO: 0,
    REST_DAY_YES: 1,

    SCHEDULE_STATUS_NORMAL: 1,
    SCHEDULE_STATUS_LEAVE: 2,
    SCHEDULE_STATUS_CANCELLED: 3,

    LEAVE_TYPE_FULL_DAY: 1,
    LEAVE_TYPE_MORNING: 2,
    LEAVE_TYPE_AFTERNOON: 3,

    SLOT_STATUS_AVAILABLE: 'available',
    SLOT_STATUS_BOOKED: 'booked',
    SLOT_STATUS_BLOCKED: 'blocked',
} as const;

/**
 * 后端 Controller:
 * @RequestMapping("/api/admin/schedules")
 */
const ADMIN_SCHEDULE_API_PREFIX = '/api/admin/schedules';

/**
 * 查询排班总览
 *
 * 通常用于页面初始化：
 * includeSlots=false
 */
export function getAdminScheduleOverviewApi(data: AdminScheduleQueryDTO) {
    return requestClient.post<AdminScheduleOverviewVO>(
        `${ADMIN_SCHEDULE_API_PREFIX}/overview`,
        data,
    );
}

/**
 * 查询某教练某天排班详情
 *
 * 通常用于点击单元格后打开抽屉：
 * includeSlots=true
 */
export function getAdminScheduleDayDetailApi(data: AdminScheduleQueryDTO) {
    return requestClient.post<AdminScheduleOverviewVO>(
        `${ADMIN_SCHEDULE_API_PREFIX}/day-detail`,
        data,
    );
}

/**
 * 按日期范围生成默认排班
 *
 * 后端接口：
 * POST /api/admin/schedules/generate-range
 */
export function generateScheduleRangeApi(data: GenerateScheduleDTO) {
    return requestClient.post<GenerateScheduleResultVO>(
        `${ADMIN_SCHEDULE_API_PREFIX}/generate-range`,
        data,
    );
}

/**
 * 管理员调整教练工作时间
 *
 * 后端接口：
 * POST /api/admin/schedules/update-work-time
 */
export function updateCoachScheduleWorkTimeApi(
    data: UpdateCoachScheduleWorkTimeDTO,
) {
    const payload = {
        ...data,
        scheduleId: data.scheduleId != null ? Number(data.scheduleId) : undefined,
        coachId: data.coachId != null ? Number(data.coachId) : undefined,
        venueId: data.venueId != null ? Number(data.venueId) : undefined,
        operatorId: data.operatorId != null ? Number(data.operatorId) : undefined,
        operatorName: data.operatorName ?? 'ADMIN',

        /**
         * 明确发送后端需要的字段名。
         */
        workStartTime: data.workStartTime,
        workEndTime: data.workEndTime,
    };

    /**
     * 防止旧字段误传。
     */
    delete (payload as any).workStart;
    delete (payload as any).workEnd;

    return requestClient.post<boolean>(
        `${ADMIN_SCHEDULE_API_PREFIX}/update-work-time`,
        payload,
    );
}

/**
 * 管理员调整教练是否休息日
 *
 * 后端接口：
 * POST /api/admin/schedules/update-rest-day
 */
export function updateCoachScheduleRestDayApi(
    data: UpdateCoachScheduleRestDayDTO,
) {
    const payload = {
        ...data,
        scheduleId: data.scheduleId != null ? Number(data.scheduleId) : undefined,
        coachId: data.coachId != null ? Number(data.coachId) : undefined,
        venueId: data.venueId != null ? Number(data.venueId) : undefined,
        operatorId: data.operatorId != null ? Number(data.operatorId) : undefined,
        operatorName: data.operatorName ?? 'ADMIN',
    };

    return requestClient.post<boolean>(
        `${ADMIN_SCHEDULE_API_PREFIX}/update-rest-day`,
        payload,
    );
}

/**
 * 管理员阻塞教练排班时间片
 *
 * 后端接口：
 * POST /api/admin/schedules/block-slots
 */
export function blockCoachScheduleSlotsApi(
    data: BlockCoachScheduleSlotsDTO,
) {
    const payload = {
        ...data,
        scheduleId: data.scheduleId != null ? Number(data.scheduleId) : undefined,
        coachId: data.coachId != null ? Number(data.coachId) : undefined,
        venueId: data.venueId != null ? Number(data.venueId) : undefined,
        operatorId: data.operatorId != null ? Number(data.operatorId) : undefined,
        operatorName: data.operatorName ?? 'ADMIN',
        slots: data.slots ?? [],
    };

    return requestClient.post<boolean>(
        `${ADMIN_SCHEDULE_API_PREFIX}/block-slots`,
        payload,
    );
}

/**
 * 管理员解除阻塞教练排班时间片
 *
 * 后端接口：
 * POST /api/admin/schedules/unblock-slots
 */
export function unblockCoachScheduleSlotsApi(
    data: UnblockCoachScheduleSlotsDTO,
) {
    const payload = {
        ...data,
        scheduleId: data.scheduleId != null ? Number(data.scheduleId) : undefined,
        coachId: data.coachId != null ? Number(data.coachId) : undefined,
        venueId: data.venueId != null ? Number(data.venueId) : undefined,
        operatorId: data.operatorId != null ? Number(data.operatorId) : undefined,
        operatorName: data.operatorName ?? 'ADMIN',
        slots: data.slots ?? [],
    };

    return requestClient.post<boolean>(
        `${ADMIN_SCHEDULE_API_PREFIX}/unblock-slots`,
        payload,
    );
}


