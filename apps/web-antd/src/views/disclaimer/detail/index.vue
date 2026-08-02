<template>
    <div class="disclaimer-detail-page">
        <a-card :bordered="false" class="detail-card">
            <template #title>
                <div class="card-header">
                    <a-button type="link" @click="handleBack">返回</a-button>
                    <span class="card-title">协议详情</span>
                    <a-tag :color="detail?.isPublished ? 'green' : 'orange'" class="ml-2">
                        {{ detail?.isPublished ? '已发布' : '未发布' }}
                    </a-tag>
                </div>
            </template>

            <a-spin :spinning="loading">
                <template v-if="detail">
                    <a-tabs v-model:activeKey="activeTab">
                        <a-tab-pane key="base" tab="基本信息">
                            <a-form layout="vertical" :model="docForm">
                                <a-row :gutter="16">
                                    <a-col :xs="24" :sm="12">
                                        <a-form-item label="文档编码">
                                            <a-input v-model:value="docForm.code" disabled/>
                                        </a-form-item>
                                    </a-col>
                                    <a-col :xs="24" :sm="12">
                                        <a-form-item label="文档名称" required>
                                            <a-input v-model:value="docForm.name" placeholder="请输入文档名称"/>
                                        </a-form-item>
                                    </a-col>
                                </a-row>

                                <a-row :gutter="16">
                                    <a-col :xs="24" :sm="12">
                                        <a-form-item label="适用场景" required>
                                            <a-select v-model:value="docForm.sceneType" placeholder="请选择适用场景">
                                                <a-select-option
                                                    v-for="item in SCENE_TYPE_OPTIONS"
                                                    :key="item.value"
                                                    :value="item.value"
                                                >
                                                    {{ item.label }}
                                                </a-select-option>
                                            </a-select>
                                        </a-form-item>
                                    </a-col>

                                    <a-col :xs="24" :sm="12">
                                        <a-form-item label="确认模式" required>
                                            <a-select v-model:value="docForm.confirmMode" placeholder="请选择确认模式">
                                                <a-select-option
                                                    v-for="item in CONFIRM_MODE_OPTIONS"
                                                    :key="item.value"
                                                    :value="item.value"
                                                >
                                                    {{ item.label }}
                                                </a-select-option>
                                            </a-select>
                                        </a-form-item>
                                    </a-col>
                                </a-row>

                                <a-row :gutter="16">
                                    <a-col :xs="24" :sm="12">
                                        <a-form-item label="确认范围" required>
                                            <a-select v-model:value="docForm.confirmScope" placeholder="请选择确认范围">
                                                <a-select-option
                                                    v-for="item in CONFIRM_SCOPE_OPTIONS"
                                                    :key="item.value"
                                                    :value="item.value"
                                                >
                                                    {{ item.label }}
                                                </a-select-option>
                                            </a-select>
                                        </a-form-item>
                                    </a-col>

                                    <a-col :xs="24" :sm="12">
                                        <a-form-item label="当前发布版本">
                                            <a-input :value="detail.currentVersion?.title || '-'" disabled/>
                                        </a-form-item>
                                    </a-col>
                                </a-row>

                                <a-form-item label="设置选项">
                                    <a-space :wrap="true">
                                        <a-checkbox v-model:checked="docForm.requireCheckboxConfirm">
                                            需要勾选确认
                                        </a-checkbox>
                                        <a-checkbox v-model:checked="docForm.requireScrollToEnd">
                                            需要滚动到底
                                        </a-checkbox>
                                        <a-checkbox v-model:checked="docForm.forceReconfirmOnUpdate">
                                            更新需重新确认
                                        </a-checkbox>
                                    </a-space>
                                </a-form-item>

                                <a-form-item label="描述">
                                    <a-textarea
                                        v-model:value="docForm.description"
                                        :rows="3"
                                        placeholder="请输入文档描述（可选）"
                                    />
                                </a-form-item>

                                <div class="section-actions">
                                    <a-button type="primary" :loading="submitting" @click="handleUpdateDoc">
                                        保存文档信息
                                    </a-button>
                                </div>
                            </a-form>
                        </a-tab-pane>

                        <a-tab-pane key="version" tab="版本管理">
                            <div class="version-section">
                                <div class="version-toolbar">
                                    <a-space>
                                        <a-button
                                            :type="activeVersionTab === 'current' ? 'primary' : 'default'"
                                            @click="activeVersionTab = 'current'"
                                        >
                                            当前版本
                                        </a-button>
                                        <a-button
                                            :type="activeVersionTab === 'history' ? 'primary' : 'default'"
                                            @click="activeVersionTab = 'history'"
                                        >
                                            历史版本
                                        </a-button>
                                        <a-button type="primary" @click="showNewVersionModal = true">
                                            创建新版本
                                        </a-button>
                                    </a-space>
                                </div>

                                <template v-if="activeVersionTab === 'current'">
                                    <template v-if="detail.currentVersion">
                                        <a-descriptions :column="2" bordered class="mt-4">
                                            <a-descriptions-item label="版本ID">
                                                {{ detail.currentVersion.versionId }}
                                            </a-descriptions-item>
                                            <a-descriptions-item label="版本标题">
                                                {{ detail.currentVersion.title }}
                                            </a-descriptions-item>
                                            <a-descriptions-item label="确认文案">
                                                {{ detail.currentVersion.confirmText || '-' }}
                                            </a-descriptions-item>
                                            <a-descriptions-item label="版本摘要">
                                                {{ detail.currentVersion.summary || '-' }}
                                            </a-descriptions-item>
                                            <a-descriptions-item label="版本备注">
                                                {{ detail.currentVersion.versionRemark || '-' }}
                                            </a-descriptions-item>
                                            <a-descriptions-item label="发布状态">
                                                <a-tag :color="detail.currentVersion.isPublished ? 'green' : 'orange'">
                                                    {{ detail.currentVersion.isPublished ? '已发布' : '未发布' }}
                                                </a-tag>
                                            </a-descriptions-item>
                                        </a-descriptions>

                                        <div class="content-section mt-4">
                                            <h4>正文内容</h4>
                                            <div class="content-box">
                                                {{ detail.currentVersion.contentHtml }}
                                            </div>
                                        </div>
                                    </template>

                                    <template v-else>
                                        <a-empty description="暂无当前发布版本"/>
                                    </template>
                                </template>

                                <template v-else>
                                    <a-table
                                        row-key="versionId"
                                        :data-source="versionList"
                                        :columns="versionColumns"
                                        :pagination="false"
                                        :scroll="{ x: 900 }"
                                    >
                                        <template #bodyCell="{ column, record }">
                                            <template v-if="column.key === 'isPublished'">
                                                <a-tag :color="record?.isPublished ? 'green' : 'orange'">
                                                    {{ record?.isPublished ? '已发布' : '未发布' }}
                                                </a-tag>
                                            </template>

                                            <template v-else-if="column.key === 'createdAt'">
                                                {{ formatDateTime(record?.createdAt) }}
                                            </template>

                                            <template v-else-if="column.key === 'actions'">
                                                <a-space>
                                                    <a-button
                                                        v-if="!record?.isPublished"
                                                        type="link"
                                                        size="small"
                                                        @click="handlePublishVersion(record)"
                                                    >
                                                        发布此版本
                                                    </a-button>
                                                    <a-button type="link" size="small"
                                                              @click="handleViewVersion(record)">
                                                        查看详情
                                                    </a-button>
                                                </a-space>
                                            </template>
                                        </template>
                                    </a-table>
                                </template>
                            </div>
                        </a-tab-pane>

                        <a-tab-pane key="binding" tab="绑定配置">
                            <div class="binding-section">
                                <div class="binding-toolbar">
                                    <a-space>
                                        <a-button type="primary" @click="openCreateBindingModal">新增绑定</a-button>
                                    </a-space>
                                </div>

                                <a-table
                                    row-key="id"
                                    :data-source="bindingList"
                                    :columns="bindingColumns"
                                    :pagination="false"
                                    :scroll="{ x: 1100 }"
                                >
                                    <template #bodyCell="{ column, record }">
                                        <template v-if="column.key === 'targetType'">
                                            {{ getOptionLabel(BIND_TARGET_TYPE_OPTIONS, record.targetType) }}
                                        </template>

                                        <template v-else-if="column.key === 'businessType'">
                                            {{ getOptionLabel(BUSINESS_TYPE_OPTIONS, record.businessType) }}
                                        </template>

                                        <template v-else-if="column.key === 'enabled'">
                                            <a-tag :color="record.enabled ? 'green' : 'default'">
                                                {{ record.enabled ? '启用' : '停用' }}
                                            </a-tag>
                                        </template>

                                        <template v-else-if="column.key === 'updatedAt'">
                                            {{ formatDateTime(record.updatedAt || record.createdAt) }}
                                        </template>

                                        <template v-else-if="column.key === 'actions'">
                                            <a-space>
                                                <a-button type="link" size="small"
                                                          @click="openEditBindingModal(record)">
                                                    编辑
                                                </a-button>
                                                <a-button type="link" size="small" danger
                                                          @click="handleDeleteBinding(record)">
                                                    删除
                                                </a-button>
                                            </a-space>
                                        </template>
                                    </template>
                                </a-table>

                                <div v-if="bindingList.length === 0" class="binding-empty-tip">
                                    当前暂无绑定。发布后的协议如需在业务中生效，请新增绑定配置。
                                </div>
                            </div>
                        </a-tab-pane>
                    </a-tabs>
                </template>

                <template v-else>
                    <a-empty description="未找到协议详情"/>
                </template>
            </a-spin>

            <div class="footer-buttons">
                <a-button @click="handleBack">返回列表</a-button>
            </div>
        </a-card>

        <a-modal
            v-model:open="showNewVersionModal"
            title="创建新版本"
            :footer="null"
            @cancel="showNewVersionModal = false"
        >
            <a-form layout="vertical" :model="newVersionForm">
                <a-form-item label="版本标题" required>
                    <a-input v-model:value="newVersionForm.title" placeholder="请输入版本标题"/>
                </a-form-item>

                <a-form-item label="正文内容" required>
                    <a-textarea
                        v-model:value="versionForm.contentHtml"
                        :rows="12"
                        placeholder="请输入协议正文内容"
                    />
                </a-form-item>

                <a-row :gutter="16">
                    <a-col :xs="24" :sm="12">
                        <a-form-item label="确认文案" required>
                            <a-input v-model:value="newVersionForm.confirmText" placeholder="请输入确认文案"/>
                        </a-form-item>
                    </a-col>
                    <a-col :xs="24" :sm="12">
                        <a-form-item label="版本摘要">
                            <a-input v-model:value="newVersionForm.summary" placeholder="请输入版本摘要（可选）"/>
                        </a-form-item>
                    </a-col>
                </a-row>

                <a-form-item label="版本备注">
                    <a-textarea
                        v-model:value="newVersionForm.versionRemark"
                        :rows="2"
                        placeholder="请输入版本备注（可选）"
                    />
                </a-form-item>
            </a-form>

            <div class="modal-footer">
                <a-button @click="showNewVersionModal = false">取消</a-button>
                <a-button type="primary" :loading="creatingVersion" @click="handleCreateVersion">
                    创建版本
                </a-button>
            </div>
        </a-modal>

        <a-modal
            v-model:open="showVersionDetailModal"
            title="版本详情"
            :footer="null"
            @cancel="showVersionDetailModal = false"
        >
            <template v-if="selectedVersion">
                <a-descriptions :column="2" bordered class="mb-4">
                    <a-descriptions-item label="版本ID">{{ selectedVersion.versionId }}</a-descriptions-item>
                    <a-descriptions-item label="版本标题">{{ selectedVersion.title }}</a-descriptions-item>
                    <a-descriptions-item label="确认文案">{{ selectedVersion.confirmText || '-' }}</a-descriptions-item>
                    <a-descriptions-item label="版本摘要">{{ selectedVersion.summary || '-' }}</a-descriptions-item>
                    <a-descriptions-item label="版本备注">{{
                            selectedVersion.versionRemark || '-'
                        }}
                    </a-descriptions-item>
                    <a-descriptions-item label="发布状态">
                        <a-tag :color="selectedVersion.isPublished ? 'green' : 'orange'">
                            {{ selectedVersion.isPublished ? '已发布' : '未发布' }}
                        </a-tag>
                    </a-descriptions-item>
                    <a-descriptions-item label="创建时间">
                        {{ formatDateTime(selectedVersion.createdAt) }}
                    </a-descriptions-item>
                    <a-descriptions-item label="发布时间">
                        {{ formatDateTime(selectedVersion.publishedAt) }}
                    </a-descriptions-item>
                </a-descriptions>

                <div class="content-section">
                    <h4>正文内容</h4>
                    <div class="content-box">
                        {{ selectedVersion.contentHtml }}
                    </div>
                </div>
            </template>

            <div class="modal-footer">
                <a-button @click="showVersionDetailModal = false">关闭</a-button>
            </div>
        </a-modal>

        <a-modal
            v-model:open="showBindingModal"
            :title="bindingModalTitle"
            :footer="null"
            @cancel="handleCloseBindingModal"
        >
            <a-form layout="vertical" :model="bindingForm">
                <a-form-item label="目标类型" required>
                    <a-select
                        v-model:value="bindingForm.targetType"
                        placeholder="请选择目标类型"
                        @change="handleTargetTypeChange"
                    >
                        <a-select-option
                            v-for="item in BIND_TARGET_TYPE_OPTIONS"
                            :key="item.value"
                            :value="item.value"
                        >
                            {{ item.label }}
                        </a-select-option>
                    </a-select>
                </a-form-item>

                <a-form-item label="目标ID" required>
                    <a-input
                        v-model:value="bindingForm.targetId"
                        :disabled="bindingForm.targetType === 'global'"
                        :placeholder="getTargetIdPlaceholder(bindingForm.targetType)"
                    />
                </a-form-item>

                <a-form-item label="业务场景">
                    <a-select
                        v-model:value="bindingForm.businessType"
                        allow-clear
                        placeholder="请选择业务场景（可选）"
                    >
                        <a-select-option
                            v-for="item in BUSINESS_TYPE_OPTIONS"
                            :key="item.value"
                            :value="item.value"
                        >
                            {{ item.label }}
                        </a-select-option>
                    </a-select>
                </a-form-item>

                <a-row :gutter="16">
                    <a-col :xs="24" :sm="12">
                        <a-form-item label="优先级">
                            <a-input-number
                                v-model:value="bindingForm.priority"
                                :min="0"
                                :precision="0"
                                style="width: 100%"
                                placeholder="数字越大优先级越高"
                            />
                        </a-form-item>
                    </a-col>

                    <a-col :xs="24" :sm="12">
                        <a-form-item label="启用状态">
                            <a-switch v-model:checked="bindingForm.enabled"/>
                        </a-form-item>
                    </a-col>
                </a-row>
            </a-form>

            <div class="modal-footer">
                <a-button @click="handleCloseBindingModal">取消</a-button>
                <a-button type="primary" :loading="savingBinding" @click="handleSaveBinding">
                    保存绑定
                </a-button>
            </div>
        </a-modal>
    </div>
</template>

<script setup lang="ts">
import {computed, onMounted, reactive, ref} from 'vue';
import {useRoute, useRouter} from 'vue-router';
import {
    Button as AButton,
    Card as ACard,
    Checkbox as ACheckbox,
    Col as ACol,
    Descriptions as ADescriptions,
    Empty as AEmpty,
    Form as AForm,
    FormItem as AFormItem,
    Input as AInput,
    InputNumber as AInputNumber,
    message,
    Modal,
    Modal as AModal,
    Row as ARow,
    Select as ASelect,
    SelectOption as ASelectOption,
    Space as ASpace,
    Spin as ASpin,
    Switch as ASwitch,
    Table as ATable,
    Tabs as ATabs,
    TabPane as ATabPane,
    Tag as ATag,
    Textarea as ATextarea,
} from 'ant-design-vue';

import {
    bindDisclaimerDoc,
    createDisclaimerVersion,
    deleteDisclaimerBind,
    getDisclaimerDocDetail,
    publishDisclaimerVersion,
    updateDisclaimerBind,
    updateDisclaimerDoc,
    type BindDisclaimerReq,
    type CreateDisclaimerVersionReq,
    type DisclaimerBindingVO,
    type DisclaimerDocDetailVO,
    type DisclaimerVersionVO,
    type PublishDisclaimerVersionReq,
    type UpdateDisclaimerBindReq,
    type UpdateDisclaimerDocReq,
} from '#/api/disclaimer';

import {
    BIND_TARGET_TYPE_OPTIONS,
    BUSINESS_TYPE_OPTIONS,
    CONFIRM_MODE_OPTIONS,
    CONFIRM_SCOPE_OPTIONS,
    getOptionLabel,
    SCENE_TYPE_OPTIONS,
} from '../shared/constants';

const route = useRoute();
const router = useRouter();

const loading = ref(false);
const submitting = ref(false);
const creatingVersion = ref(false);
const savingBinding = ref(false);

const activeTab = ref('base');
const activeVersionTab = ref('current');

const showNewVersionModal = ref(false);
const showVersionDetailModal = ref(false);
const showBindingModal = ref(false);

const selectedVersion = ref<DisclaimerVersionVO | null>(null);
const selectedBinding = ref<DisclaimerBindingVO | null>(null);
const detail = ref<DisclaimerDocDetailVO | null>(null);

const docForm = reactive({
    code: '',
    name: '',
    sceneType: '',
    confirmMode: 'once',
    confirmScope: 'global_user',
    requireCheckboxConfirm: false,
    requireScrollToEnd: false,
    forceReconfirmOnUpdate: false,
    description: '',
});

const newVersionForm = reactive({
    title: '',
    contentHtml: '',
    confirmText: '我已阅读并同意',
    summary: '',
    versionRemark: '',
});

const bindingForm = reactive({
    targetType: 'global',
    targetId: 'GLOBAL',
    businessType: undefined as string | undefined,
    priority: 100,
    enabled: true,
});

const bindingModalTitle = computed(() => (selectedBinding.value ? '编辑绑定' : '新增绑定'));

const versionColumns = [
    {title: '版本ID', dataIndex: 'versionId', key: 'versionId', width: 100},
    {title: '版本标题', dataIndex: 'title', key: 'title', width: 220},
    {title: '发布状态', key: 'isPublished', width: 120},
    {title: '创建时间', dataIndex: 'createdAt', key: 'createdAt', width: 180},
    {title: '操作', key: 'actions', width: 180, fixed: 'right' as const},
];

const bindingColumns = [
    {title: '目标类型', key: 'targetType', dataIndex: 'targetType', width: 180},
    {title: '目标ID', key: 'targetId', dataIndex: 'targetId', width: 180},
    {title: '业务场景', key: 'businessType', dataIndex: 'businessType', width: 180},
    {title: '优先级', key: 'priority', dataIndex: 'priority', width: 100},
    {title: '状态', key: 'enabled', dataIndex: 'enabled', width: 100},
    {title: '更新时间', key: 'updatedAt', dataIndex: 'updatedAt', width: 180},
    {title: '操作', key: 'actions', width: 140, fixed: 'right' as const},
];

const versionList = computed(
    () => (detail.value?.allVersions || []).filter(Boolean) as DisclaimerVersionVO[],
);
const bindingList = computed(() => detail.value?.bindings || []);

function formatDateTime(value?: string | null): string {
    if (!value) return '-';
    return String(value).replace('T', ' ').replace('Z', '');
}

function getTargetIdPlaceholder(targetType?: string): string {
    if (targetType === 'global') return '全局绑定固定为 GLOBAL';
    if (targetType === 'service_provider') return '请输入服务提供方ID';
    if (targetType === 'member_package_template') return '请输入权益卡模板ID';
    return '请输入目标ID';
}

function handleTargetTypeChange(value: string) {
    if (value === 'global') {
        bindingForm.targetId = 'GLOBAL';
        return;
    }
    if (!selectedBinding.value) {
        bindingForm.targetId = '';
    }
}

async function fetchDetail(id: number) {
    loading.value = true;
    try {
        const res = await getDisclaimerDocDetail(id);
        detail.value = res;
        fillForm(res);
    } catch (e: any) {
        console.error('获取协议详情失败:', e);
        message.error(e?.message || '获取详情失败');
        detail.value = null;
    } finally {
        loading.value = false;
    }
}

function fillForm(data: DisclaimerDocDetailVO) {
    docForm.code = data.code;
    docForm.name = data.name;
    docForm.sceneType = data.sceneType;
    docForm.confirmMode = data.confirmMode;
    docForm.confirmScope = data.confirmScope;
    docForm.requireCheckboxConfirm = data.requireCheckboxConfirm ?? false;
    docForm.requireScrollToEnd = data.requireScrollToEnd ?? false;
    docForm.forceReconfirmOnUpdate = data.forceReconfirmOnUpdate ?? false;
    docForm.description = data.description || '';
}

function validateDocForm(): boolean {
    if (!docForm.name.trim()) {
        message.error('请输入文档名称');
        return false;
    }
    if (!docForm.sceneType) {
        message.error('请选择适用场景');
        return false;
    }
    if (!docForm.confirmMode) {
        message.error('请选择确认模式');
        return false;
    }
    if (!docForm.confirmScope) {
        message.error('请选择确认范围');
        return false;
    }
    return true;
}

async function handleUpdateDoc() {
    if (!validateDocForm() || !detail.value) return;

    submitting.value = true;
    try {
        const req: UpdateDisclaimerDocReq = {
            id: detail.value.id,
            name: docForm.name.trim(),
            sceneType: docForm.sceneType,
            confirmMode: docForm.confirmMode,
            confirmScope: docForm.confirmScope,
            requireCheckboxConfirm: docForm.requireCheckboxConfirm,
            requireScrollToEnd: docForm.requireScrollToEnd,
            forceReconfirmOnUpdate: docForm.forceReconfirmOnUpdate,
            description: docForm.description.trim() || null,
        };

        await updateDisclaimerDoc(req);
        message.success('文档信息更新成功');
        await fetchDetail(detail.value.id);
    } catch (e: any) {
        console.error('更新协议失败:', e);
        message.error(e?.message || '更新失败');
    } finally {
        submitting.value = false;
    }
}

function handleViewVersion(version: DisclaimerVersionVO | null) {
    if (!version) return;
    selectedVersion.value = version;
    showVersionDetailModal.value = true;
}

function resetNewVersionForm() {
    newVersionForm.title = '';
    newVersionForm.contentHtml = '';
    newVersionForm.confirmText = '我已阅读并同意';
    newVersionForm.summary = '';
    newVersionForm.versionRemark = '';
}

async function handleCreateVersion() {
    if (!detail.value) return;

    if (!newVersionForm.title.trim()) {
        message.error('请输入版本标题');
        return;
    }
    if (!newVersionForm.contentHtml.trim()) {
        message.error('请输入正文内容');
        return;
    }
    if (!newVersionForm.confirmText.trim()) {
        message.error('请输入确认文案');
        return;
    }

    creatingVersion.value = true;
    try {
        const req: CreateDisclaimerVersionReq = {
            docId: detail.value.id,
            title: newVersionForm.title.trim(),
            contentHtml: newVersionForm.contentHtml,
            confirmText: newVersionForm.confirmText.trim(),
            summary: newVersionForm.summary.trim() || null,
            versionRemark: newVersionForm.versionRemark.trim() || null,
        };

        await createDisclaimerVersion(req);
        message.success('版本创建成功');
        showNewVersionModal.value = false;
        resetNewVersionForm();
        activeTab.value = 'version';
        activeVersionTab.value = 'history';
        await fetchDetail(detail.value.id);
    } catch (e: any) {
        console.error('创建版本失败:', e);
        message.error(e?.message || '创建版本失败');
    } finally {
        creatingVersion.value = false;
    }
}

async function handlePublishVersion(version: DisclaimerVersionVO | null) {
    if (!version || !detail.value) return;

    creatingVersion.value = true;
    try {
        const req: PublishDisclaimerVersionReq = {
            docId: detail.value.id,
            versionId: version.versionId,
        };

        await publishDisclaimerVersion(req);
        message.success('版本发布成功');
        await fetchDetail(detail.value.id);
        activeVersionTab.value = 'current';
    } catch (e: any) {
        console.error('发布版本失败:', e);
        message.error(e?.message || '发布失败');
    } finally {
        creatingVersion.value = false;
    }
}

function resetBindingForm() {
    bindingForm.targetType = 'global';
    bindingForm.targetId = 'GLOBAL';
    bindingForm.businessType = undefined;
    bindingForm.priority = 100;
    bindingForm.enabled = true;
}

function fillBindingForm(record: DisclaimerBindingVO) {
    bindingForm.targetType = record.targetType;
    bindingForm.targetId = record.targetId;
    bindingForm.businessType = record.businessType || undefined;
    bindingForm.priority = record.priority;
    bindingForm.enabled = record.enabled;
}

function openCreateBindingModal() {
    selectedBinding.value = null;
    resetBindingForm();
    showBindingModal.value = true;
}

function openEditBindingModal(record: DisclaimerBindingVO) {
    selectedBinding.value = record;
    fillBindingForm(record);
    showBindingModal.value = true;
}

function handleCloseBindingModal() {
    showBindingModal.value = false;
    selectedBinding.value = null;
    resetBindingForm();
}

function validateBindingForm(): boolean {
    if (!bindingForm.targetType) {
        message.error('请选择目标类型');
        return false;
    }
    if (!bindingForm.targetId.trim()) {
        message.error('请输入目标ID');
        return false;
    }
    return true;
}

async function handleSaveBinding() {
    if (!detail.value || !validateBindingForm()) return;

    savingBinding.value = true;
    try {
        if (selectedBinding.value) {
            const req: UpdateDisclaimerBindReq = {
                id: selectedBinding.value.id,
                targetType: bindingForm.targetType,
                targetId: bindingForm.targetId.trim(),
                businessType: bindingForm.businessType || null,
                priority: bindingForm.priority,
                enabled: bindingForm.enabled,
            };
            await updateDisclaimerBind(req);
            message.success('绑定更新成功');
        } else {
            const req: BindDisclaimerReq = {
                docId: detail.value.id,
                targetType: bindingForm.targetType,
                targetId: bindingForm.targetId.trim(),
                businessType: bindingForm.businessType || null,
                priority: bindingForm.priority,
                enabled: bindingForm.enabled,
            };
            await bindDisclaimerDoc(req);
            message.success('绑定创建成功');
        }

        handleCloseBindingModal();
        await fetchDetail(detail.value.id);
        activeTab.value = 'binding';
    } catch (e: any) {
        console.error('保存绑定失败:', e);
        message.error(e?.message || '保存绑定失败');
    } finally {
        savingBinding.value = false;
    }
}

function handleDeleteBinding(record: DisclaimerBindingVO) {
    Modal.confirm({
        title: '确认删除',
        content: `确定要删除该绑定吗？目标类型：${getOptionLabel(
            BIND_TARGET_TYPE_OPTIONS,
            record.targetType,
        )}，目标ID：${record.targetId}`,
        okText: '确认删除',
        okType: 'danger',
        cancelText: '取消',
        async onOk() {
            try {
                await deleteDisclaimerBind(record.id);
                message.success('绑定删除成功');
                if (detail.value) {
                    await fetchDetail(detail.value.id);
                    activeTab.value = 'binding';
                }
            } catch (e: any) {
                console.error('删除绑定失败:', e);
                message.error(e?.message || '删除绑定失败');
            }
        },
    });
}

function handleBack() {
    router.push({name: 'DisclaimerList'});
}

function getCurrentRouteId(): number | null {
    const id = route.params.id || route.query.id;
    return id == null ? null : Number(id);
}

function loadByRoute() {
    const id = getCurrentRouteId();
    if (!id || Number.isNaN(id)) {
        detail.value = null;
        message.error('无效的协议ID');
        return;
    }
    fetchDetail(id);
}

onMounted(loadByRoute);
</script>

<style scoped>
.disclaimer-detail-page {
    padding: 16px;
}

.card-header {
    display: flex;
    align-items: center;
    gap: 8px;
}

.card-title {
    font-size: 18px;
    font-weight: 600;
}

.section-actions {
    margin-top: 16px;
    display: flex;
    justify-content: flex-end;
}

.version-section,
.binding-section {
    padding: 8px 0 0;
}

.version-toolbar,
.binding-toolbar {
    margin-bottom: 16px;
}

.content-section {
    margin-top: 12px;
}

.content-section h4 {
    font-size: 14px;
    font-weight: 500;
    margin-bottom: 8px;
}

.content-box {
    border: 1px solid var(--color-border);
    border-radius: 8px;
    padding: 12px;
    font-size: 14px;
    line-height: 1.6;
    white-space: pre-wrap;
    word-break: break-all;
    max-height: 400px;
    overflow-y: auto;
    background: var(--color-bg-container);
}

.binding-empty-tip {
    margin-top: 12px;
    color: var(--color-text-secondary);
    font-size: 13px;
}

.footer-buttons {
    margin-top: 24px;
    padding-top: 16px;
    border-top: 1px solid var(--color-border);
    display: flex;
    justify-content: flex-end;
}

.modal-footer {
    display: flex;
    justify-content: flex-end;
    gap: 8px;
    margin-top: 16px;
}
</style>