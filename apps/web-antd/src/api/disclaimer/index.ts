import {requestClient} from '#/api/request';

/* =========================
 * 基础分页结构（对齐 PageResult）
 * ========================= */

export interface PageResult<T> {
    items: T[];
    total: number;
    page: number;
    pageSize: number;
}

/* =========================
 * 枚举类型
 * ========================= */

export type DisclaimerSceneType = 'miniapp' | 'provider' | 'booking' | 'sale' | string;

export type DisclaimerConfirmMode = 'once' | 'always' | 'per_booking' | 'per_order' | string;

export type DisclaimerConfirmScope =
    | 'global_user'
    | 'target_once'
    | 'target_version_once'
    | 'business_once'
    | 'always'
    | string;

export type DisclaimerBindTargetType =
    | 'global'
    | 'service_provider'
    | 'member_package_template'
    | string;

export type DisclaimerBusinessType =
    | 'miniapp_use'
    | 'provider_confirm'
    | 'booking_use'
    | 'sale_terms'
    | string;

/* =========================
 * 请求 DTO（对齐后端 dto.admin）
 * ========================= */

export interface CreateDisclaimerDocReq {
    code: string;
    name: string;
    sceneType: DisclaimerSceneType;
    forceReconfirmOnUpdate?: boolean;
    requireCheckboxConfirm?: boolean;
    requireScrollToEnd?: boolean;
    confirmMode: DisclaimerConfirmMode;
    confirmScope: DisclaimerConfirmScope;
    description?: string | null;
}

export interface CreateDisclaimerVersionReq {
    docId: number;
    title: string;
    contentHtml: string;
    contentJson?: string | null;
    summary?: string | null;
    confirmText: string;
    versionRemark?: string | null;
}

export interface PublishDisclaimerVersionReq {
    docId: number;
    versionId: number;
}

export interface BindDisclaimerReq {
    docId: number;
    targetType: DisclaimerBindTargetType;
    targetId: string;
    businessType?: DisclaimerBusinessType | null;
    priority?: number;
    enabled?: boolean;
}

export interface UpdateDisclaimerBindReq {
    id: number;
    targetType?: DisclaimerBindTargetType;
    targetId?: string;
    businessType?: DisclaimerBusinessType | null;
    priority?: number;
    enabled?: boolean;
}

export interface QueryDisclaimerDocReq {
    page: number;
    pageSize: number;
    keyword?: string;
    sceneType?: DisclaimerSceneType;
    status?: string;
}

export interface UpdateDisclaimerDocReq {
    id: number;
    name?: string;
    sceneType?: DisclaimerSceneType;
    forceReconfirmOnUpdate?: boolean;
    requireCheckboxConfirm?: boolean;
    requireScrollToEnd?: boolean;
    confirmMode?: DisclaimerConfirmMode;
    confirmScope?: DisclaimerConfirmScope;
    description?: string | null;
}

export interface SetPublishStatusReq {
    docId: number;
    versionId: number;
    published: boolean;
}

export type SetPublishedReq = SetPublishStatusReq;

/* =========================
 * 响应 VO（对齐后端 disclaimer.vo）
 * ========================= */

export interface DisclaimerVersionVO {
    versionId: number;
    docId: number;
    title: string;
    contentHtml: string;
    contentJson?: string | null;
    summary?: string | null;
    confirmText?: string | null;
    versionRemark?: string | null;
    isPublished?: boolean | null;
    publishedAt?: string | null;
    createdAt?: string | null;
}

export interface DisclaimerBindingVO {
    id: number;
    docId: number;
    targetType: DisclaimerBindTargetType;
    targetId: string;
    businessType?: DisclaimerBusinessType | null;
    enabled: boolean;
    priority: number;
    createdAt?: string | null;
    updatedAt?: string | null;
}

export interface DisclaimerDocListItemVO {
    id: number;
    code: string;
    name: string;
    sceneType: DisclaimerSceneType;
    confirmMode: DisclaimerConfirmMode;
    confirmScope: DisclaimerConfirmScope;
    requireCheckboxConfirm?: boolean | null;
    requireScrollToEnd?: boolean | null;
    forceReconfirmOnUpdate?: boolean | null;
    description?: string | null;
    isPublished?: boolean | null;
    currentVersionId?: number | null;
    currentVersionTitle?: string | null;
    createAt?: string | null;
    updateAt?: string | null;
}

export interface DisclaimerDocDetailVO {
    id: number;
    code: string;
    name: string;
    sceneType: DisclaimerSceneType;
    confirmMode: DisclaimerConfirmMode;
    confirmScope: DisclaimerConfirmScope;
    requireCheckboxConfirm?: boolean | null;
    requireScrollToEnd?: boolean | null;
    forceReconfirmOnUpdate?: boolean | null;
    description?: string | null;
    isPublished?: boolean | null;
    currentVersionId?: number | null;
    currentVersion?: DisclaimerVersionVO | null;
    allVersions: Array<DisclaimerVersionVO | null>;
    bindings?: DisclaimerBindingVO[];
    createdAt?: string | null;
    updatedAt?: string | null;
}

/* =========================
 * API：创建 / 版本 / 绑定
 * ========================= */

/** 创建免责声明文档 -> docId */
export async function createDisclaimerDoc(data: CreateDisclaimerDocReq): Promise<number> {
    return requestClient.post('/admin/disclaimer/doc/create', data);
}

/** 创建免责声明版本 -> versionId */
export async function createDisclaimerVersion(data: CreateDisclaimerVersionReq): Promise<number> {
    return requestClient.post('/admin/disclaimer/version/create', data);
}

/** 发布免责声明版本 -> "ok" */
export async function publishDisclaimerVersion(data: PublishDisclaimerVersionReq): Promise<string> {
    return requestClient.post('/admin/disclaimer/version/publish', data);
}

/** 新增绑定 -> bindId */
export async function bindDisclaimerDoc(data: BindDisclaimerReq): Promise<number> {
    return requestClient.post('/admin/disclaimer/bind', data);
}

/** 更新绑定 -> "ok" */
export async function updateDisclaimerBind(data: UpdateDisclaimerBindReq): Promise<string> {
    return requestClient.put('/admin/disclaimer/bind/update', data);
}

/** 删除绑定 -> "ok" */
export async function deleteDisclaimerBind(id: number): Promise<string> {
    return requestClient.delete(`/admin/disclaimer/bind/${id}`);
}

/* =========================
 * API：文档管理
 * ========================= */

export async function pageDisclaimerDocs(
    params: QueryDisclaimerDocReq,
): Promise<PageResult<DisclaimerDocListItemVO>> {
    return requestClient.get('/admin/disclaimer/doc/page', {params});
}

export async function getDisclaimerDocDetail(id: number): Promise<DisclaimerDocDetailVO> {
    return requestClient.get(`/admin/disclaimer/doc/${id}`);
}

export async function updateDisclaimerDoc(data: UpdateDisclaimerDocReq): Promise<string> {
    return requestClient.put('/admin/disclaimer/doc/update', data);
}

export async function deleteDisclaimerDoc(id: number): Promise<string> {
    return requestClient.delete(`/admin/disclaimer/doc/${id}`);
}

/* =========================
 * API：版本管理
 * ========================= */

export async function listDisclaimerVersions(docId: number): Promise<DisclaimerVersionVO[]> {
    return requestClient.get(`/admin/disclaimer/version/list/${docId}`);
}

export async function setDisclaimerPublished(data: SetPublishStatusReq): Promise<string> {
    return requestClient.post('/admin/disclaimer/version/set-published', data);
}

/* =========================
 * 快捷编排流程
 * ========================= */

export interface CreatePublishBindDisclaimerReq {
    doc: CreateDisclaimerDocReq;
    version: Omit<CreateDisclaimerVersionReq, 'docId'>;
    bind?: Omit<BindDisclaimerReq, 'docId'>;
}

export interface CreatePublishBindDisclaimerResult {
    docId: number;
    versionId: number;
    bindId?: number;
    publishResult: string;
}

export async function createPublishBindDisclaimer(
    payload: CreatePublishBindDisclaimerReq,
): Promise<CreatePublishBindDisclaimerResult> {
    const docId = await createDisclaimerDoc(payload.doc);

    const versionId = await createDisclaimerVersion({
        docId,
        ...payload.version,
    });

    const publishResult = await publishDisclaimerVersion({
        docId,
        versionId,
    });

    let bindId: number | undefined;
    if (payload.bind) {
        bindId = await bindDisclaimerDoc({
            docId,
            ...payload.bind,
        });
    }

    return {
        docId,
        versionId,
        bindId,
        publishResult,
    };
}
