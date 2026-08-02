<template>
    <div class="disclaimer-list-page">
        <a-card :bordered="false">
            <template #title>
                <div class="page-title">
                    <span>协议中心</span>
                </div>
            </template>

            <template #extra>
                <a-space>
                    <a-button @click="fetchDisclaimerList">刷新</a-button>
                    <a-button type="primary" @click="handleCreate">创建协议</a-button>
                </a-space>
            </template>

            <a-form class="filter-form" layout="vertical" :model="queryForm">
                <a-row :gutter="16">
                    <a-col :xs="24" :sm="12" :md="8" :lg="6">
                        <a-form-item label="文档名称/编号">
                            <a-input
                                v-model:value="queryForm.keyword"
                                allow-clear
                                placeholder="请输入文档名称/编号"
                                @press-enter="handleSearch"
                            />
                        </a-form-item>
                    </a-col>

                    <a-col :xs="24" :sm="12" :md="8" :lg="5">
                        <a-form-item label="适用场景">
                            <a-select v-model:value="queryForm.sceneType" allow-clear placeholder="全部">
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

                    <a-col :xs="24" :sm="12" :md="8" :lg="5">
                        <a-form-item label="发布状态">
                            <a-select v-model:value="queryForm.status" allow-clear placeholder="全部">
                                <a-select-option value="draft">草稿</a-select-option>
                                <a-select-option value="published">已发布</a-select-option>
                                <a-select-option value="archived">已归档</a-select-option>
                            </a-select>
                        </a-form-item>
                    </a-col>

                    <a-col :xs="24" :sm="24" :md="24" :lg="8">
                        <a-form-item label=" ">
                            <a-space>
                                <a-button type="primary" @click="handleSearch">查询</a-button>
                                <a-button @click="handleReset">重置</a-button>
                            </a-space>
                        </a-form-item>
                    </a-col>
                </a-row>
            </a-form>

            <a-table
                row-key="id"
                :loading="loading"
                :columns="columns"
                :data-source="disclaimerList"
                :pagination="pagination"
                :scroll="{ x: 1450 }"
                @change="handleTableChange"
            >
                <template #bodyCell="{ column, record }">
                    <template v-if="column.key === 'docInfo'">
                        <div class="doc-cell">
                            <div class="doc-name">{{ record.name }}</div>
                            <div class="doc-code">编码：{{ record.code }}</div>
                            <div v-if="record.description" class="doc-desc">{{ record.description }}</div>
                        </div>
                    </template>

                    <template v-else-if="column.key === 'sceneType'">
                        <a-tag :color="getSceneTypeColor(record.sceneType)">
                            {{ getOptionLabel(SCENE_TYPE_OPTIONS, record.sceneType) }}
                        </a-tag>
                    </template>

                    <template v-else-if="column.key === 'confirmMode'">
                        <span>{{ getOptionLabel(CONFIRM_MODE_OPTIONS, record.confirmMode) }}</span>
                    </template>

                    <template v-else-if="column.key === 'confirmScope'">
                        <span>{{ getOptionLabel(CONFIRM_SCOPE_OPTIONS, record.confirmScope) }}</span>
                    </template>

                    <template v-else-if="column.key === 'settings'">
                        <div class="settings-cell">
                            <div v-if="record.requireCheckboxConfirm" class="setting-tag">需要勾选确认</div>
                            <div v-if="record.requireScrollToEnd" class="setting-tag">需要滚动到底</div>
                            <div v-if="record.forceReconfirmOnUpdate" class="setting-tag">更新需重新确认</div>
                            <div
                                v-if="
                  !record.requireCheckboxConfirm &&
                  !record.requireScrollToEnd &&
                  !record.forceReconfirmOnUpdate
                "
                                class="setting-tag muted"
                            >
                                无额外设置
                            </div>
                        </div>
                    </template>

                    <template v-else-if="column.key === 'status'">
                        <a-tag :color="getStatusColor(record)">
                            {{ getStatusText(record) }}
                        </a-tag>
                    </template>

                    <template v-else-if="column.key === 'currentVersion'">
                        <span>{{ record.currentVersionTitle || '-' }}</span>
                    </template>

                    <template v-else-if="column.key === 'updateAt'">
                        <span>{{ formatDateTime(record.updateAt || record.createAt) }}</span>
                    </template>

                    <template v-else-if="column.key === 'actions'">
                        <a-space>
                            <a-button type="link" size="small" @click="handleDetail(record)">详情</a-button>
                            <a-button type="link" size="small" danger @click="handleDelete(record)">删除</a-button>
                        </a-space>
                    </template>
                </template>
            </a-table>
        </a-card>
    </div>
</template>

<script setup lang="ts">
import {onMounted, reactive, ref} from 'vue';
import {useRouter} from 'vue-router';
import {message, Modal} from 'ant-design-vue';
import {
    Button as AButton,
    Card as ACard,
    Col as ACol,
    Form as AForm,
    FormItem as AFormItem,
    Input as AInput,
    Row as ARow,
    Select as ASelect,
    SelectOption as ASelectOption,
    Space as ASpace,
    Table as ATable,
    Tag as ATag,
} from 'ant-design-vue';

import {
    deleteDisclaimerDoc,
    pageDisclaimerDocs,
    type DisclaimerDocListItemVO,
} from '#/api/disclaimer';

import {
    CONFIRM_MODE_OPTIONS,
    CONFIRM_SCOPE_OPTIONS,
    getOptionLabel,
    getSceneTypeColor,
    SCENE_TYPE_OPTIONS,
} from '../shared/constants';

interface DisclaimerListItem extends DisclaimerDocListItemVO {
}

const router = useRouter();

const loading = ref(false);
const disclaimerList = ref<DisclaimerListItem[]>([]);

const pagination = reactive({
    current: 1,
    pageSize: 10,
    total: 0,
    showSizeChanger: true,
    showQuickJumper: true,
    showTotal: (total: number) => `共 ${total} 条`,
});

const queryForm = reactive<{
    keyword: string;
    sceneType?: string;
    status?: string;
}>({
    keyword: '',
    sceneType: undefined,
    status: undefined,
});

const columns = [
    {title: '文档信息', key: 'docInfo', width: 300},
    {title: '适用场景', key: 'sceneType', width: 140},
    {title: '确认模式', key: 'confirmMode', width: 120},
    {title: '确认范围', key: 'confirmScope', width: 180},
    {title: '设置项', key: 'settings', width: 240},
    {title: '状态', key: 'status', width: 110},
    {title: '当前发布版本', key: 'currentVersion', width: 220},
    {title: '更新时间', key: 'updateAt', width: 180},
    {title: '操作', key: 'actions', width: 140, fixed: 'right' as const},
];

function formatDateTime(value?: string | null): string {
    if (!value) return '-';
    return String(value).replace('T', ' ').replace('Z', '');
}

function getStatusText(record: DisclaimerListItem): string {
    if (record.isPublished) return '已发布';
    return '未发布';
}

function getStatusColor(record: DisclaimerListItem): string {
    if (record.isPublished) return 'green';
    return 'orange';
}

async function fetchDisclaimerList() {
    loading.value = true;
    try {
        const data = await pageDisclaimerDocs({
            page: pagination.current,
            pageSize: pagination.pageSize,
            keyword: queryForm.keyword || undefined,
            sceneType: queryForm.sceneType || undefined,
            status: queryForm.status || undefined,
        });

        disclaimerList.value = (data?.items || []) as DisclaimerListItem[];
        pagination.total = Number(data?.total || 0);
    } catch (e: any) {
        console.error('查询协议文档列表失败:', e);
        message.error(e?.message || '查询协议文档列表失败');
    } finally {
        loading.value = false;
    }
}

function handleSearch() {
    pagination.current = 1;
    fetchDisclaimerList();
}

function handleReset() {
    queryForm.keyword = '';
    queryForm.sceneType = undefined;
    queryForm.status = undefined;
    pagination.current = 1;
    fetchDisclaimerList();
}

function handleTableChange(paginationInfo: { current?: number; pageSize?: number }) {
    pagination.current = paginationInfo.current || 1;
    pagination.pageSize = paginationInfo.pageSize || 10;
    fetchDisclaimerList();
}

function handleDetail(record: DisclaimerListItem) {
    router.push(`/disclaimer/detail/${record.id}`);
}

function handleCreate() {
    router.push('/disclaimer/create');
}

function handleDelete(record: DisclaimerListItem) {
    Modal.confirm({
        title: '确认删除',
        content: `确定要删除协议「${record.name}」吗？删除后不可恢复。`,
        okText: '确认删除',
        okType: 'danger',
        cancelText: '取消',
        async onOk() {
            try {
                await deleteDisclaimerDoc(record.id);
                message.success('删除成功');

                if (disclaimerList.value.length === 1 && pagination.current > 1) {
                    pagination.current -= 1;
                }

                await fetchDisclaimerList();
            } catch (e: any) {
                console.error('删除协议失败:', e);
                message.error(e?.message || '删除失败');
            }
        },
    });
}

onMounted(() => {
    fetchDisclaimerList();
});
</script>

<style scoped>
.disclaimer-list-page {
    padding: 16px;
}

.page-title {
    display: flex;
    align-items: center;
    gap: 8px;
}

.filter-form {
    margin-bottom: 16px;
}

.doc-cell {
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.doc-name {
    font-size: 14px;
    font-weight: 500;
    color: var(--color-text);
}

.doc-code {
    font-size: 12px;
    color: var(--color-text-secondary);
}

.doc-desc {
    margin-top: 2px;
    font-size: 12px;
    color: var(--color-text-secondary);
    line-height: 1.4;
}

.settings-cell {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
}

.setting-tag {
    font-size: 12px;
    padding: 2px 8px;
    background: var(--color-bg-elevated);
    border-radius: 4px;
    color: var(--color-text-secondary);
    border: 1px solid var(--color-border-secondary);
}

.setting-tag.muted {
    opacity: 0.65;
}
</style>
