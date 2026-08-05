<template>
    <div class="schedule-overview-page">
        <a-card :bordered="false" class="filter-card">
            <a-form layout="inline">
                <a-form-item label="场馆">
                    <a-select
                        v-model:value="queryForm.venueId"
                        style="width: 200px"
                        placeholder="请选择场馆"
                    >
                        <a-select-option
                            v-for="venue in venueOptions"
                            :key="venue.id"
                            :value="venue.id"
                        >
                            {{ venue.name }} (ID: {{ venue.id }})
                        </a-select-option>
                    </a-select>
                </a-form-item>

                <a-form-item label="日期范围">
                    <a-range-picker
                        v-model:value="dateRange"
                        value-format="YYYY-MM-DD"
                        style="width: 280px"
                    />
                </a-form-item>

                <a-form-item>
                    <a-space>
                        <a-button type="primary" :loading="loading" @click="handleSearch">
                            查询
                        </a-button>

                        <a-button @click="handleReset">
                            重置
                        </a-button>

                        <a-button type="primary" :loading="generating" @click="openGenerateModal">
                            生成排班
                        </a-button>
                    </a-space>
                </a-form-item>
            </a-form>
        </a-card>

        <a-card :bordered="false" class="table-card">
            <template #title>
                <div class="card-title">
                    <span>教练预约排班总览</span>

                    <a-tag v-if="overview" color="blue">
                        {{ overview.startDate }} 至 {{ overview.endDate }}
                    </a-tag>
                </div>
            </template>

            <template #extra>
                <a-space>
                    <a-tag color="green">可用</a-tag>
                    <a-tag color="blue">已约</a-tag>
                    <a-tag color="orange">锁定/请假</a-tag>
                    <a-tag>休息/无排班</a-tag>
                </a-space>
            </template>

            <a-table
                bordered
                size="middle"
                row-key="coachId"
                :columns="columns"
                :data-source="tableData"
                :loading="loading"
                :pagination="false"
                :scroll="{ x: tableScrollX }"
            >
                <template #bodyCell="{ column, record }">
                    <template v-if="column.dataIndex === 'coachName'">
                        <div class="coach-cell">
                            <a-avatar
                                :src="
                                    coachAvatarPreviewMap.get(String(record.coachAvatar || '')) ||
                                    (/^https?:\/\//.test(String(record.coachAvatar || ''))
                                        ? record.coachAvatar
                                        : undefined)
                                "
                            >
                                {{ getCoachAvatarText(record.coachName) }}
                            </a-avatar>

                            <div class="coach-meta">
                                <div class="coach-name">
                                    {{ record.coachName || '-' }}
                                </div>
                                <div class="coach-id">
                                    ID：{{ record.coachId || '-' }}
                                </div>
                            </div>
                        </div>
                    </template>

                    <template v-else-if="isDayColumn(column.dataIndex)">
                        <a-dropdown
                            :trigger="['contextmenu']"
                            placement="rightTop"
                            @click="e => e.preventDefault()"
                        >
                            <div class="day-cell-wrapper">
                                <ScheduleDayCell
                                    :day="getDayByColumn(record, column.dataIndex)"
                                    @click="
                    handleOpenDayDetail(
                      record,
                      getDayByColumn(record, column.dataIndex),
                    )
                  "
                                />
                            </div>
                            <template #overlay>
                                <a-menu @click="({ key }) => handleDayCellContextMenuClick(String(key), record, getDayByColumn(record, column.dataIndex))">
                                    <a-menu-item key="ADJUST_WORK_TIME">
                                        调整工作时间
                                    </a-menu-item>
                                    <a-menu-divider />
                                    <a-menu-item key="SET_REST_DAY">
                                        设置当天为休息
                                    </a-menu-item>
                                    <a-menu-item key="CANCEL_REST_DAY">
                                        取消当天休息
                                    </a-menu-item>
                                    <a-menu-divider />
                                    <a-menu-item key="BLOCK_DAY" danger>
                                        阻塞当日（内部培训等）
                                    </a-menu-item>
                                    <a-menu-item key="UNBLOCK_DAY">
                                        取消阻塞
                                    </a-menu-item>
                                </a-menu>
                            </template>
                        </a-dropdown>
                    </template>
                </template>
            </a-table>
        </a-card>

        <a-drawer
            v-model:open="detailDrawerOpen"
            width="780"
            title="排班详情"
            placement="right"
            destroy-on-close
        >
            <a-spin :spinning="detailLoading">
                <template v-if="selectedCoach && selectedDay">
                    <a-descriptions bordered size="small" :column="2">
                        <a-descriptions-item label="教练">
                            {{ selectedCoach.coachName || '-' }}
                        </a-descriptions-item>

                        <a-descriptions-item label="日期">
                            {{ selectedDay.date }}
                        </a-descriptions-item>

                        <a-descriptions-item label="工作时间">
                            {{ formatWorkTime(selectedDay) }}
                        </a-descriptions-item>

                        <a-descriptions-item label="排班状态">
                            <a-space>
                                <a-tag
                                    v-if="
                    selectedDay.isRestDay === ScheduleConstants.REST_DAY_YES
                  "
                                >
                                    休息
                                </a-tag>

                                <a-tag
                                    v-else-if="
                    selectedDay.isLeave ===
                    ScheduleConstants.SCHEDULE_STATUS_LEAVE
                  "
                                    color="orange"
                                >
                                    请假
                                </a-tag>

                                <a-tag v-else color="green">
                                    正常
                                </a-tag>
                            </a-space>
                        </a-descriptions-item>

                        <a-descriptions-item label="总时间片">
                            {{ selectedDay.totalSlots }}
                        </a-descriptions-item>

                        <a-descriptions-item label="可用 / 已约 / 锁定">
                            <a-space>
                                <a-tag color="green">
                                    可用 {{ selectedDay.availableSlots }}
                                </a-tag>
                                <a-tag color="blue">
                                    已约 {{ selectedDay.bookedSlots }}
                                </a-tag>
                                <a-tag color="orange">
                                    锁定 {{ selectedDay.blockedSlots }}
                                </a-tag>
                            </a-space>
                        </a-descriptions-item>

                        <a-descriptions-item
                            v-if="selectedDay.leaveReason"
                            label="请假原因"
                            :span="2"
                        >
                            {{ selectedDay.leaveReason }}
                        </a-descriptions-item>
                    </a-descriptions>

                    <a-divider orientation="left">
                        当天预约
                    </a-divider>

                    <a-empty
                        v-if="!selectedDay.bookings?.length"
                        description="当天暂无预约"
                    />

                    <a-list
                        v-else
                        bordered
                        size="small"
                        :data-source="selectedDay.bookings"
                    >
                        <template #renderItem="{ item }">
                            <a-list-item>
                                <a-list-item-meta>
                                    <template #title>
                                        <a-space>
                      <span class="booking-time">
                        {{ item.startTime || '-' }} - {{ item.endTime || '-' }}
                      </span>

                                            <a-tag color="blue">
                                                {{ item.memberName || '未知会员' }}
                                            </a-tag>
                                        </a-space>
                                    </template>

                                    <template #description>
                                        <div class="booking-desc">
                                            <span>预约号：{{ item.bookingNo || '-' }}</span>
                                            <span>课程：{{ item.packageName || '-' }}</span>
                                            <span>时长：{{ item.duration || 0 }} 分钟</span>
                                        </div>
                                    </template>
                                </a-list-item-meta>

                                <template #actions>
                                    <a-dropdown trigger="click" placement="bottomRight">
                                        <a-button size="small" type="text">
                                            <MoreOutlined/>
                                        </a-button>
                                        <template #overlay>
                                            <a-menu>
                                                <a-menu-item key="reschedule" @click="handleRescheduleBooking(item)">
                                                    <span>调整预约</span>
                                                </a-menu-item>
                                                <a-menu-item
                                                    v-if="item.status !== 3 && item.status !== 4 && item.status !== 5 && item.status !== 6"
                                                    key="checkin"
                                                    @click="handleCheckInBooking(item)"
                                                >
                                                    <span style="color: var(--ant-color-success);">签到</span>
                                                </a-menu-item>
                                                <a-menu-divider/>
                                                <a-menu-item key="cancel" @click="handleCancelBooking(item)">
                                                    <span style="color: var(--ant-color-error);">取消预约</span>
                                                </a-menu-item>
                                            </a-menu>
                                        </template>
                                    </a-dropdown>
                                </template>
                            </a-list-item>
                        </template>
                    </a-list>

                    <a-divider orientation="left">
                        时间片详情
                    </a-divider>

                    <a-empty
                        v-if="!selectedDay.slots?.length"
                        description="暂无时间片数据"
                    />

                    <div v-else class="slot-grid">
                        <div
                            v-for="slot in selectedDay.slots"
                            :key="slot.slot"
                            class="slot-item"
                            :class="[
                getSlotClass(slot.status),
                slot.status === ScheduleConstants.SLOT_STATUS_AVAILABLE ? 'slot-clickable' : ''
              ]"
                            @click="openBookingModal(slot)"
                        >
                            <div class="slot-time">
                                {{ slot.slot }}
                            </div>

                            <a-tag :color="getSlotTagColor(slot.status)">
                                {{ getSlotStatusText(slot.status) }}
                            </a-tag>

                            <div
                                v-if="slot.status === ScheduleConstants.SLOT_STATUS_BOOKED"
                                class="slot-extra"
                            >
                                <div>{{ slot.memberName || '未知会员' }}</div>
                                <div class="slot-sub-text">
                                    {{ slot.packageName || '-' }}
                                </div>
                            </div>

                            <div
                                v-else-if="
                  slot.status === ScheduleConstants.SLOT_STATUS_BLOCKED
                "
                                class="slot-extra"
                            >
                                不可预约
                            </div>
                            <div
                                v-else-if="slot.status === ScheduleConstants.SLOT_STATUS_AVAILABLE"
                                class="slot-extra"
                            >
                                点击预约
                            </div>
                        </div>
                    </div>
                </template>

                <a-empty v-else description="请选择某天查看详情"/>
            </a-spin>
        </a-drawer>

        <!-- 创建预约弹窗 -->
        <a-modal
            v-model:open="bookingModalOpen"
            title="创建预约"
            width="640px"
            :footer="null"
            destroy-on-close
        >
            <div class="booking-modal-content">
                <a-steps :current="bookingStep" class="mb-6">
                    <a-step title="选择会员"/>
                    <a-step title="选择课程"/>
                    <a-step title="确认预约"/>
                </a-steps>

                <!-- 步骤1：选择会员 -->
                <div v-show="bookingStep === 0" class="step-content">
                    <a-form layout="vertical">
                        <a-form-item label="搜索会员">
                            <a-select
                                v-model:value="bookingForm.memberId"
                                placeholder="输入手机号、姓名或昵称搜索会员"
                                style="width: 100%"
                                show-search
                                :filter-option="false"
                                :not-found-content="memberSearchLoading ? '搜索中...' : '未找到匹配会员'"
                                :loading="memberSearchLoading"
                                @search="handleMemberSearch"
                                @focus="handleSearchFocus"
                            >
                                <!-- ✅ 修复点：去掉 #options，直接渲染 a-select-option -->
                                <a-select-option
                                    v-for="member in memberOptions"
                                    :key="member.id"
                                    :value="member.id"
                                >
                                    <div class="member-option">
                    <span class="member-name">
                      {{ member.name || member.nickname || '未命名' }}
                    </span>
                                        <span class="member-phone">{{ member.phone }}</span>
                                        <a-tag :color="getMatchTypeColor(member.matchType)" class="match-type-tag">
                                            {{ getMatchTypeText(member.matchType) }}
                                        </a-tag>
                                    </div>
                                </a-select-option>
                                <template #emptyIcon>
                                    <SearchOutlined/>
                                </template>
                            </a-select>
                        </a-form-item>
                        <div v-if="!memberSearched && memberOptions.length === 0" class="search-hint">
                            <InfoCircleOutlined/>
                            输入手机号、姓名或昵称后自动搜索
                        </div>
                    </a-form>
                    <div class="step-actions">
                        <a-button @click="cancelBooking">取消</a-button>
                        <a-button
                            type="primary"
                            :disabled="!bookingForm.memberId"
                            @click="nextStep"
                        >
                            下一步
                        </a-button>
                    </div>
                </div>

                <!-- 步骤2：选择课程（两层列表展示） -->
                <div v-show="bookingStep === 1" class="step-content">
                    <div v-if="packageLoading" class="list-loading">
                        <a-spin tip="加载权益卡中..."/>
                    </div>

                    <div v-else-if="packagesForDisplay.length === 0" class="empty-tip">
                        该会员暂无可用的课程权益
                    </div>

                    <div v-else class="package-list">
                        <template v-for="pkg in packagesForDisplay" :key="String(pkg.id)">
                            <!-- 组合卡：可展开/收起；点击展开后展示子卡 -->
                            <div v-if="String(pkg.cardType ?? '').toUpperCase().trim() === 'COMBO'" class="package-item combo-package">
                                <div
                                    class="package-row combo-header"
                                    :class="{ expanded: expandedComboIds.has(String(pkg.id)) }"
                                    @click="toggleComboExpand(String(pkg.id))"
                                >
                                    <span class="package-expand-icon">{{ expandedComboIds.has(String(pkg.id)) ? '▼' : '▶' }}</span>
                                    <span class="package-title">{{ pkg.packageName || '组合卡' }}</span>
                                    <a-tag color="blue" class="package-tag-sm">组合卡</a-tag>
                                    <span class="package-count-hint">
                                        {{ getCourseChildrenCount(pkg) }} 张可用课程子卡
                                    </span>
                                </div>
                                <div v-if="expandedComboIds.has(String(pkg.id))" class="combo-children">
                                    <template v-if="getCourseChildrenOfCombo(pkg).length > 0">
                                        <div
                                            v-for="subPkg in getCourseChildrenOfCombo(pkg)"
                                            :key="String(subPkg.id)"
                                            class="package-row course-child-row"
                                            :class="{ selected: bookingForm.packageId === `${String(pkg.id)}_${String(subPkg.id)}` }"
                                            @click="selectComboChildPackage(pkg, subPkg)"
                                        >
                                            <span class="package-child-dot">◆</span>
                                            <span class="package-title">{{ subPkg.packageName || '课程卡' }}</span>
                                            <span class="package-times">
                                                剩余 {{ resolveCourseRemainingSafe(subPkg) }} 次
                                            </span>
                                            <template v-if="bookingForm.packageId === `${String(pkg.id)}_${String(subPkg.id)}`">
                                                <a-tag color="green" class="selected-tag">已选择</a-tag>
                                            </template>
                                        </div>
                                    </template>
                                    <div v-else class="empty-children">
                                        该组合卡下没有可用的课程子卡
                                    </div>
                                </div>
                            </div>

                            <!-- 独立课程卡：直接点击选择 -->
                            <div v-else-if="String(pkg.cardType ?? '').toUpperCase().trim() === 'COURSE'"
                                 class="package-item standalone-course"
                            >
                                <div
                                    class="package-row course-row"
                                    :class="{ selected: bookingForm.packageId === String(pkg.id) }"
                                    @click="selectStandalonePackage(pkg)"
                                >
                                    <span class="package-course-icon">📚</span>
                                    <span class="package-title">{{ pkg.packageName || '课程卡' }}</span>
                                    <a-tag class="package-tag-sm">课程卡</a-tag>
                                    <span class="package-times">
                                        剩余 {{ resolveCourseRemainingSafe(pkg) }} 次
                                    </span>
                                    <template v-if="bookingForm.packageId === String(pkg.id)">
                                        <a-tag color="green" class="selected-tag">已选择</a-tag>
                                    </template>
                                </div>
                            </div>
                        </template>
                    </div>

                    <div class="step-actions">
                        <a-button @click="prevStep">上一步</a-button>
                        <a-button
                            type="primary"
                            :disabled="!bookingForm.packageId"
                            @click="nextStep"
                        >
                            下一步
                        </a-button>
                    </div>
                </div>

                <!-- 步骤3：确认预约 -->
                <div v-show="bookingStep === 2" class="step-content">
                    <a-descriptions bordered :column="1" size="small">
                        <a-descriptions-item label="会员">
                            {{ selectedMemberName }}
                        </a-descriptions-item>
                        <a-descriptions-item label="教练">
                            {{ selectedCoach?.coachName }}
                        </a-descriptions-item>
                        <a-descriptions-item label="日期">
                            {{ selectedDay?.date }}
                        </a-descriptions-item>
                        <a-descriptions-item label="预约时间">
                            {{ bookingTimeRange }}
                        </a-descriptions-item>
                        <a-descriptions-item label="课程时长">
                            {{ selectedCourseDuration }} 分钟
                        </a-descriptions-item>
                        <a-descriptions-item label="课程/套餐">
                            {{ selectedPackageName }}
                        </a-descriptions-item>
                    </a-descriptions>
                    <div class="step-actions">
                        <a-button @click="prevStep">上一步</a-button>
                        <a-button type="primary" :loading="submitLoading" @click="submitBooking">
                            确认预约
                        </a-button>
                    </div>
                </div>
            </div>
        </a-modal>

        <!-- 调整预约弹窗 -->
        <a-modal
            v-model:open="rescheduleModalOpen"
            title="调整预约"
            width="680px"
            :footer="null"
            destroy-on-close
        >
            <div v-if="reschedulingBooking" class="reschedule-modal-content">
                <a-divider orientation="left" style="margin-top: 0;">
                    原预约信息
                </a-divider>

                <a-descriptions bordered :column="1" size="small">
                    <a-descriptions-item label="会员">
                        {{ reschedulingBooking.memberName || '-' }}
                    </a-descriptions-item>
                    <a-descriptions-item label="预约号">
                        {{ reschedulingBooking.bookingNo || '-' }}
                    </a-descriptions-item>
                    <a-descriptions-item label="原预约时间">
                        {{ reschedulingBooking.startTime || '-' }} - {{ reschedulingBooking.endTime || '-' }}
                    </a-descriptions-item>
                    <a-descriptions-item label="课程/套餐">
                        {{ reschedulingBooking.packageName || '-' }}
                    </a-descriptions-item>
                    <a-descriptions-item label="课程时长">
                        {{ reschedulingBooking.duration || 0 }} 分钟
                    </a-descriptions-item>
                </a-descriptions>

                <a-divider orientation="left">
                    选择目标教练 / 日期
                </a-divider>

                <a-form layout="vertical" class="reschedule-target-form">
                    <a-row :gutter="16">
                        <a-col :span="12">
                            <a-form-item label="目标教练">
                                <a-select
                                    v-model:value="rescheduleForm.targetCoachId"
                                    placeholder="请选择目标教练"
                                    style="width: 100%"
                                    show-search
                                    option-filter-prop="label"
                                    @change="handleRescheduleCoachOrDateChange"
                                >
                                    <a-select-option
                                        v-for="coach in overview?.coaches || []"
                                        :key="String(coach.coachId)"
                                        :value="String(coach.coachId)"
                                        :label="coach.coachName || String(coach.coachId)"
                                    >
                                        <div class="reschedule-coach-option">
                                            <span class="reschedule-coach-name">
                                                {{ coach.coachName || '-' }}
                                            </span>
                                            <span class="reschedule-coach-id">
                                                ID: {{ coach.coachId }}
                                            </span>
                                        </div>
                                    </a-select-option>
                                </a-select>
                            </a-form-item>
                        </a-col>
                        <a-col :span="12">
                            <a-form-item label="目标日期">
                                <a-date-picker
                                    v-model:value="rescheduleForm.targetDate"
                                    value-format="YYYY-MM-DD"
                                    :disabled-date="disabledRescheduleDate"
                                    style="width: 100%"
                                    placeholder="请选择目标日期"
                                    @change="handleRescheduleCoachOrDateChange"
                                />
                            </a-form-item>
                        </a-col>
                    </a-row>
                </a-form>

                <a-divider orientation="left">
                    选择新的时间
                </a-divider>

                <div class="reschedule-slot-section">
                    <div class="reschedule-hint">
                        <InfoCircleOutlined style="margin-right: 4px;"/>
                        请从下方可用的时间片中选择新的预约时间（仅展示可用时段）
                    </div>

                    <a-spin :spinning="rescheduleSlotsLoading" tip="加载时间片中...">
                        <a-empty
                            v-if="!rescheduleSlotsLoading && !availableSlotsForReschedule.length"
                            description="当天暂无可用时间片"
                            style="padding: 24px 0;"
                        />

                        <div v-else-if="availableSlotsForReschedule.length" class="reschedule-slot-grid">
                            <div
                                v-for="slot in availableSlotsForReschedule"
                                :key="slot.slot"
                                class="reschedule-slot-item"
                                :class="{
                                    'reschedule-slot-selected': rescheduleForm.newSlot?.slot === slot.slot
                                }"
                                @click="selectRescheduleSlot(slot)"
                            >
                                <div class="reschedule-slot-time">
                                    {{ slot.slot }}
                                </div>
                                <a-tag color="green" size="small">
                                    可用
                                </a-tag>
                            </div>
                        </div>
                    </a-spin>
                </div>

                <div class="reschedule-actions">
                    <a-button @click="closeRescheduleModal">
                        取消
                    </a-button>
                    <a-button
                        type="primary"
                        :loading="rescheduleSubmitLoading"
                        :disabled="!rescheduleForm.newSlot"
                        @click="submitRescheduleBooking"
                    >
                        确认调整
                    </a-button>
                </div>
            </div>
        </a-modal>

        <!-- 签到弹窗 -->
        <a-modal
            v-model:open="checkInModalOpen"
            title="管理员代签到"
            width="480px"
            :confirm-loading="checkInSubmitting"
            ok-text="确认签到"
            cancel-text="取消"
            destroy-on-close
            @ok="confirmCheckIn"
        >
            <div v-if="checkInBooking" class="checkin-modal-content">
                <a-descriptions bordered :column="1" size="small" style="margin-bottom: 16px;">
                    <a-descriptions-item label="会员">
                        {{ checkInBooking.memberName || '-' }}
                    </a-descriptions-item>
                    <a-descriptions-item label="预约号">
                        {{ checkInBooking.bookingNo || '-' }}
                    </a-descriptions-item>
                    <a-descriptions-item label="课程">
                        {{ checkInBooking.packageName || '-' }}
                    </a-descriptions-item>
                    <a-descriptions-item label="预约时间">
                        {{ checkInBooking.startTime || '-' }} - {{ checkInBooking.endTime || '-' }}
                    </a-descriptions-item>
                </a-descriptions>

                <a-form layout="vertical">
                    <a-form-item label="签到时间">
                        <a-input
                            :value="checkInForm.checkInTime"
                            placeholder="留空则使用服务器当前时间"
                            allow-clear
                            @update:value="(val: string) => checkInForm.checkInTime = val || undefined"
                        >
                            <template #addonBefore>
                                <span>yyyy-MM-ddTHH:mm:ss</span>
                            </template>
                        </a-input>
                        <div style="margin-top: 4px; font-size: 12px; color: var(--ant-text-color-secondary);">
                            默认为当前时间，可手动修改为 yyyy-MM-ddTHH:mm:ss 格式
                        </div>
                    </a-form-item>

                    <a-form-item>
                        <a-checkbox v-model:checked="checkInForm.force">
                            强制签到（超过普通签到窗口时需勾选）
                        </a-checkbox>
                    </a-form-item>

                    <a-form-item
                        v-if="checkInForm.force"
                        label="签到原因"
                        :required="true"
                    >
                        <a-textarea
                            v-model:value="checkInForm.reason"
                            :rows="3"
                            placeholder="强制签到必须填写原因"
                        />
                    </a-form-item>
                </a-form>
            </div>
        </a-modal>

        <!-- 调整工作时间弹窗 -->
        <a-modal
            v-model:open="adjustWorkTimeModalOpen"
            title="调整工作时间"
            :footer="null"
            destroy-on-close
            width="720px"
        >
            <div v-if="adjustWorkTimeContext" class="worktime-modal-content">
                <a-descriptions bordered :column="1" size="small">
                    <a-descriptions-item label="教练">
                        {{ adjustWorkTimeContext.coachName || '-' }}
                    </a-descriptions-item>
                    <a-descriptions-item label="当前生效日期">
                        {{ adjustWorkTimeContext.date }}
                    </a-descriptions-item>
                    <a-descriptions-item label="当前工作时间">
                        {{ formatWorkTime(adjustWorkTimeContext.day) || '-' }}
                    </a-descriptions-item>
                </a-descriptions>

                <a-divider orientation="left" style="margin-top: 16px;">
                    选择调整的日期范围
                </a-divider>

                <div class="worktime-form">
                    <div class="worktime-form-row worktime-form-row--full">
                        <div class="worktime-form-label">
                            调整的日期范围
                            <span class="worktime-form-required">*</span>
                        </div>
                        <a-range-picker
                            v-model:value="adjustWorkTimeForm.dateRange"
                            value-format="YYYY-MM-DD"
                            :disabled-date="disabledRescheduleDate"
                            style="width: 100%;"
                            :placeholder="['开始日期', '结束日期']"
                        />
                    </div>

                    <a-divider orientation="left">
                        设置新的工作时间
                    </a-divider>

                    <div class="worktime-form-grid2">
                        <div class="worktime-form-row">
                            <div class="worktime-form-label">
                                上班时间
                                <span class="worktime-form-required">*</span>
                            </div>
                            <a-time-picker
                                v-model:value="adjustWorkTimeForm.workStart"
                                format="HH:mm"
                                style="width: 100%;"
                                placeholder="请选择上班时间"
                            />
                        </div>
                        <div class="worktime-form-row">
                            <div class="worktime-form-label">
                                下班时间
                                <span class="worktime-form-required">*</span>
                            </div>
                            <a-time-picker
                                v-model:value="adjustWorkTimeForm.workEnd"
                                format="HH:mm"
                                style="width: 100%;"
                                placeholder="请选择下班时间"
                            />
                        </div>
                    </div>

                    <a-divider orientation="left">
                        预约冲突处理策略
                    </a-divider>

                    <a-radio-group
                        v-model:value="adjustWorkTimeForm.conflictStrategy"
                        class="worktime-strategy-group"
                    >
                        <a-radio value="REJECT">
                            <b>拒绝处理（推荐）</b>
                            <div class="worktime-strategy-desc">
                                如所选范围内存在与新工作时间冲突的已有预约，则整体不执行，避免误操作。
                            </div>
                        </a-radio>
                        <a-radio value="CANCEL_AFFECTED">
                            <b>取消受影响预约</b>
                            <div class="worktime-strategy-desc">
                                直接取消所有时间落在新工作时间之外 / 被截断的预约，请谨慎操作。
                            </div>
                        </a-radio>
                    </a-radio-group>
                </div>

                <a-divider orientation="left" style="margin-top: 16px;">
                    受影响的预约
                    <a-button
                        size="small"
                        type="link"
                        style="margin-left: 8px;"
                        :loading="adjustWorkTimeChecking"
                        @click="refreshAffectedBookings"
                    >
                        {{ adjustWorkTimeChecking ? '检查中...' : '重新检查' }}
                    </a-button>
                </a-divider>

                <a-empty
                    v-if="!adjustWorkTimeChecking && adjustWorkTimeAffected.length === 0"
                    description="暂无受影响的预约，可放心调整"
                    style="padding: 16px 0;"
                />

                <div v-else class="worktime-affected-wrap">
                    <div
                        v-if="adjustWorkTimeAffected.length > 0"
                        class="worktime-affected-summary"
                        :class="{
                            'worktime-affected-summary--danger': adjustWorkTimeAffected.length > 0
                        }"
                    >
                        <ExclamationCircleOutlined style="margin-right: 6px;"/>
                        共检测到 <b>{{ adjustWorkTimeAffected.length }}</b> 条预约会因工作时间调整而受影响：
                    </div>

                    <a-spin :spinning="adjustWorkTimeChecking" tip="检查预约冲突中...">
                        <a-table
                            size="small"
                            :pagination="{ pageSize: 5, size: 'small' }"
                            :dataSource="adjustWorkTimeAffected"
                            :rowKey="(r: any) => String(r.rowKey)"
                            :columns="adjustWorkTimeAffectedColumns"
                        />
                    </a-spin>
                </div>

                <div class="worktime-actions">
                    <a-button @click="closeAdjustWorkTimeModal">
                        取消
                    </a-button>
                    <a-button
                        type="primary"
                        :loading="adjustWorkTimeSubmitting"
                        :disabled="
                            !adjustWorkTimeForm.dateRange?.length
                            || !adjustWorkTimeForm.workStart
                            || !adjustWorkTimeForm.workEnd
                        "
                        @click="submitAdjustWorkTime"
                    >
                        确认调整
                    </a-button>
                </div>
            </div>
        </a-modal>

        <!-- 生成排班弹窗 -->
        <a-modal
            v-model:open="generateModalOpen"
            title="生成默认排班"
            :confirm-loading="generating"
            @ok="handleGenerateConfirm"
            @cancel="generateModalOpen = false"
        >
            <a-form layout="vertical">
                <a-form-item label="选择生成日期范围">
                    <a-range-picker
                        v-model:value="generateDateRange"
                        value-format="YYYY-MM-DD"
                        :disabled-date="disabledGenerateDate"
                        :style="{ width: '100%' }"
                        :placeholder="['开始日期', '结束日期']"
                    />
                </a-form-item>
                <a-row :gutter="16">
                    <a-col :span="12">
                        <a-form-item label="上班时间">
                            <a-time-picker
                                v-model:value="generateWorkStart"
                                format="HH:mm"
                                :style="{ width: '100%' }"
                                :placeholder="'10:00'"
                            />
                        </a-form-item>
                    </a-col>
                    <a-col :span="12">
                        <a-form-item label="下班时间">
                            <a-time-picker
                                v-model:value="generateWorkEnd"
                                format="HH:mm"
                                :style="{ width: '100%' }"
                                :placeholder="'22:00'"
                            />
                        </a-form-item>
                    </a-col>
                </a-row>
                <p class="text-sm text-gray-500">
                    💡 提示：最多选择未来14天，不可选择过去日期；上班/下班时间默认为 09:00 - 18:00
                </p>
            </a-form>
        </a-modal>
    </div>
</template>

<script setup lang="ts">
import type {TableColumnsType} from 'ant-design-vue';
import {
    Avatar as AAvatar,
    Button as AButton,
    Card as ACard,
    DatePicker as ADatePicker,
    Descriptions as ADescriptions,
    Divider as ADivider,
    Drawer as ADrawer,
    Dropdown as ADropdown,
    Empty as AEmpty,
    Form as AForm,
    List as AList,
    Menu as AMenu,
    message,
    Modal as AModal,
    Radio as ARadio,
    Select as ASelect,
    Space as ASpace,
    Spin as ASpin,
    Step as AStep,
    Steps as ASteps,
    Table as ATable,
    Tag as ATag,
    TimePicker as ATimePicker,
} from 'ant-design-vue';
import type {
    AdminScheduleOverviewVO,
    AdminScheduleSlotVO,
    CoachDayScheduleVO,
    CoachScheduleRowVO,
} from '#/api/admin/schedule';
import {
    getAdminScheduleDayDetailApi,
    getAdminScheduleOverviewApi,
    generateScheduleRangeApi,
    updateCoachScheduleWorkTimeApi,
    updateCoachScheduleRestDayApi,
    blockCoachScheduleSlotsApi,
    unblockCoachScheduleSlotsApi,
    ScheduleConstants,
    type UpdateCoachScheduleWorkTimeDTO,
    type UpdateCoachScheduleRestDayDTO,
    type BlockCoachScheduleSlotsDTO,
    type UnblockCoachScheduleSlotsDTO,
} from '#/api/admin/schedule';

import {getVenueOptionsApi} from '#/api/venue/create';
import { batchGetFilePreviewApi } from '#/api/file';
import {
    type MemberSearchRequest,
    type MemberSearchResultDTO,
    searchAdminMembersApi,
} from '#/api/member/member';

import { getAdminPackagesByMemberIdApi, type AdminMemberPackageListDTO } from '#/api/member-packages/member-packages';

import { createAdminBookingApi, cancelAdminBookingApi, updateAdminBookingApi, adminCheckInBookingApi, type AdminCreateBookingDTO, type AdminUpdateBookingDTO } from '#/api/booking/bookings';

import {normalizePageResult} from "#/api/_shared/page";

import {ExclamationCircleOutlined, InfoCircleOutlined, MoreOutlined, SearchOutlined} from '@ant-design/icons-vue';

import {computed, defineComponent, h, onBeforeUnmount, onMounted, reactive, ref} from 'vue';
import dayjs, { type Dayjs } from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';

dayjs.extend(customParseFormat);
const AFormItem = AForm.Item;
const ARangePicker = ADatePicker.RangePicker;
const ADescriptionsItem = ADescriptions.Item;
const AListItem = AList.Item;
const AListItemMeta = AList.Item.Meta;
const AMenuItem = AMenu.Item;
const AMenuDivider = AMenu.Divider;
const ARadioGroup = ARadio.Group;
const ASelectOption = ASelect.Option;

interface ScheduleTableRow extends CoachScheduleRowVO {
    [key: string]: unknown;
}

const loading = ref(false);
const detailLoading = ref(false);
const detailDrawerOpen = ref(false);

// 生成排班相关状态
const generating = ref(false);
const generateModalOpen = ref(false);
const generateDateRange = ref<string[]>([]);
const generateWorkStart = ref<Dayjs | null>(dayjs('10:00', 'HH:mm'));
const generateWorkEnd = ref<Dayjs | null>(dayjs('22:00', 'HH:mm'));

// 排班单元格右键菜单 - 调整工作时间弹窗
interface AdjustWorkTimeContext {
    coachId: string;
    coachName?: string;
    date: string;
    day?: CoachDayScheduleVO;
}
type AdjustWorkTimeConflictStrategy = 'REJECT_IF_HAS_BOOKING' | 'CANCEL_AFFECTED_BOOKINGS';

const adjustWorkTimeModalOpen = ref(false);
const adjustWorkTimeSubmitting = ref(false);
const adjustWorkTimeChecking = ref(false);
const adjustWorkTimeContext = ref<AdjustWorkTimeContext | null>(null);
const adjustWorkTimeForm = reactive({
    dateRange: [] as string[],
    workStart: null as Dayjs | null,
    workEnd: null as Dayjs | null,
    conflictStrategy: 'REJECT' as AdjustWorkTimeConflictStrategy,
});

function toDayjsTime(value?: string | null): Dayjs | null {
    if (!value) return null;
    const text = value.slice(0, 5);
    const parsed = dayjs(text, 'HH:mm');
    return parsed.isValid() ? parsed : null;
}

interface AffectedBookingRow {
    rowKey: string;
    date: string;
    bookingId?: string | number;
    bookingNo?: string;
    memberName?: string;
    memberId?: string;
    packageName?: string;
    startTime?: string;
    endTime?: string;
    duration?: number;
    reason?: string;
}

const adjustWorkTimeAffected = ref<AffectedBookingRow[]>([]);
const adjustWorkTimeAffectedColumns = [
    { title: '日期', dataIndex: 'date', width: 108 },
    { title: '预约号', dataIndex: 'bookingNo', width: 140, ellipsis: true },
    { title: '会员', dataIndex: 'memberName', width: 100 },
    { title: '课程套餐', dataIndex: 'packageName', width: 160, ellipsis: true },
    {
        title: '原预约时间',
        width: 160,
        customRender: ({ record }: { record: AffectedBookingRow }) =>
            record.startTime && record.endTime ? `${record.startTime} ~ ${record.endTime}` : '-',
    },
    { title: '影响原因', dataIndex: 'reason', width: 180, ellipsis: true },
];

/**
 * 构造右键菜单项（配置化 items，避免 slot default outside render 警告）
 */
function getDayCellMenuItems(coach: CoachScheduleRowVO, day?: CoachDayScheduleVO) {
    return {
        onClick: ({ key }: { key: string }) => {
            if (coach && day) handleDayCellContextMenuClick(String(key), coach, day);
        },
        items: [
            { key: 'ADJUST_WORK_TIME', label: '调整工作时间' },
            { type: 'divider' as const },
            { key: 'SET_REST_DAY', label: '设置当天为休息' },
            { key: 'CANCEL_REST_DAY', label: '取消当天休息' },
            { type: 'divider' as const },
            {
                key: 'BLOCK_DAY',
                label: h('span', { style: { color: 'var(--sv-danger, #ef4444)' } }, '阻塞当日（内部培训等）'),
            },
            { key: 'UNBLOCK_DAY', label: '取消阻塞' },
        ],
    };
}

/** ✅ 修复点：ID 改为 string，和 member.ts 一致 */
const venueOptions = ref<Array<{ id: string; name: string }>>([]);

/** 教练头像 fileId -> previewUrl */
const coachAvatarPreviewMap = reactive(new Map<string, string>());

const overview = ref<AdminScheduleOverviewVO | null>(null);

const selectedCoach = ref<CoachScheduleRowVO | null>(null);
const selectedDay = ref<CoachDayScheduleVO | null>(null);
const selectedSlot = ref<AdminScheduleSlotVO | null>(null);

// 预约创建弹窗
const bookingModalOpen = ref(false);

// 调整预约弹窗
const rescheduleModalOpen = ref(false);
const rescheduleSubmitLoading = ref(false);
const rescheduleSlotsLoading = ref(false);
const reschedulingBooking = ref<any>(null);

// 签到弹窗
const checkInModalOpen = ref(false);
const checkInSubmitting = ref(false);
const checkInBooking = ref<any>(null);
const checkInForm = reactive({
    checkInTime: undefined as string | undefined, // yyyy-MM-ddTHH:mm:ss
    force: false,
    reason: '' as string,
});

const rescheduleForm = reactive({
    targetCoachId: undefined as string | undefined,
    targetDate: undefined as string | undefined,
    newSlot: undefined as AdminScheduleSlotVO | undefined,
    newStartTime: undefined as string | undefined,
});
const availableSlotsForReschedule = ref<AdminScheduleSlotVO[]>([]);

// 预约选项接口（扁平化的可选项，用于选中项查找、提交时的解析）
interface BookingPackageOption {
    /** 前端唯一 key。独立卡=packageId；组合卡子卡=parentPackageId_packageId */
    id: string;
    /** 真正扣次的权益卡 id（独立课程卡=自身；组合卡=子卡） */
    packageId: string;
    /** 组合卡父卡 id；仅在组合卡子卡场景下有值 */
    parentPackageId?: string;
    /** 显示的卡名；独立卡=卡名；组合卡=子卡名 */
    packageName: string;
    /** 父卡名，仅用于 UI 拼接展示 */
    parentName?: string;
    courseRemainingTimes: number | null;
    cardType: string;
    /** ROOT/CHILD/SINGLE */
    packageRole: string;
    /** 课程时长（分钟），从权益卡模板/后端返回的 courseDuration 取 */
    courseDuration?: number;
}

const bookingStep = ref(0);
const submitLoading = ref(false);
const memberSearchLoading = ref(false);
const memberSearched = ref(false);
const memberOptions = ref<MemberSearchResultDTO[]>([]);
const packageOptions = ref<BookingPackageOption[]>([]);
const packageLoading = ref(false);

/** 用于两层列表展示：保留后端返回的原始卡结构（含 subPackages），过滤掉 VENUE */
const packagesForDisplay = ref<any[]>([]);
/** 已展开的组合卡 id 集合（用于控制列表展开状态） */
const expandedComboIds = reactive(new Set<string>());

let searchTimer: number | null = null;

const bookingForm = reactive({
    memberId: undefined as string | undefined,
    packageId: undefined as string | undefined,
});

const queryForm = reactive({
    venueId: undefined as string | undefined,
});

const dateRange = ref<[string, string] | undefined>();

const tableData = computed<ScheduleTableRow[]>(() => {
    return overview.value?.coaches || [];
});

const dateList = computed<string[]>(() => {
    if (!overview.value?.startDate || !overview.value?.endDate) {
        return [];
    }

    const result: string[] = [];
    let current = dayjs(overview.value.startDate);
    const end = dayjs(overview.value.endDate);

    while (current.isBefore(end) || current.isSame(end, 'day')) {
        result.push(current.format('YYYY-MM-DD'));
        current = current.add(1, 'day');
    }

    return result;
});

const columns = computed<TableColumnsType>(() => {
    const coachColumn: TableColumnsType[number] = {
        title: '教练',
        dataIndex: 'coachName',
        key: 'coachName',
        width: 190,
        fixed: 'left',
    };

    const dayColumns: TableColumnsType = dateList.value.map((date) => {
        const d = dayjs(date);

        return {
            title: `${d.format('MM-DD')} ${getWeekText(d.day())}`,
            dataIndex: `day_${date}`,
            key: `day_${date}`,
            width: 160,
            align: 'center',
        };
    });

    return [coachColumn, ...dayColumns];
});

const tableScrollX = computed(() => {
    return 190 + dateList.value.length * 160;
});

const ScheduleDayCell = defineComponent({
    name: 'ScheduleDayCell',
    props: {
        day: {
            type: Object as () => CoachDayScheduleVO | undefined,
            default: undefined,
        },
    },
    emits: ['click'],
    setup(props, {emit}) {
        return () => {
            const day = props.day;

            if (!day) {
                return h(
                    'div',
                    {
                        class: ['day-cell', 'day-empty'],
                        onClick: () => emit('click'),
                    },
                    '—',
                );
            }

            if (!day.hasSchedule) {
                return h(
                    'div',
                    {
                        class: ['day-cell', 'day-empty'],
                        onClick: () => emit('click'),
                    },
                    '无排班',
                );
            }

            if (day.isRestDay === ScheduleConstants.REST_DAY_YES) {
                return h(
                    'div',
                    {
                        class: ['day-cell', 'day-rest'],
                        onClick: () => emit('click'),
                    },
                    '休息',
                );
            }

            const isLeave = day.isLeave === ScheduleConstants.SCHEDULE_STATUS_LEAVE;

            const cls = [
                'day-cell',
                isLeave ? 'day-leave' : day.bookedSlots > 0 ? 'day-booked' : 'day-normal',
            ];

            return h(
                'div',
                {
                    class: cls,
                    onClick: () => emit('click'),
                },
                [
                    h('div', {class: 'day-header'}, [
                        isLeave
                            ? h('span', {class: 'leave-label'}, '请假')
                            : h('span', {class: 'normal-label'}, '正常'),
                        h('span', {class: 'work-time'}, formatWorkTime(day)),
                    ]),
                    h('div', {class: 'day-stats'}, [
                        h('span', {class: 'stat stat-available'}, `可 ${day.availableSlots || 0}`),
                        h('span', {class: 'stat stat-booked'}, `约 ${day.bookedSlots || 0}`),
                        h('span', {class: 'stat stat-blocked'}, `锁 ${day.blockedSlots || 0}`),
                    ]),
                    h('div', {class: 'day-booking-count'}, `${day.bookings?.length || 0} 个预约`),
                ],
            );
        };
    },
});

function isDayColumn(dataIndex: unknown): dataIndex is string {
    return typeof dataIndex === 'string' && dataIndex.startsWith('day_');
}

function getDayByColumn(
    record: CoachScheduleRowVO,
    dataIndex: unknown,
): CoachDayScheduleVO | undefined {
    if (!isDayColumn(dataIndex)) return undefined;
    const date = dataIndex.replace('day_', '');
    return record.days?.find((item) => item.date === date);
}

function getWeekText(day: number) {
    const map: Record<number, string> = {
        0: '周日',
        1: '周一',
        2: '周二',
        3: '周三',
        4: '周四',
        5: '周五',
        6: '周六',
    };
    return map[day] || '';
}

function getCoachAvatarText(name?: string) {
    return name?.slice(0, 1) || '教';
}

function normalizeTime(value?: string) {
    if (!value) return '';
    return value.length >= 5 ? value.slice(0, 5) : value;
}

function formatWorkTime(day?: CoachDayScheduleVO | null) {
    if (!day?.workStartTime || !day?.workEndTime) return '-';
    return `${normalizeTime(day.workStartTime)}-${normalizeTime(day.workEndTime)}`;
}

function getSlotTagColor(status?: string) {
    if (status === ScheduleConstants.SLOT_STATUS_AVAILABLE) return 'green';
    if (status === ScheduleConstants.SLOT_STATUS_BOOKED) return 'blue';
    if (status === ScheduleConstants.SLOT_STATUS_BLOCKED) return 'orange';
    return 'default';
}

function getSlotStatusText(status?: string) {
    const map: Record<string, string> = {
        [ScheduleConstants.SLOT_STATUS_AVAILABLE]: '可用',
        [ScheduleConstants.SLOT_STATUS_BOOKED]: '已约',
        [ScheduleConstants.SLOT_STATUS_BLOCKED]: '锁定',
    };
    return status ? map[status] || status : '-';
}

function getSlotClass(status?: string) {
    return {
        'slot-available': status === ScheduleConstants.SLOT_STATUS_AVAILABLE,
        'slot-booked': status === ScheduleConstants.SLOT_STATUS_BOOKED,
        'slot-blocked': status === ScheduleConstants.SLOT_STATUS_BLOCKED,
    };
}

async function handleSearch() {
    loading.value = true;
    try {
        const params: Record<string, unknown> = {includeSlots: false};
        if (queryForm.venueId !== undefined) params.venueId = queryForm.venueId;
        if (dateRange.value?.[0]) params.startDate = dateRange.value[0];
        if (dateRange.value?.[1]) params.endDate = dateRange.value[1];
        overview.value = await getAdminScheduleOverviewApi(params);

        // 教练头像 fileId -> previewUrl
        const coaches = overview.value?.coaches || [];
        const fileIds: string[] = [];
        coaches.forEach((coach) => {
            const avatar = coach.coachAvatar;
            if (avatar && /^\d+$/.test(String(avatar))) {
                fileIds.push(String(avatar));
            }
        });

        if (fileIds.length > 0) {
            try {
                const results = await batchGetFilePreviewApi({fileIds});
                coachAvatarPreviewMap.clear();
                results.forEach((item) => {
                    coachAvatarPreviewMap.set(String(item.fileId), item.previewUrl);
                });
            } catch (e) {
                console.error('批量获取教练头像失败:', e);
            }
        }
    } finally {
        loading.value = false;
    }
}

function handleReset() {
    queryForm.venueId = undefined;
    dateRange.value = undefined;
    overview.value = null;
}

async function loadVenueOptions() {
    try {
        venueOptions.value = await getVenueOptionsApi();

        // 默认选择第一个场馆（用户未主动选择时）
        if (
            (queryForm.venueId === undefined || queryForm.venueId === null || queryForm.venueId === '') &&
            venueOptions.value.length > 0
        ) {
            queryForm.venueId = venueOptions.value[0].id;
        }
    } catch (e) {
        console.error('加载场馆列表失败:', e);
    }
}

async function handleOpenDayDetail(coach: CoachScheduleRowVO, day?: CoachDayScheduleVO) {
    if (!day) return;
    if (!coach.coachId) {
        message.warning('教练ID不能为空');
        return;
    }

    selectedCoach.value = coach;
    selectedDay.value = day;
    detailDrawerOpen.value = true;
    detailLoading.value = true;

    try {
        const result = await getAdminScheduleDayDetailApi({
            venueId: queryForm.venueId,
            coachId: coach.coachId,
            startDate: day.date,
            includeSlots: true,
        });

        const detailCoach = result.coaches?.[0];
        const detailDay = detailCoach?.days?.[0];
        if (detailCoach) selectedCoach.value = detailCoach;
        if (detailDay) selectedDay.value = detailDay;
    } finally {
        detailLoading.value = false;
    }
}

// ==================== 预约创建相关 ====================

const selectedMemberName = computed(() => {
    const member = memberOptions.value.find((m) => String(m.id) === String(bookingForm.memberId));
    return member?.name || member?.nickname || '-';
});

const selectedPackageName = computed(() => {
    const pkg = packageOptions.value.find((p) => String(p.id) === String(bookingForm.packageId));
    if (!pkg) return '-';
    return pkg.parentName ? `${pkg.parentName} - ${pkg.packageName}` : pkg.packageName;
});

/**
 * 选中的课程时长（分钟）：
 * - 优先使用权益卡模板返回的 courseDuration
 * - 若未返回，则用当前 slot 的 endTime - startTime 兜底
 */
const selectedCourseDuration = computed(() => {
    const pkg = packageOptions.value.find((p) => String(p.id) === String(bookingForm.packageId));
    if (pkg && typeof pkg.courseDuration === 'number' && pkg.courseDuration > 0) {
        return pkg.courseDuration;
    }
    if (selectedSlot.value) {
        const start = dayjs(selectedSlot.value.startTime, 'HH:mm');
        const end = dayjs(selectedSlot.value.endTime, 'HH:mm');
        return end.diff(start, 'minute');
    }
    return 0;
});

/**
 * 预约时间范围：startTime + courseDuration -> 结束时间
 * 例：10:00 + 45分钟 -> "10:00 - 10:45"
 */
const bookingTimeRange = computed(() => {
    if (!selectedSlot.value) return '-';
    const startTime = selectedSlot.value.startTime;
    const start = dayjs(startTime, 'HH:mm');
    const end = start.add(selectedCourseDuration.value, 'minute');
    const endTime = end.format('HH:mm');
    return `${startTime} - ${endTime}`;
});

async function handleMemberSearch(value: string) {
    if (!value || value.length < 1) {
        memberOptions.value = [];
        memberSearched.value = false;
        return;
    }

    if (searchTimer) clearTimeout(searchTimer);

    searchTimer = window.setTimeout(async () => {
        memberSearchLoading.value = true;
        try {
            const params: MemberSearchRequest = {
                phone: value,
                name: value,
                nickname: value,
                page: 1,
                pageSize: 20,
            };

            const res = await searchAdminMembersApi(params);
            const data = (res as any).data || res;
            const normalized = normalizePageResult(data);

            memberOptions.value = normalized.list || [];
            memberSearched.value = true;

            if (memberOptions.value.length === 0) {
                message.info('未找到匹配的会员');
            }
        } catch {
            message.error('搜索会员失败');
        } finally {
            memberSearchLoading.value = false;
        }
    }, 300);
}

function handleSearchFocus() {
    if (memberOptions.value.length > 0) return;
    memberSearched.value = false;
}

function getMatchTypeColor(matchType: string) {
    switch (matchType) {
        case 'PHONE':
            return 'blue';
        case 'NAME':
            return 'green';
        case 'NICKNAME':
            return 'orange';
        default:
            return 'default';
    }
}

function getMatchTypeText(matchType: string) {
    switch (matchType) {
        case 'PHONE':
            return '手机号匹配';
        case 'NAME':
            return '姓名匹配';
        case 'NICKNAME':
            return '昵称匹配';
        default:
            return '匹配';
    }
}

/**
 * 安全获取「课程剩余次数」
 * - 优先取 courseRemainingTimes
 * - 若缺失/null，则用 courseTotalTimes - courseUsedTimes 兜底
 */
function resolveCourseRemaining(pkg: {
    courseRemainingTimes?: number | null;
    courseTotalTimes?: number | null;
    courseUsedTimes?: number;
}): number {
    if (typeof pkg.courseRemainingTimes === 'number' && Number.isFinite(pkg.courseRemainingTimes)) {
        return pkg.courseRemainingTimes;
    }
    const total = typeof pkg.courseTotalTimes === 'number' ? pkg.courseTotalTimes : 0;
    const used = typeof pkg.courseUsedTimes === 'number' ? pkg.courseUsedTimes : 0;
    return Math.max(0, total - used);
}

/** 模板中使用：返回剩余次数的字符串；和 resolveCourseRemaining 逻辑一致 */
function resolveCourseRemainingSafe(pkg: any): number {
    return resolveCourseRemaining(pkg || {});
}

/** 获取组合卡下的 COURSE 类型子卡数组（仅剩余次数 > 0 的） */
function getCourseChildrenOfCombo(comboPkg: any): any[] {
    const subPackages = Array.isArray((comboPkg as any)?.subPackages)
        ? (comboPkg as any).subPackages
        : [];
    return subPackages.filter((sub: any) => {
        const cardType = String((sub as any).cardType ?? '').toUpperCase().trim();
        if (cardType !== 'COURSE') return false;
        const remaining = resolveCourseRemainingSafe(sub);
        return remaining > 0;
    });
}

/** 组合卡：返回可用子卡数量 */
function getCourseChildrenCount(comboPkg: any): number {
    return getCourseChildrenOfCombo(comboPkg).length;
}

/** 切换组合卡展开/收起状态 */
function toggleComboExpand(comboId: string) {
    if (expandedComboIds.has(comboId)) {
        expandedComboIds.delete(comboId);
    } else {
        expandedComboIds.add(comboId);
    }
}

/** 选择独立课程卡：设置 packageId 为其自身 id */
function selectStandalonePackage(pkg: any) {
    bookingForm.packageId = String(pkg.id);
    console.log(`[选择课程卡] id=${bookingForm.packageId}, name=${pkg.packageName}`);
}

/** 选择组合卡子卡：设置 packageId 为 `${父卡id}_${子卡id}` */
function selectComboChildPackage(comboPkg: any, subPkg: any) {
    bookingForm.packageId = `${String(comboPkg.id)}_${String(subPkg.id)}`;
    console.log(`[选择组合卡子卡] id=${bookingForm.packageId}, parent=${comboPkg.packageName}, child=${subPkg.packageName}`);
}

/**
 * 处理会员权益卡数据，转换为预约选项格式（精确匹配 cardType 枚举）
 *  - VENUE：场地卡，不用于约课，直接跳过
 *  - COMBO：组合卡，必须展开子卡，只取 COURSE 类型的子卡
 *  - COURSE：独立课程卡，直接加入选项
 *  - courseRemainingTimes 为 null/undefined 时，使用 courseTotalTimes - courseUsedTimes 兜底
 */
function processPackagesToBookingOptions(packages: AdminMemberPackageListDTO[]): BookingPackageOption[] {
    const options: BookingPackageOption[] = [];

    for (const pkg of packages) {
        // 精确匹配：cardType 应为 'VENUE' | 'COMBO' | 'COURSE'
        const cardType = String(pkg.cardType ?? '').toUpperCase().trim();

        if (cardType === 'VENUE') {
            // VENUE 场地卡 — 不用于约课，跳过
            continue;
        }

        if (cardType === 'COMBO') {
            // COMBO 组合卡 — 必须展开子卡，只取 COURSE 类型的子卡
            const subPackages =
                (Array.isArray((pkg as any)?.subPackages) && (pkg as any).subPackages.length > 0)
                    ? (pkg as any).subPackages
                    : (Array.isArray((pkg as any)?.children) && (pkg as any).children.length > 0)
                        ? (pkg as any).children
                        : (Array.isArray((pkg as any)?.childPackages) && (pkg as any).childPackages.length > 0)
                            ? (pkg as any).childPackages
                            : [];

            if (subPackages.length === 0) {
                console.warn(
                    `[booking] 组合卡「${pkg.packageName ?? pkg.id}」(cardType=COMBO) 没有返回子卡(subPackages)，` +
                        `无法确定扣次目标，已跳过。建议后端返回组合卡的子卡数组。`,
                );
                continue;
            }

            for (const subPkg of subPackages) {
                const subCardType = String((subPkg as any).cardType ?? '').toUpperCase().trim();

                // 子卡必须是 COURSE 类型才加入（VENUE 子卡也跳过）
                if (subCardType !== 'COURSE') continue;

                const remaining = resolveCourseRemaining({
                    courseRemainingTimes: (subPkg as any).courseRemainingTimes,
                    courseTotalTimes: (subPkg as any).courseTotalTimes,
                    courseUsedTimes: (subPkg as any).courseUsedTimes,
                });
                if (remaining <= 0) continue;

                options.push({
                    id: `${String(pkg.id)}_${String(subPkg.id)}`,
                    packageId: String(subPkg.id),        // 扣次目标 = 子卡 ID
                    parentPackageId: String(pkg.id),     // 组合卡父卡 ID = 虚拟容器 ID
                    packageName: subPkg.packageName || '子卡',
                    parentName: pkg.packageName,
                    courseRemainingTimes: remaining,
                    cardType: subCardType,
                    packageRole: String((subPkg as any).packageRole ?? 'CHILD'),
                    courseDuration: (subPkg as any).courseDuration,
                });
            }
            continue;
        }

        if (cardType === 'COURSE') {
            // COURSE 独立课程卡 — 直接加入选项
            const remaining = resolveCourseRemaining(pkg);
            if (remaining <= 0) continue;

            options.push({
                id: String(pkg.id),
                packageId: String(pkg.id),
                packageName: pkg.packageName,
                courseRemainingTimes: remaining,
                cardType: cardType,
                packageRole: String((pkg as any).packageRole ?? 'SINGLE'),
                courseDuration: (pkg as any).courseDuration,
            });
            continue;
        }

        // 未知 cardType — 打印警告并跳过
        console.warn(
            `[booking] 未知 cardType="${cardType}"，权益卡「${pkg.packageName ?? pkg.id}」已跳过。` +
                `期望的值为: VENUE, COMBO, COURSE`,
        );
    }

    return options;
}

async function nextStep() {
    if (bookingStep.value === 0 && bookingForm.memberId) {
        packageLoading.value = true;
        bookingForm.packageId = undefined;

        // 🔍 关键诊断：打印会员 ID 的类型和值
        console.log('%c[booking-nextStep] === 开始获取权益卡 ===', 'background:#1976d2;color:#fff;font-weight:bold;padding:4px 8px;');
        console.log(`[booking-nextStep] 当前会员 ID 值:`, bookingForm.memberId);
        console.log(`[booking-nextStep] 当前会员 ID 类型:`, typeof bookingForm.memberId);
        console.log(`[booking-nextStep] String(会员ID) =`, String(bookingForm.memberId));

        // 查找当前会员名称
        const currentMember = memberOptions.value.find((m) => String(m.id) === String(bookingForm.memberId));
        console.log(`[booking-nextStep] 当前匹配到的会员:`, currentMember);

        try {
            const packages = await getAdminPackagesByMemberIdApi(String(bookingForm.memberId));

            // 处理权益卡数据
            // 1. packagesForDisplay：保留原始层级，仅过滤 VENUE（用于两层列表展示）
            packagesForDisplay.value = (packages || []).filter(
                (pkg: any) => String(pkg.cardType ?? '').toUpperCase().trim() !== 'VENUE',
            );
            // 2. packageOptions：扁平化选项（独立卡 + 组合卡子卡），用于 selectedPackageName 和 submitBooking 查找
            packageOptions.value = processPackagesToBookingOptions(packages || []);

            // 重置展开状态和选择
            expandedComboIds.clear();
            bookingForm.packageId = undefined;

            if (packageOptions.value.length === 0) {
                message.warning('该会员暂无可用的课程权益');
            }
        } catch (e) {
            console.error('[booking-nextStep] 获取会员权益异常:', e);
            message.error('获取会员权益失败');
            packageOptions.value = [];
            packagesForDisplay.value = [];
        } finally {
            packageLoading.value = false;
        }

        bookingStep.value = 1;
    } else if (bookingStep.value === 1 && bookingForm.packageId) {
        console.log('[booking-nextStep] 选择的课程 ID:', bookingForm.packageId, '类型:', typeof bookingForm.packageId);
        bookingStep.value = 2;
    }
}


function prevStep() {
    if (bookingStep.value > 0) bookingStep.value--;
}

function openBookingModal(slot: AdminScheduleSlotVO) {
    if (slot.status !== ScheduleConstants.SLOT_STATUS_AVAILABLE) return;

    selectedSlot.value = slot;
    bookingForm.memberId = undefined;
    bookingForm.packageId = undefined;
    bookingStep.value = 0;
    packageOptions.value = [];
    packagesForDisplay.value = [];
    expandedComboIds.clear();
    memberSearched.value = false;
    memberOptions.value = [];
    bookingModalOpen.value = true;
}

function cancelBooking() {
    bookingModalOpen.value = false;
    bookingStep.value = 0;
}

async function submitBooking() {
    if (!selectedSlot.value || !bookingForm.memberId || !bookingForm.packageId) {
        message.warning('请完成所有必填项');
        return;
    }

    // 解析选择的权益卡信息（String 化比较，防止 number/string 类型漂移）
    const selectedPkg = packageOptions.value.find((p) => String(p.id) === String(bookingForm.packageId));
    if (!selectedPkg) {
        message.warning('请选择有效的权益卡');
        return;
    }

    // 获取会员信息
    const selectedMember = memberOptions.value.find((m) => String(m.id) === String(bookingForm.memberId));

    // 课程时长（分钟）：优先使用权益卡模板返回的 courseDuration；与步骤3展示保持一致
    const courseDuration: number = selectedCourseDuration.value;

    submitLoading.value = true;
    try {
        // 构建预约请求参数
        // - 独立课程卡：packageId = 自身 id；parentPackageId = undefined
        // - 组合卡子卡：packageId = 子卡 id（扣次目标）；parentPackageId = 父卡 id（虚拟容器）
        const bookingData: AdminCreateBookingDTO = {
            memberId: bookingForm.memberId,
            memberName: selectedMember?.name || selectedMember?.nickname || undefined,
            venueId: queryForm.venueId || undefined,
            coachId: selectedCoach.value?.coachId || undefined,
            bookingDate: selectedDay.value?.date || undefined,
            startTime: selectedSlot.value.startTime,
            courseDuration: courseDuration,
            packageId: selectedPkg.packageId,
            packageName: selectedPkg.parentName
                ? `${selectedPkg.parentName} - ${selectedPkg.packageName}`
                : selectedPkg.packageName,
            parentPackageId: selectedPkg.parentPackageId, // 仅组合卡场景有值
            status: 2, // 管理后台一般默认为已确认
        };

        console.log('[booking-submit] payload:', bookingData);

        // 调用创建预约API
        await createAdminBookingApi(bookingData);

        message.success('预约创建成功');
        bookingModalOpen.value = false;

        if (selectedCoach.value && selectedDay.value) {
            await handleOpenDayDetail(selectedCoach.value, selectedDay.value);
        }
    } catch (e) {
        console.error('[booking-submit] error:', e);
        message.error('预约创建失败');
    } finally {
        submitLoading.value = false;
    }
}

/**
 * 取消预约
 * - 点击预约条目上的三点菜单中的"取消预约"
 * - 弹确认框 → 调用 cancelAdminBookingApi → 刷新当天数据
 */
async function handleCancelBooking(booking: any) {
    const bookingId = booking?.bookingId ?? booking?.id ?? booking?.bookingNo;
    if (!bookingId) {
        message.warning('无法识别该预约，无法取消');
        return;
    }

    AModal.confirm({
        title: '确认取消预约',
        content: `确认取消 ${booking.memberName || '该会员'} 的预约吗？取消后将返还对应权益次数。`,
        okText: '确认取消',
        okButtonProps: { danger: true },
        cancelText: '不取消',
        async onOk() {
            try {
                await cancelAdminBookingApi({
                    bookingId: String(bookingId),
                    reason: '管理员手动取消',
                    restoreTimes: true, // 默认返还次数
                });
                message.success('已取消预约');

                // 刷新当前教练 + 当天的排课数据
                if (selectedCoach.value && selectedDay.value) {
                    await handleOpenDayDetail(selectedCoach.value, selectedDay.value);
                }
            } catch (e) {
                console.error('[cancel-booking] error:', e);
                message.error('取消预约失败');
            }
        },
    });
}

/**
 * 打开签到弹窗
 * 默认签到时间为当前时间，管理员可手动调整
 */
function handleCheckInBooking(booking: any) {
    const bookingId = booking?.bookingId ?? booking?.id ?? booking?.bookingNo;
    if (!bookingId) {
        message.warning('无法识别该预约，无法签到');
        return;
    }

    checkInBooking.value = booking;
    // 默认签到时间为当前时间（yyyy-MM-ddTHH:mm:ss 格式，后端 LocalDateTime 友好）
    checkInForm.checkInTime = dayjs().format('YYYY-MM-DDTHH:mm:ss');
    checkInForm.force = false;
    checkInForm.reason = '';
    checkInSubmitting.value = false;
    checkInModalOpen.value = true;
}

/**
 * 确认签到
 */
async function confirmCheckIn() {
    const booking = checkInBooking.value;
    if (!booking) {
        message.warning('未选择预约');
        return;
    }

    const bookingId = booking?.bookingId ?? booking?.id ?? booking?.bookingNo;
    if (!bookingId) {
        message.warning('无法识别该预约，无法签到');
        return;
    }

    // 强制签到时必须填写原因
    if (checkInForm.force && !checkInForm.reason.trim()) {
        message.warning('强制签到时必须填写原因');
        return;
    }

    checkInSubmitting.value = true;
    try {
        const result = await adminCheckInBookingApi(String(bookingId), {
            checkInTime: checkInForm.checkInTime || undefined,
            force: checkInForm.force,
            reason: checkInForm.reason.trim() || undefined,
        });

        message.success(
            `签到成功${result.memberName ? `：${result.memberName}` : ''}` +
            (result.checkInTime ? `（签到时间：${result.checkInTime}）` : ''),
        );

        checkInModalOpen.value = false;

        // 刷新当前教练 + 当天的排课数据
        if (selectedCoach.value && selectedDay.value) {
            await handleOpenDayDetail(selectedCoach.value, selectedDay.value);
        }
    } catch (e: any) {
        console.error('[check-in] error:', e);
        message.error(e?.message || '签到失败');
    } finally {
        checkInSubmitting.value = false;
    }
}

/**
 * 调整预约：异步加载目标教练 + 日期下的可用时间片
 * 通过 getAdminScheduleDayDetailApi 获取当天详情，只过滤出状态为「可用」的 slot
 */
async function loadAvailableSlotsForReschedule(targetCoachId: string, targetDate: string) {
    if (!targetCoachId || !targetDate) {
        availableSlotsForReschedule.value = [];
        return;
    }

    rescheduleSlotsLoading.value = true;
    try {
        const result = await getAdminScheduleDayDetailApi({
            venueId: queryForm.venueId,
            coachId: targetCoachId,
            startDate: targetDate,
            includeSlots: true,
        });

        const detailCoach = result.coaches?.[0];
        const detailDay = detailCoach?.days?.[0];
        const slots = (detailDay?.slots || []) as AdminScheduleSlotVO[];
        availableSlotsForReschedule.value = slots.filter(
            (slot) => slot.status === ScheduleConstants.SLOT_STATUS_AVAILABLE,
        );
    } catch (e) {
        console.error('[load-reschedule-slots] error:', e);
        message.error('加载目标时间片失败');
        availableSlotsForReschedule.value = [];
    } finally {
        rescheduleSlotsLoading.value = false;
    }
}

/**
 * 调整预约日期禁用规则：只能选择今天及以后
 */
function disabledRescheduleDate(current: dayjs.Dayjs) {
    const today = dayjs().startOf('day');
    return current && current < today;
}

/**
 * 点击「调整预约」按钮，打开调整弹窗
 * 初始化：目标教练 = 当前教练，目标日期 = 当前日期；并拉取对应时间片
 */
async function handleRescheduleBooking(booking: any) {
    const bookingId = booking?.bookingId ?? booking?.id ?? booking?.bookingNo;
    if (!bookingId) {
        message.warning('无法识别该预约，无法调整');
        return;
    }

    const initialCoachId = selectedCoach.value?.coachId
        ?? String(booking?.coachId ?? '');
    const initialDate = selectedDay.value?.date ?? booking?.bookingDate;
    if (!initialCoachId || !initialDate) {
        message.warning('缺少教练或日期信息，无法调整');
        return;
    }

    reschedulingBooking.value = booking;
    rescheduleForm.targetCoachId = String(initialCoachId);
    rescheduleForm.targetDate = String(initialDate);
    rescheduleForm.newSlot = undefined;
    rescheduleForm.newStartTime = undefined;
    rescheduleSubmitLoading.value = false;
    rescheduleModalOpen.value = true;

    // 初始拉取当天可用时间片
    await loadAvailableSlotsForReschedule(
        rescheduleForm.targetCoachId,
        rescheduleForm.targetDate,
    );
}

/**
 * 切换目标教练 / 目标日期时：清空已选时间片并重新加载可用 slots
 */
async function handleRescheduleCoachOrDateChange() {
    rescheduleForm.newSlot = undefined;
    rescheduleForm.newStartTime = undefined;
    if (rescheduleForm.targetCoachId && rescheduleForm.targetDate) {
        await loadAvailableSlotsForReschedule(
            rescheduleForm.targetCoachId,
            rescheduleForm.targetDate,
        );
    } else {
        availableSlotsForReschedule.value = [];
    }
}

/**
 * 选择调整后的新时间片
 */
function selectRescheduleSlot(slot: AdminScheduleSlotVO) {
    if (slot.status !== ScheduleConstants.SLOT_STATUS_AVAILABLE) {
        message.warning('该时间片不可用，请选择其他时段');
        return;
    }
    rescheduleForm.newSlot = slot;
    rescheduleForm.newStartTime = slot.startTime;
}

/**
 * 关闭调整预约弹窗，重置状态
 */
function closeRescheduleModal() {
    rescheduleModalOpen.value = false;
    reschedulingBooking.value = null;
    rescheduleForm.targetCoachId = undefined;
    rescheduleForm.targetDate = undefined;
    rescheduleForm.newSlot = undefined;
    rescheduleForm.newStartTime = undefined;
    rescheduleSubmitLoading.value = false;
    rescheduleSlotsLoading.value = false;
    availableSlotsForReschedule.value = [];
}

/**
 * 提交调整预约
 * 调用 updateAdminBookingApi，修改预约的教练 / 日期 / 时间
 */
async function submitRescheduleBooking() {
    if (!reschedulingBooking.value) {
        message.warning('缺少原预约信息');
        return;
    }
    if (!rescheduleForm.targetCoachId) {
        message.warning('请选择目标教练');
        return;
    }
    if (!rescheduleForm.targetDate) {
        message.warning('请选择目标日期');
        return;
    }
    if (!rescheduleForm.newSlot || !rescheduleForm.newStartTime) {
        message.warning('请选择新的预约时间');
        return;
    }

    const bookingId = reschedulingBooking.value?.bookingId
        ?? reschedulingBooking.value?.id
        ?? reschedulingBooking.value?.bookingNo;

    if (!bookingId) {
        message.warning('无法识别原预约ID');
        return;
    }

    // 课程时长（分钟）：优先原预约的 duration / courseDuration，兜底 60
    const durationMinutes: number =
        (typeof reschedulingBooking.value.duration === 'number' && reschedulingBooking.value.duration > 0)
            ? reschedulingBooking.value.duration
            : (typeof reschedulingBooking.value.courseDuration === 'number' && reschedulingBooking.value.courseDuration > 0)
                ? reschedulingBooking.value.courseDuration
                : (typeof selectedCourseDuration.value === 'number' && selectedCourseDuration.value > 0)
                    ? selectedCourseDuration.value
                    : 60;

    const payload: AdminUpdateBookingDTO = {
        bookingId: String(bookingId),
        targetVenueId: queryForm.venueId,
        targetCoachId: rescheduleForm.targetCoachId,
        targetDate: rescheduleForm.targetDate,
        targetStartTime: rescheduleForm.newStartTime,
        durationMinutes,
        reason: '管理员调整预约',
        operatorName: 'ADMIN',
    };

    rescheduleSubmitLoading.value = true;
    try {
        console.log('[reschedule-submit] payload:', payload);
        await updateAdminBookingApi(payload);

        message.success('预约调整成功');
        closeRescheduleModal();

        // 刷新当前教练 + 当天的排课数据（如果仍在抽屉查看同天）
        if (selectedCoach.value && selectedDay.value) {
            await handleOpenDayDetail(selectedCoach.value, selectedDay.value);
        }
    } catch (e) {
        console.error('[reschedule-booking] error:', e);
        message.error('调整预约失败');
    } finally {
        rescheduleSubmitLoading.value = false;
    }
}

// 生成排班相关函数

/**
 * 日期禁用规则：只能选择今天及以后，最多选择未来14天
 */
function disabledGenerateDate(current: dayjs.Dayjs) {
    const today = dayjs().startOf('day');
    const maxDate = dayjs().add(14, 'day').endOf('day');
    return current && (current < today || current > maxDate);
}

/**
 * 打开生成排班弹窗
 */
function openGenerateModal() {
    if (!queryForm.venueId) {
        message.warning('请先选择场馆');
        return;
    }
    generateDateRange.value = [];
    generateWorkStart.value = dayjs('10:00', 'HH:mm');
    generateWorkEnd.value = dayjs('22:00', 'HH:mm');
    generateModalOpen.value = true;
}

/**
 * 确认生成排班
 */
async function handleGenerateConfirm() {
    const [startDate, endDate] = generateDateRange.value;
    if (!startDate || !endDate) {
        message.warning('请选择日期范围');
        return;
    }

    const daysDiff = dayjs(endDate).diff(dayjs(startDate), 'day') + 1;
    if (daysDiff > 14) {
        message.warning('日期范围不能超过14天');
        return;
    }

    if (!generateWorkStart.value || !generateWorkEnd.value) {
        message.warning('请设置上班和下班时间');
        return;
    }

    const workStart = generateWorkStart.value.format('HH:mm');
    const workEnd = generateWorkEnd.value.format('HH:mm');

    generating.value = true;
    try {
        const result = await generateScheduleRangeApi({
            venueId: queryForm.venueId,
            startDate,
            endDate,
            workStart,
            workEnd,
        });
        message.success(`成功生成 ${result.insertCount} 条排班记录`);
        generateModalOpen.value = false;
        await handleSearch(); // 刷新页面数据
    } catch (e: any) {
        message.error(e?.message || '生成排班失败');
    } finally {
        generating.value = false;
    }
}

/* =========================================================
 * 排班单元格右键菜单 - 处理函数
 * =======================================================*/

/**
 * 右键菜单总入口：根据 key 分发
 */
function handleDayCellContextMenuClick(
    key: string,
    coach: CoachScheduleRowVO,
    day?: CoachDayScheduleVO,
) {
    if (!coach?.coachId) {
        message.warning('缺少教练ID');
        return;
    }
    const date = day?.date;
    if (!date) {
        message.warning('缺少日期');
        return;
    }

    switch (key) {
        case 'ADJUST_WORK_TIME':
            openAdjustWorkTimeModal(coach, day);
            break;
        case 'SET_REST_DAY':
            handleSetRestDay(coach, day);
            break;
        case 'CANCEL_REST_DAY':
            handleCancelRestDay(coach, day);
            break;
        case 'BLOCK_DAY':
            handleBlockDay(coach, day);
            break;
        case 'UNBLOCK_DAY':
            handleUnblockDay(coach, day);
            break;
        default:
            console.warn('[contextmenu] 未知菜单 key:', key);
    }
}

/* =========================================================
 * 排班单元格右键菜单 - 辅助工具
 * =======================================================*/

/**
 * 生成 [startDateStr, endDateStr] 之间的每一天 (含首尾)
 */
function eachDayBetween(startDateStr: string, endDateStr: string): string[] {
    const start = dayjs(startDateStr);
    const end = dayjs(endDateStr);
    if (!start.isValid() || !end.isValid() || start.isAfter(end, 'day')) return [];
    const days: string[] = [];
    let cursor = start;
    let safety = 400;
    while (!cursor.isAfter(end, 'day') && safety-- > 0) {
        days.push(cursor.format('YYYY-MM-DD'));
        cursor = cursor.add(1, 'day');
    }
    return days;
}

/**
 * 判断单个预约是否落在新的工作时间之外（即受到影响）
 * booking.startTime/endTime: HH:mm 或 HH:mm:ss
 * newWorkStart/newWorkEnd:   HH:mm
 */
function isBookingAffectedByWorkTime(
    booking: { startTime?: string; endTime?: string },
    newWorkStart: string,
    newWorkEnd: string,
): { affected: boolean; reason?: string } {
    const s = booking.startTime ? normalizeTime(booking.startTime) : '';
    const e = booking.endTime ? normalizeTime(booking.endTime) : '';
    if (!s || !e) return { affected: false };
    if (s < newWorkStart) {
        return { affected: true, reason: e <= newWorkStart ? '完全落在上班之前' : '开始时间早于新上班时间（被截断）' };
    }
    if (e > newWorkEnd) {
        return { affected: true, reason: s >= newWorkEnd ? '完全落在下班之后' : '结束时间晚于新下班时间（被截断）' };
    }
    return { affected: false };
}

/**
 * 获取一天的排班详情（含 slots + bookings）
 */
async function fetchDayDetailWithBookings(coachId: string, date: string) {
    try {
        const result = await getAdminScheduleDayDetailApi({
            venueId: queryForm.venueId,
            coachId,
            startDate: date,
            includeSlots: true,
        });
        const coach = result.coaches?.[0];
        const day = coach?.days?.[0];
        return {
            coach,
            day,
            slots: (day?.slots || []) as AdminScheduleSlotVO[],
            bookings: (day?.bookings || []) as any[],
        };
    } catch (e) {
        console.error('[fetch-day-detail] error:', e);
        return { coach: undefined, day: undefined, slots: [] as AdminScheduleSlotVO[], bookings: [] as any[] };
    }
}

/**
 * 刷新当前日期范围内受影响的预约列表
 */
async function refreshAffectedBookings() {
    const ctx = adjustWorkTimeContext.value;
    if (!ctx) return;
    if (!adjustWorkTimeForm.dateRange?.length || adjustWorkTimeForm.dateRange.length < 2) {
        message.warning('请先选择调整的日期范围');
        return;
    }
    if (!adjustWorkTimeForm.workStart || !adjustWorkTimeForm.workEnd) {
        message.warning('请先设置新的上班/下班时间');
        return;
    }
    if (!adjustWorkTimeForm.workStart.isBefore(adjustWorkTimeForm.workEnd)) {
        message.warning('下班时间必须晚于上班时间');
        return;
    }

    const workStartStr = adjustWorkTimeForm.workStart.format('HH:mm');
    const workEndStr = adjustWorkTimeForm.workEnd.format('HH:mm');

    const [startDate, endDate] = adjustWorkTimeForm.dateRange;
    const allDays = eachDayBetween(startDate, endDate);
    if (!allDays.length) return;

    adjustWorkTimeChecking.value = true;
    adjustWorkTimeAffected.value = [];
    try {
        const affected: AffectedBookingRow[] = [];
        for (const d of allDays) {
            const { bookings } = await fetchDayDetailWithBookings(ctx.coachId, d);
            for (const b of bookings) {
                const { affected: isAffected, reason } = isBookingAffectedByWorkTime(
                    b,
                    workStartStr,
                    workEndStr,
                );
                if (!isAffected) continue;
                const bookingId = b.bookingId ?? b.id;
                affected.push({
                    rowKey: `${d}-${String(bookingId ?? b.bookingNo ?? Math.random())}`,
                    date: d,
                    bookingId,
                    bookingNo: b.bookingNo,
                    memberName: b.memberName,
                    memberId: b.memberId,
                    packageName: b.packageName,
                    startTime: b.startTime,
                    endTime: b.endTime,
                    duration: b.duration,
                    reason,
                });
            }
        }
        adjustWorkTimeAffected.value = affected;
    } catch (e) {
        console.error('[refresh-affected-bookings] error:', e);
        message.error('检查受影响预约失败');
    } finally {
        adjustWorkTimeChecking.value = false;
    }
}

/* =========================================================
 * 1. 调整工作时间
 * =======================================================*/

/**
 * 打开「调整工作时间」弹窗
 */
function openAdjustWorkTimeModal(coach: CoachScheduleRowVO, day?: CoachDayScheduleVO) {
    const rawStart = day?.workStartTime ?? null;
    const rawEnd = day?.workEndTime ?? null;
    const theDate = day?.date || '';

    adjustWorkTimeContext.value = {
        coachId: String(coach.coachId),
        coachName: coach.coachName,
        date: theDate,
        day,
    };
    adjustWorkTimeForm.dateRange = theDate ? [theDate, theDate] : [];
    adjustWorkTimeForm.workStart = toDayjsTime(rawStart) ?? dayjs('09:00', 'HH:mm');
    adjustWorkTimeForm.workEnd = toDayjsTime(rawEnd) ?? dayjs('18:00', 'HH:mm');
    adjustWorkTimeForm.conflictStrategy = 'REJECT';
    adjustWorkTimeSubmitting.value = false;
    adjustWorkTimeChecking.value = false;
    adjustWorkTimeAffected.value = [];
    adjustWorkTimeModalOpen.value = true;
}

/**
 * 关闭「调整工作时间」弹窗
 */
function closeAdjustWorkTimeModal() {
    adjustWorkTimeModalOpen.value = false;
    adjustWorkTimeContext.value = null;
    adjustWorkTimeForm.dateRange = [];
    adjustWorkTimeForm.workStart = null;
    adjustWorkTimeForm.workEnd = null;
    adjustWorkTimeForm.conflictStrategy = 'REJECT';
    adjustWorkTimeSubmitting.value = false;
    adjustWorkTimeChecking.value = false;
    adjustWorkTimeAffected.value = [];
}

/**
 * 刷新当前打开的排班详情抽屉（如果正好落在被修改的 coach / dateRange 里）
 */
async function refreshDetailIfOverlapping(coachId: string, startDate: string, endDate: string) {
    if (!selectedCoach.value || !selectedDay.value) return;
    if (String(selectedCoach.value.coachId) !== String(coachId)) return;
    if (selectedDay.value.date < startDate || selectedDay.value.date > endDate) return;
    await handleOpenDayDetail(selectedCoach.value, selectedDay.value);
}

/**
 * 提交「调整工作时间」，实现 REJECT / CANCEL_AFFECTED 两种策略
 */
async function submitAdjustWorkTime() {
    if (!adjustWorkTimeContext.value) return;
    const { coachId, coachName } = adjustWorkTimeContext.value;
    if (!coachId) {
        message.warning('缺少教练ID');
        return;
    }
    if (!adjustWorkTimeForm.dateRange?.length || adjustWorkTimeForm.dateRange.length < 2) {
        message.warning('请选择调整的日期范围');
        return;
    }
    if (!adjustWorkTimeForm.workStart || !adjustWorkTimeForm.workEnd) {
        message.warning('请同时设置上班与下班时间');
        return;
    }
    if (!adjustWorkTimeForm.workStart.isBefore(adjustWorkTimeForm.workEnd)) {
        message.warning('下班时间必须晚于上班时间');
        return;
    }

    const workStartStr = adjustWorkTimeForm.workStart.format('HH:mm');
    const workEndStr = adjustWorkTimeForm.workEnd.format('HH:mm');

    const [startDate, endDate] = adjustWorkTimeForm.dateRange;
    const allDays = eachDayBetween(startDate, endDate);
    if (!allDays.length) {
        message.warning('日期范围无效');
        return;
    }

    // 1) 先确保已拿到受影响预约（避免用户没点「重新检查」直接提交）
    if (adjustWorkTimeAffected.value.length === 0 && !adjustWorkTimeChecking.value) {
        await refreshAffectedBookings();
    }

    // 2) REJECT 策略：有冲突 -> 拒绝
    if (adjustWorkTimeForm.conflictStrategy === 'REJECT' && adjustWorkTimeAffected.value.length > 0) {
        message.warning(
            `存在 ${adjustWorkTimeAffected.value.length} 条受影响的预约，请先处理（切换策略或手动取消后重试）`,
        );
        return;
    }

    // 3) CANCEL_AFFECTED 策略：先取消所有受影响预约
    adjustWorkTimeSubmitting.value = true;
    try {
        if (adjustWorkTimeForm.conflictStrategy === 'CANCEL_AFFECTED' && adjustWorkTimeAffected.value.length > 0) {
            const toCancel = adjustWorkTimeAffected.value.filter((r) => r.bookingId != null);
            for (const r of toCancel) {
                const bookingId = String(r.bookingId);
                try {
                    await cancelAdminBookingApi({
                        bookingId,
                        cancelReason: `管理员调整工作时间（${workStartStr}-${workEndStr}）`,
                        operatorName: 'ADMIN',
                    });
                } catch (e) {
                    console.error('[cancel-affected-booking] error:', e, r);
                    message.error(`取消预约失败：${r.bookingNo || bookingId}`);
                    throw e;
                }
            }
        }

        // 4) 按天调用 updateCoachScheduleWorkTimeApi
        const baseReason =
            `管理员调整工作时间范围 ${startDate} ~ ${endDate}，` +
            `新工作时间 ${workStartStr}-${workEndStr}`;
        let successCount = 0;
        for (const d of allDays) {
            const payload: UpdateCoachScheduleWorkTimeDTO = {
                coachId,
                venueId: queryForm.venueId,
                scheduleDate: d,
                workStartTime: workStartStr,
                workEndTime: workEndStr,
                operatorName: 'ADMIN',
                reason: baseReason,
            };
            try {
                console.log('[adjust-work-time] payload:', payload);
                await updateCoachScheduleWorkTimeApi(payload);
                successCount += 1;
            } catch (e) {
                console.error('[adjust-work-time-day] error:', d, e);
                message.error(`${d} 调整工作时间失败`);
                throw e;
            }
        }

        message.success(`工作时间调整成功，共更新 ${successCount} 天`);
        console.log('[adjust-work-time-done] 更新范围:', {
            coachId,
            coachName,
            startDate,
            endDate,
            days: allDays,
            workStart: workStartStr,
            workEnd: workEndStr,
            strategy: adjustWorkTimeForm.conflictStrategy,
            cancelledBookings: adjustWorkTimeAffected.value.length,
        });
        closeAdjustWorkTimeModal();
        await handleSearch();
        await refreshDetailIfOverlapping(coachId, startDate, endDate);
    } catch (e) {
        console.error('[submit-adjust-work-time] error:', e);
    } finally {
        adjustWorkTimeSubmitting.value = false;
    }
}

/* ---------- 2. 设置当天为休息 ---------- */

function handleSetRestDay(coach: CoachScheduleRowVO, day: CoachDayScheduleVO) {
    if (!coach?.coachId || !day?.date) return;

    if (day.isRestDay === ScheduleConstants.REST_DAY_YES) {
        message.info('该日期已为休息日，无需重复设置');
        return;
    }

    AModal.confirm({
        title: `确认将 ${day.date} 设为休息日？`,
        content: `教练：${coach.coachName || coach.coachId}。设置后当天所有时间片将不再可预约。`,
        okText: '确认设置',
        okType: 'warning',
        cancelText: '取消',
        async onOk() {
            try {
                const payload: UpdateCoachScheduleRestDayDTO = {
                    scheduleId: day.scheduleId,
                    coachId: coach.coachId,
                    venueId: queryForm.venueId,
                    scheduleDate: day.date,
                    isRestDay: ScheduleConstants.REST_DAY_YES,
                    operatorName: 'ADMIN',
                    reason: '管理员设置休息日',
                };
                console.log('[set-rest-day] payload:', payload);
                await updateCoachScheduleRestDayApi(payload);

                message.success('已设为休息日');
                await handleSearch();
                if (
                    String(selectedCoach.value?.coachId) === String(coach.coachId) &&
                    selectedDay.value?.date === day.date
                ) {
                    await handleOpenDayDetail(selectedCoach.value, selectedDay.value);
                }
            } catch (e) {
                console.error('[set-rest-day] error:', e);
                message.error('设置休息日失败');
            }
        },
    });
}

/* ---------- 3. 取消当天休息 ---------- */

function handleCancelRestDay(coach: CoachScheduleRowVO, day: CoachDayScheduleVO) {
    if (!coach?.coachId || !day?.date) return;

    if (day.isRestDay !== ScheduleConstants.REST_DAY_YES) {
        message.info('该日期并非休息日，无需取消');
        return;
    }

    AModal.confirm({
        title: `确认取消 ${day.date} 的休息日？`,
        content: `教练：${coach.coachName || coach.coachId}。取消后将恢复为工作日。`,
        okText: '确认取消休息',
        cancelText: '返回',
        async onOk() {
            try {
                const payload: UpdateCoachScheduleRestDayDTO = {
                    scheduleId: day.scheduleId,
                    coachId: coach.coachId,
                    venueId: queryForm.venueId,
                    scheduleDate: day.date,
                    isRestDay: ScheduleConstants.REST_DAY_NO,
                    operatorName: 'ADMIN',
                    reason: '管理员取消休息日',
                };
                console.log('[cancel-rest-day] payload:', payload);
                await updateCoachScheduleRestDayApi(payload);

                message.success('已取消休息日');
                await handleSearch();
                if (
                    String(selectedCoach.value?.coachId) === String(coach.coachId) &&
                    selectedDay.value?.date === day.date
                ) {
                    await handleOpenDayDetail(selectedCoach.value, selectedDay.value);
                }
            } catch (e) {
                console.error('[cancel-rest-day] error:', e);
                message.error('取消休息日失败');
            }
        },
    });
}

/* ---------- 4. 阻塞当日（内部培训等） ---------- */

async function handleBlockDay(coach: CoachScheduleRowVO, day: CoachDayScheduleVO) {
    if (!coach?.coachId || !day?.date) return;

    AModal.confirm({
        title: `确认阻塞 ${day.date} 当日排班？`,
        content: `教练：${coach.coachName || coach.coachId}。将阻塞当日所有已生成的时间片（含可用 / 已预约），已预约时段请提前与会员沟通。`,
        okText: '确认阻塞',
        okType: 'warning',
        cancelText: '返回',
        async onOk() {
            try {
                // 先取当天完整 slots
                const { slots } = await fetchDayDetailWithBookings(String(coach.coachId), day.date);
                const allSlotIds = (slots || []).map((s) => s.slot).filter(Boolean) as string[];
                if (!allSlotIds.length) {
                    message.warning('当日无已生成时间片，无需阻塞');
                    return;
                }
                const payload: BlockCoachScheduleSlotsDTO = {
                    scheduleId: day.scheduleId,
                    coachId: coach.coachId,
                    venueId: queryForm.venueId,
                    scheduleDate: day.date,
                    slots: allSlotIds,
                    reason: '内部培训 / 其他内部占用',
                    operatorName: 'ADMIN',
                };
                console.log('[block-day] payload:', payload);
                await blockCoachScheduleSlotsApi(payload);

                message.success('已阻塞当日排班');
                await handleSearch();
                if (
                    String(selectedCoach.value?.coachId) === String(coach.coachId) &&
                    selectedDay.value?.date === day.date
                ) {
                    await handleOpenDayDetail(selectedCoach.value, selectedDay.value);
                }
            } catch (e) {
                console.error('[block-day] error:', e);
                message.error('阻塞当日失败');
            }
        },
    });
}

/* ---------- 5. 取消阻塞 ---------- */

async function handleUnblockDay(coach: CoachScheduleRowVO, day: CoachDayScheduleVO) {
    if (!coach?.coachId || !day?.date) return;

    if ((day.blockedSlots ?? 0) === 0) {
        message.info('当前日期并无阻塞的时间片');
    }

    AModal.confirm({
        title: `确认取消 ${day.date} 的阻塞？`,
        content: `教练：${coach.coachName || coach.coachId}。取消后当日所有被阻塞的时间片将回到「可预约」状态。`,
        okText: '确认取消阻塞',
        cancelText: '返回',
        async onOk() {
            try {
                const { slots } = await fetchDayDetailWithBookings(String(coach.coachId), day.date);
                const blocked = (slots || [])
                    .filter((s) => s.status === ScheduleConstants.SLOT_STATUS_BLOCKED && s.slot)
                    .map((s) => s.slot as string);
                if (!blocked.length) {
                    message.warning('未找到被阻塞的时间片');
                    return;
                }
                const payload: UnblockCoachScheduleSlotsDTO = {
                    scheduleId: day.scheduleId,
                    coachId: coach.coachId,
                    venueId: queryForm.venueId,
                    scheduleDate: day.date,
                    slots: blocked,
                    operatorName: 'ADMIN',
                    reason: '管理员取消阻塞',
                };
                console.log('[unblock-day] payload:', payload);
                await unblockCoachScheduleSlotsApi(payload);

                message.success('已取消阻塞');
                await handleSearch();
                if (
                    String(selectedCoach.value?.coachId) === String(coach.coachId) &&
                    selectedDay.value?.date === day.date
                ) {
                    await handleOpenDayDetail(selectedCoach.value, selectedDay.value);
                }
            } catch (e) {
                console.error('[unblock-day] error:', e);
                message.error('取消阻塞失败');
            }
        },
    });
}

onMounted(async () => {
    await loadVenueOptions();
    handleSearch();
});

onBeforeUnmount(() => {
});
</script>

<style scoped>
.schedule-overview-page {
    min-height: 100%;
    padding: 16px;
    color: hsl(var(--foreground));
    background: hsl(var(--background));

    --sv-bg-card: hsl(var(--card));
    --sv-bg-soft: hsl(var(--accent));
    --sv-text: hsl(var(--foreground));
    --sv-text-secondary: hsl(var(--muted-foreground));
    --sv-border: hsl(var(--border));
    --sv-border-strong: hsl(var(--border));

    --sv-shadow-hover: 0 4px 12px rgb(0 0 0 / 10%);

    --sv-empty-bg: color-mix(in srgb, var(--sv-bg-card) 90%, var(--sv-text-secondary) 10%);
    --sv-empty-border: var(--sv-border-strong);
    --sv-empty-text: var(--sv-text-secondary);

    --sv-ok-bg: color-mix(in srgb, #52c41a 14%, var(--sv-bg-card));
    --sv-ok-border: color-mix(in srgb, #52c41a 40%, var(--sv-border));
    --sv-ok-text: #52c41a;

    --sv-book-bg: color-mix(in srgb, #1677ff 14%, var(--sv-bg-card));
    --sv-book-border: color-mix(in srgb, #1677ff 40%, var(--sv-border));
    --sv-book-text: #1677ff;

    --sv-warn-bg: color-mix(in srgb, #faad14 14%, var(--sv-bg-card));
    --sv-warn-border: color-mix(in srgb, #faad14 40%, var(--sv-border));
    --sv-warn-text: #fa8c16;
}

.filter-card {
    margin-bottom: 16px;
    background: var(--sv-bg-card);
}

.table-card {
    background: var(--sv-bg-card);
}

/* Card */
.filter-card :deep(.ant-card-head),
.table-card :deep(.ant-card-head) {
    color: var(--sv-text);
    background: var(--sv-bg-card);
    border-bottom-color: var(--sv-border);
}

.filter-card :deep(.ant-card-body),
.table-card :deep(.ant-card-body) {
    background: var(--sv-bg-card);
}

/* 表单输入 */
:deep(.ant-form-item-label > label) {
    color: var(--sv-text-secondary);
}

:deep(.ant-input),
:deep(.ant-input-number),
:deep(.ant-picker),
:deep(.ant-btn:not(.ant-btn-primary)) {
    color: var(--sv-text);
    background: var(--sv-bg-card);
    border-color: var(--sv-border-strong);
}

:deep(.ant-input::placeholder) {
    color: var(--sv-text-secondary);
}

/* Table */
.table-card :deep(.ant-table) {
    color: var(--sv-text);
    background: var(--sv-bg-card);
}

.table-card :deep(.ant-table-container) {
    border-color: var(--sv-border);
}

.table-card :deep(.ant-table-cell) {
    padding: 8px;
    color: var(--sv-text);
    background: var(--sv-bg-card);
    border-color: var(--sv-border);
}

.table-card :deep(.ant-table-thead > tr > th) {
    color: var(--sv-text);
    background: var(--sv-bg-soft);
    border-color: var(--sv-border);
}

.table-card :deep(.ant-table-tbody > tr > td) {
    border-color: var(--sv-border);
}

.table-card :deep(.ant-table-tbody > tr:hover > td) {
    background: color-mix(in srgb, var(--sv-bg-card) 92%, var(--sv-text) 8%);
}

.card-title {
    display: flex;
    align-items: center;
    gap: 12px;
    color: var(--sv-text);
}

/* Coach cell */
.coach-cell {
    display: flex;
    align-items: center;
    gap: 10px;
}

.coach-meta {
    min-width: 0;
}

.coach-name {
    font-weight: 600;
    color: var(--sv-text);
}

.coach-id {
    margin-top: 2px;
    font-size: 12px;
    color: var(--sv-text-secondary);
}

/* Day cell */
.day-cell {
    min-height: 88px;
    padding: 8px;
    border: 1px solid transparent;
    border-radius: 8px;
    cursor: pointer;
    transition: transform 0.18s ease,
    box-shadow 0.18s ease,
    border-color 0.18s ease,
    background-color 0.18s ease;
}

.day-cell:hover {
    transform: translateY(-1px);
    box-shadow: var(--sv-shadow-hover);
}

.day-empty,
.day-rest {
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--sv-empty-text);
    background: var(--sv-empty-bg);
    border-color: var(--sv-empty-border);
}

.day-normal {
    color: var(--sv-text);
    background: var(--sv-ok-bg);
    border-color: var(--sv-ok-border);
}

.day-booked {
    color: var(--sv-text);
    background: var(--sv-book-bg);
    border-color: var(--sv-book-border);
}

.day-leave {
    color: var(--sv-text);
    background: var(--sv-warn-bg);
    border-color: var(--sv-warn-border);
}

.day-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 8px;
}

.normal-label {
    font-size: 12px;
    font-weight: 600;
    color: var(--sv-ok-text);
}

.leave-label {
    font-size: 12px;
    font-weight: 600;
    color: var(--sv-warn-text);
}

.work-time {
    font-size: 12px;
    color: var(--sv-text-secondary);
}

.day-stats {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    justify-content: center;
}

.stat {
    font-size: 12px;
    font-weight: 600;
}

.stat-available {
    color: var(--sv-ok-text);
}

.stat-booked {
    color: var(--sv-book-text);
}

.stat-blocked {
    color: var(--sv-warn-text);
}

.day-booking-count {
    margin-top: 8px;
    font-size: 12px;
    color: var(--sv-text-secondary);
    text-align: center;
}

/* Drawer */
:deep(.ant-drawer-content),
:deep(.ant-drawer-header),
:deep(.ant-drawer-body) {
    color: var(--sv-text);
    background: var(--sv-bg-card);
}

:deep(.ant-drawer-header) {
    border-bottom-color: var(--sv-border);
}

:deep(.ant-drawer-title) {
    color: var(--sv-text);
}

/* Descriptions */
:deep(.ant-descriptions-view) {
    border-color: var(--sv-border);
}

:deep(.ant-descriptions-item-label) {
    color: var(--sv-text-secondary);
    background: var(--sv-bg-soft);
}

:deep(.ant-descriptions-item-content) {
    color: var(--sv-text);
    background: var(--sv-bg-card);
}

:deep(.ant-descriptions-bordered .ant-descriptions-item-label),
:deep(.ant-descriptions-bordered .ant-descriptions-item-content) {
    border-color: var(--sv-border);
}

/* Divider / List / Empty */
:deep(.ant-divider) {
    border-color: var(--sv-border);
}

:deep(.ant-divider-inner-text) {
    color: var(--sv-text);
}

:deep(.ant-list) {
    color: var(--sv-text);
    background: var(--sv-bg-card);
    border-color: var(--sv-border);
}

:deep(.ant-list-item) {
    border-color: var(--sv-border);
}

:deep(.ant-list-item-meta-title) {
    color: var(--sv-text);
}

:deep(.ant-list-item-meta-description),
:deep(.ant-empty-description) {
    color: var(--sv-text-secondary);
}

/* Booking */
.booking-time {
    font-weight: 600;
    color: var(--sv-text);
}

.booking-desc {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    color: var(--sv-text-secondary);
}

/* Slot */
.slot-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 10px;
}

.slot-item {
    min-height: 92px;
    padding: 10px;
    color: var(--sv-text);
    background: var(--sv-bg-card);
    border: 1px solid var(--sv-border);
    border-radius: 8px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
    transition: all 0.2s ease;
}

.slot-item:hover {
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
    transform: translateY(-1px);
}

.slot-available {
    background: linear-gradient(135deg, rgba(82, 196, 26, 0.15) 0%, rgba(82, 196, 26, 0.08) 100%);
    border-color: rgba(82, 196, 26, 0.3);
}

.slot-booked {
    background: linear-gradient(135deg, rgba(250, 173, 20, 0.18) 0%, rgba(250, 173, 20, 0.1) 100%);
    border-color: rgba(250, 173, 20, 0.4);
}

.slot-blocked {
    background: linear-gradient(135deg, rgba(239, 68, 68, 0.15) 0%, rgba(239, 68, 68, 0.08) 100%);
    border-color: rgba(239, 68, 68, 0.3);
}

.slot-time {
    margin-bottom: 6px;
    font-weight: 600;
    color: var(--sv-text);
}

.slot-extra {
    margin-top: 6px;
    font-size: 12px;
    color: var(--sv-text);
}

.slot-sub-text {
    margin-top: 2px;
    color: var(--sv-text-secondary);
}

@media (max-width: 1200px) {
    .slot-grid {
        grid-template-columns: repeat(3, minmax(0, 1fr));
    }
}

@media (max-width: 768px) {
    .schedule-overview-page {
        padding: 12px;
    }

    .slot-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
}

/* ============ 调整预约弹窗 ============ */
.reschedule-modal-content {
    color: var(--sv-text);
}

.reschedule-slot-section {
    margin-bottom: 8px;
}

.reschedule-hint {
    margin-bottom: 16px;
    padding: 10px 12px;
    font-size: 13px;
    color: var(--sv-text-secondary);
    background: var(--sv-bg-soft);
    border-radius: 6px;
    border: 1px solid var(--sv-border);
}

.reschedule-slot-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 10px;
    max-height: 320px;
    overflow-y: auto;
    padding: 4px;
}

.reschedule-slot-item {
    padding: 12px 10px;
    text-align: center;
    background: var(--sv-bg-card);
    border: 1.5px solid var(--sv-border);
    border-radius: 8px;
    cursor: pointer;
    transition: all 0.18s ease;
}

.reschedule-slot-item:hover {
    border-color: var(--sv-ok-border);
    background: var(--sv-ok-bg);
    transform: translateY(-1px);
    box-shadow: 0 2px 8px rgba(82, 196, 26, 0.12);
}

.reschedule-slot-selected {
    border-color: #1677ff !important;
    background: color-mix(in srgb, #1677ff 12%, var(--sv-bg-card)) !important;
    box-shadow: 0 0 0 2px rgba(22, 119, 255, 0.18);
}

.reschedule-slot-selected .reschedule-slot-time {
    color: #1677ff;
    font-weight: 700;
}

.reschedule-slot-time {
    margin-bottom: 6px;
    font-size: 14px;
    font-weight: 600;
    color: var(--sv-text);
}

.reschedule-actions {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
    margin-top: 20px;
    padding-top: 16px;
    border-top: 1px solid var(--sv-border);
}

@media (max-width: 768px) {
    .reschedule-slot-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
}

/* 调整预约 - 目标教练/日期表单 */
.reschedule-target-form {
    margin-bottom: 8px;
}

.reschedule-coach-option {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
}

.reschedule-coach-name {
    font-weight: 500;
    color: var(--sv-text);
}

.reschedule-coach-id {
    font-size: 12px;
    color: var(--sv-text-secondary);
}

/* 预约弹窗 */
.slot-clickable {
    cursor: pointer;
    transition: transform 0.15s ease, box-shadow 0.15s ease;
}

.slot-clickable:hover {
    transform: translateY(-2px);
    box-shadow: var(--sv-shadow-hover);
}

.booking-modal-content {
    padding: 16px 0;
}

.step-content {
    min-height: 240px;
}

.step-actions {
    display: flex;
    justify-content: space-between;
    margin-top: 24px;
    padding-top: 16px;
    border-top: 1px solid var(--ant-color-border-secondary, rgba(120, 120, 120, 0.25));
}

.member-option {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    /* 不强制设置文字颜色，让 a-select 自己管理（其下拉项在明/暗主题下自动适配） */
}

.package-option {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
}

.package-name {
    font-weight: 500;
    flex: 1;
    /* 不强制设置文字颜色 */
}

.package-tag {
    font-size: 11px;
    padding: 2px 6px;
    border-radius: 4px;
    /* 让 a-tag 的默认主题色生效，不再硬编码 */
}

.package-tag.sub-package {
    background: var(--ant-color-warning-bg, rgba(250, 140, 22, 0.08));
    color: var(--ant-color-warning, #fa8c16);
}

.package-times {
    color: var(--ant-color-text-secondary, #999);
    font-size: 12px;
    flex: 0 0 auto;
}

.member-name {
    font-weight: 500;
    flex: 0 0 auto;
    /* 不强制设置颜色，继承 a-select 的主题色 */
}

.member-phone {
    font-size: 12px;
    flex: 1;
    /* 不强制设置颜色 */
}

.match-type-tag {
    margin-left: auto;
}

.search-hint {
    font-size: 12px;
    margin-top: 8px;
    /* 不强制设置颜色，继承页面次级文字色 */
    color: var(--ant-color-text-secondary);
}

.search-hint :deep(svg) {
    margin-right: 4px;
}

.mb-6 {
    margin-bottom: 24px;
}

/* ============ 权益卡两层列表样式（适配黑/白主题） ============ */
.list-loading {
    padding: 24px 0;
    text-align: center;
}

.empty-tip {
    padding: 24px 0;
    text-align: center;
    color: var(--ant-color-text-secondary);
    font-size: 13px;
}

.package-list {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-bottom: 16px;
}

.package-item {
    border-radius: 6px;
    overflow: hidden;
    border: 1px solid var(--ant-color-border-secondary);
    background: transparent;
    transition: border-color 0.15s ease;
}

.package-item:hover {
    border-color: var(--ant-color-primary);
}

.package-row {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 12px;
    cursor: pointer;
    transition: background 0.15s ease;
}

.package-row:hover {
    background: rgba(22, 119, 255, 0.06);
}

.package-row.selected {
    background: transparent;
    border-left: 3px solid var(--ant-color-primary);
    padding-left: 9px;
    font-weight: 500;
}

.package-expand-icon {
    font-size: 12px;
    color: var(--ant-color-text-secondary);
    width: 16px;
    flex: 0 0 16px;
    text-align: center;
    transition: transform 0.2s ease;
}

.package-course-icon {
    font-size: 16px;
    width: 18px;
    flex: 0 0 18px;
    text-align: center;
}

.package-child-dot {
    font-size: 10px;
    color: var(--ant-color-primary);
    width: 14px;
    flex: 0 0 14px;
    text-align: center;
}

.package-title {
    flex: 1;
    font-weight: 500;
    font-size: 14px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.package-tag-sm {
    flex: 0 0 auto;
    font-size: 11px !important;
}

.package-count-hint {
    flex: 0 0 auto;
    font-size: 12px;
    color: var(--ant-color-text-secondary);
}

.package-times {
    flex: 0 0 auto;
    color: var(--ant-color-text-secondary);
    font-size: 12px;
}

.selected-tag {
    flex: 0 0 auto;
    font-size: 11px !important;
    margin-left: 4px;
}

.combo-header {
    font-weight: 500;
    background: transparent;
}

.combo-header.expanded {
    background: transparent;
}

.combo-header.expanded .package-expand-icon {
    transform: rotate(90deg);
}

.combo-children {
    border-top: 1px dashed var(--ant-color-border-secondary);
    background: transparent;
}

.course-child-row {
    padding-left: 36px;
}

.course-child-row:hover {
    background: rgba(22, 119, 255, 0.06);
}

.course-row {
    background: transparent;
}

.empty-children {
    padding: 10px 36px;
    font-size: 12px;
    color: var(--ant-color-text-secondary);
    font-style: italic;
}

/* ============ 排班单元格右键菜单 - wrapper ============ */
.day-cell-wrapper {
    position: relative;
    width: 100%;
}

.day-cell-wrapper :deep(.day-cell) {
    min-height: 88px;
}

/* ============ 调整工作时间弹窗 ============ */
.worktime-modal-content {
    color: var(--sv-text);
}

.worktime-hint {
    margin-top: 4px;
    padding: 10px 12px;
    font-size: 13px;
    color: var(--sv-text-secondary);
    background: var(--sv-bg-soft);
    border: 1px solid var(--sv-border);
    border-radius: 6px;
}

.worktime-actions {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
    margin-top: 20px;
    padding-top: 16px;
    border-top: 1px solid var(--sv-border);
}

/* 冲突处理策略单选组 */
.worktime-strategy-group {
    display: flex;
    flex-direction: column;
    gap: 12px;
    width: 100%;
}

.worktime-strategy-group :deep(.ant-radio-wrapper) {
    display: flex;
    align-items: flex-start;
    width: 100%;
    padding: 12px 14px;
    border: 1px solid var(--sv-border);
    border-radius: 8px;
    margin-inline-end: 0 !important;
    transition: border-color 0.15s ease, background 0.15s ease;
}

.worktime-strategy-group :deep(.ant-radio-wrapper:hover) {
    border-color: var(--primary, #2f7bff);
    background: var(--sv-bg-soft);
}

.worktime-strategy-group :deep(.ant-radio-wrapper-checked) {
    border-color: var(--primary, #2f7bff);
    background: color-mix(in oklab, var(--primary, #2f7bff) 8%, transparent);
    box-shadow: 0 0 0 1px color-mix(in oklab, var(--primary, #2f7bff) 30%, transparent);
}

.worktime-strategy-group :deep(.ant-radio) {
    margin-top: 2px;
    margin-inline-end: 10px;
}

.worktime-strategy-desc {
    margin-top: 4px;
    margin-left: 20px; /* 与单选项文本对齐 */
    font-size: 12px;
    color: var(--sv-text-secondary);
    line-height: 1.55;
}

/* 冲突预约摘要 / 表格 区域 */
.worktime-affected-wrap {
    margin-top: 2px;
}

.worktime-affected-summary {
    padding: 10px 12px;
    border-radius: 6px;
    border: 1px solid var(--sv-border);
    background: var(--sv-bg-soft);
    margin-bottom: 10px;
    font-size: 13px;
    color: var(--sv-text-secondary);
}

.worktime-affected-summary--danger {
    background: color-mix(in oklab, var(--sv-danger, #ef4444) 10%, transparent);
    border-color: color-mix(in oklab, var(--sv-danger, #ef4444) 45%, var(--sv-border));
    color: var(--sv-danger, #ef4444);
}

.worktime-affected-wrap :deep(.ant-table-wrapper) {
    border: 1px solid var(--sv-border);
    border-radius: 8px;
    overflow: hidden;
}

/* 原生 worktime-form 样式（替代 AForm/ARow/ACol/AFormItem 避免 slot 外部调用警告） */
.worktime-form {
    display: block;
    color: var(--sv-text);
}

.worktime-form-row {
    display: block;
    margin-bottom: 16px;
}

.worktime-form-row--full {
    margin-bottom: 4px;
}

.worktime-form-grid2 {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
    margin-bottom: 8px;
}

.worktime-form-label {
    display: inline-flex;
    align-items: center;
    margin-bottom: 8px;
    font-size: 14px;
    font-weight: 500;
    color: var(--sv-text);
    line-height: 1.5;
}

.worktime-form-required {
    margin-left: 3px;
    color: var(--sv-danger, #ef4444);
    font-family: SimSun, sans-serif;
    font-size: 14px;
}

@media (max-width: 768px) {
    .worktime-form-grid2 {
        grid-template-columns: minmax(0, 1fr);
        gap: 0;
    }
}
</style>


